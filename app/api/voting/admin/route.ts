// /api/voting/admin — satu-satunya pintu mutasi agenda E-Voting.
// Aturan kunci (gas Ubay 16 Des 2026):
//  - Agenda yang sudah punya suara terkunci: tidak bisa diubah,
//    dihapus, dikosongkan, atau dibuka ulang. Hanya boleh ditutup,
//    lalu berita acara diterbitkan sesudah tutup.
//  - Agenda tutup tidak pernah bisa dibuka lagi.
//  - Hapus hanya agenda belum bersuara dan belum tutup (soft-delete
//    agar jejak audit tetap tersimpan).
//  - Setiap mutasi tercatat di log audit (tabel voting_audit_log bila
//    ada, selain itu metadata agenda).
// Jalur generik /api/admin/data menolak tulis ke tabel voting.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import {
  encodeDeskripsiVoting, encodeKandidatVoting, parseDeskripsiVoting,
  parseKandidatVoting, rentangJadwal, wibInputKeIso,
  type AuditVoting, type MetaVoting,
} from "@/lib/voting-meta";
import {
  KOLOM_AGENDA, bacaAuditTabel, catatAudit, kesiapanDptPerRt,
  partisipasiPerRt, petaRtKeluarga, sinkronTutupOtomatis,
  totalSuaraAgenda, type AgendaRow,
} from "../_server";

type Db = ReturnType<typeof getSupabaseAdmin>;

async function sesiAdmin(req: NextRequest) {
  return resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
}
function pembalas(sesi: Awaited<ReturnType<typeof sesiAdmin>>) {
  return (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
}

const teksBersih = (v: unknown, maks: number) =>
  typeof v === "string" ? v.trim().slice(0, maks) : "";

interface KandidatInput { nama: string; foto: string; visiMisi: string; nomor: number; pilihanId?: string }
function bacaKandidat(v: unknown): KandidatInput[] | null {
  if (!Array.isArray(v) || v.length < 2 || v.length > 30) return null;
  const hasil: KandidatInput[] = [];
  const nomorDipakai = new Set<number>();
  for (const [i, item] of v.entries()) {
    if (!item || typeof item !== "object") return null;
    const o = item as Record<string, unknown>;
    const nama = teksBersih(o.nama, 120);
    if (!nama) return null;
    const nomorRaw = Number(o.nomor);
    const nomor = Number.isInteger(nomorRaw) && nomorRaw > 0 ? nomorRaw : i + 1;
    if (nomorDipakai.has(nomor)) return null;
    nomorDipakai.add(nomor);
    hasil.push({
      nama,
      foto: teksBersih(o.foto, 1000),
      visiMisi: teksBersih(o.visiMisi, 1000),
      nomor,
      pilihanId: typeof o.pilihanId === "string" && parseUuid(o.pilihanId) ? o.pilihanId : undefined,
    });
  }
  return hasil.sort((a, b) => a.nomor - b.nomor);
}

function bacaJadwal(body: Record<string, unknown>): { mulai: string; selesai: string } | null {
  const mulai = wibInputKeIso(teksBersih(body.jadwal_mulai, 30));
  const selesai = wibInputKeIso(teksBersih(body.jadwal_selesai, 30));
  if (!mulai || !selesai || Date.parse(selesai) <= Date.parse(mulai)) return null;
  return { mulai, selesai };
}

async function ambilAgenda(db: Db, id: string): Promise<AgendaRow | null> {
  const { data } = await db.from("voting").select(KOLOM_AGENDA).eq("id", id).maybeSingle();
  if (!data) return null;
  return sinkronTutupOtomatis(db, data as AgendaRow);
}

export async function GET(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  const balas = pembalas(sesi);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);
  try {
    const db = getSupabaseAdmin();
    const { data: votings, error } = await db
      .from("voting").select(KOLOM_AGENDA).order("created_at", { ascending: false });
    if (error) return balas({ ok: false, error: "Gagal memuat agenda." }, 503);
    const agendas: AgendaRow[] = [];
    for (const v of (votings ?? []) as AgendaRow[]) {
      if (parseDeskripsiVoting(v.deskripsi).meta.terhapus) continue;
      agendas.push(await sinkronTutupOtomatis(db, v));
    }
    const [pilihanRes, petaRt, kesiapan] = await Promise.all([
      agendas.length
        ? db.from("pilihan_voting").select("id, voting_id, teks, jumlah_vote")
            .in("voting_id", agendas.map((v) => v.id))
        : Promise.resolve({ data: [] as any[] }),
      petaRtKeluarga(db).catch(() => new Map<string, string>()),
      kesiapanDptPerRt(db).catch(() => []),
    ]);
    const pilihanPer = new Map<string, any[]>();
    for (const p of pilihanRes.data ?? []) {
      const k = parseKandidatVoting(p.teks);
      (pilihanPer.get(p.voting_id) ?? pilihanPer.set(p.voting_id, []).get(p.voting_id)!)
        .push({ id: p.id, voting_id: p.voting_id, teks: p.teks, jumlah_vote: Number(p.jumlah_vote) || 0, ...k, visi_misi: k.visiMisi });
    }
    const daftar = [];
    for (const v of agendas) {
      const { teks, meta } = parseDeskripsiVoting(v.deskripsi);
      const [total, perRt, auditTabel] = await Promise.all([
        totalSuaraAgenda(db, v.id),
        partisipasiPerRt(db, v.id, petaRt).catch(() => []),
        bacaAuditTabel(db, v.id),
      ]);
      const { mulai, selesai } = rentangJadwal(v);
      daftar.push({
        id: v.id, judul: v.judul, deskripsi: teks, status: v.status,
        tgl_mulai: v.tgl_mulai, tgl_selesai: v.tgl_selesai, created_at: v.created_at,
        jadwal_mulai: mulai ? new Date(mulai).toISOString() : null,
        jadwal_selesai: selesai ? new Date(selesai).toISOString() : null,
        pilihan: (pilihanPer.get(v.id) ?? []).sort(
          (a: any, b: any) => (a.nomor ?? 99) - (b.nomor ?? 99)
        ),
        total_vote: total.hitungan,
        partisipasi: total.partisipasi,
        partisipasi_per_rt: perRt,
        berita_acara: meta.beritaAcara ?? null,
        audit: [...(meta.audit ?? []), ...auditTabel]
          .sort((a, b) => String(a.pada).localeCompare(String(b.pada))),
      });
    }
    return balas({ ok: true, agendas: daftar, kesiapan_dpt: kesiapan });
  } catch {
    return balas({ ok: false, error: "Gagal memuat data E-Voting." }, 503);
  }
}

export async function POST(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  const balas = pembalas(sesi);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);
  const body = await readJson(req);
  if (!body || typeof body !== "object") return balas({ ok: false, error: "Permintaan tidak valid." }, 400);
  const b = body as Record<string, unknown>;
  const aksi = teksBersih(b.aksi, 40);
  const aktor = sesi.email;
  const db = getSupabaseAdmin();
  const entri = (a: string, detail?: string): AuditVoting => ({
    pada: new Date().toISOString(), aktor, aksi: a, detail,
  });

  try {
    if (aksi === "buat" || aksi === "ubah") {
      const judul = teksBersih(b.judul, 200);
      const deskripsi = teksBersih(b.deskripsi, 2000);
      const status = teksBersih(b.status, 10);
      const jadwal = bacaJadwal(b);
      const kandidat = bacaKandidat(b.kandidat);
      if (!judul) return balas({ ok: false, error: "Judul wajib diisi." }, 400);
      if (!jadwal) return balas({ ok: false, error: "Jadwal mulai dan selesai (jam WIB) wajib diisi, selesai harus sesudah mulai." }, 400);
      if (!kandidat) return balas({ ok: false, error: "Minimal 2 kandidat/pilihan, nomor urut tidak boleh dobel." }, 400);
      if (status !== "draft" && status !== "aktif") {
        return balas({ ok: false, error: "Status awal hanya draf atau aktif." }, 400);
      }
      const metaBaru: MetaVoting = { mulai: jadwal.mulai, selesai: jadwal.selesai };
      const payload = {
        judul,
        status,
        tgl_mulai: jadwal.mulai.slice(0, 10),
        tgl_selesai: jadwal.selesai.slice(0, 10),
      };

      if (aksi === "buat") {
        const { data: v, error } = await db.from("voting")
          .insert({ ...payload, deskripsi: encodeDeskripsiVoting(deskripsi, metaBaru) })
          .select(KOLOM_AGENDA).single();
        if (error || !v) return balas({ ok: false, error: "Gagal membuat agenda." }, 503);
        const { error: errPilihan } = await db.from("pilihan_voting").insert(
          kandidat.map((k) => ({ voting_id: v.id, teks: encodeKandidatVoting(k), jumlah_vote: 0 }))
        );
        if (errPilihan) {
          await db.from("voting").delete().eq("id", v.id);
          return balas({ ok: false, error: "Gagal menyimpan kandidat, agenda dibatalkan." }, 503);
        }
        const deskripsiAudit = await catatAudit(db, v as AgendaRow,
          entri("buat-agenda", `Agenda dibuat berstatus ${status}.`));
        if (deskripsiAudit !== null) {
          await db.from("voting").update({ deskripsi: deskripsiAudit }).eq("id", v.id);
        }
        return balas({ ok: true, id: v.id, msg: "Agenda pemungutan suara berhasil dibuat." });
      }

      const id = parseUuid(b.id);
      if (!id) return balas({ ok: false, error: "Agenda tidak valid." }, 400);
      const agenda = await ambilAgenda(db, id);
      if (!agenda || parseDeskripsiVoting(agenda.deskripsi).meta.terhapus) {
        return balas({ ok: false, error: "Agenda tidak ditemukan." }, 404);
      }
      const total = await totalSuaraAgenda(db, id);
      if (total.partisipasi > 0 || total.hitungan > 0) {
        return balas({ ok: false, error: "Agenda terkunci: sudah ada suara masuk, agenda dan kandidat tidak bisa diubah." }, 409);
      }
      if (agenda.status === "tutup") {
        return balas({ ok: false, error: "Agenda sudah tutup dan tidak bisa diubah atau dibuka lagi." }, 409);
      }
      const metaLama = parseDeskripsiVoting(agenda.deskripsi).meta;
      const meta: MetaVoting = { ...metaLama, ...metaBaru };
      const deskripsiAudit = await catatAudit(db,
        { ...agenda, deskripsi: encodeDeskripsiVoting(deskripsi, meta) },
        entri("ubah-agenda", "Judul/deskripsi/jadwal/kandidat diubah sebelum ada suara."));
      const { error } = await db.from("voting").update({
        ...payload,
        deskripsi: deskripsiAudit ?? encodeDeskripsiVoting(deskripsi, meta),
      }).eq("id", id);
      if (error) return balas({ ok: false, error: "Gagal mengubah agenda." }, 503);
      // Sinkron kandidat (belum ada suara, aman diganti seluruhnya).
      const { data: lama } = await db.from("pilihan_voting").select("id").eq("voting_id", id);
      const idBaru = new Set<string>();
      for (const k of kandidat) {
        const teksK = encodeKandidatVoting(k);
        if (k.pilihanId && (lama ?? []).some((p: any) => p.id === k.pilihanId)) {
          const { error: e } = await db.from("pilihan_voting")
            .update({ teks: teksK }).eq("id", k.pilihanId).eq("voting_id", id);
          if (e) return balas({ ok: false, error: "Agenda tersimpan, kandidat gagal disimpan." }, 503);
          idBaru.add(k.pilihanId);
        } else {
          const { data: baru, error: e } = await db.from("pilihan_voting")
            .insert({ voting_id: id, teks: teksK, jumlah_vote: 0 }).select("id").single();
          if (e || !baru) return balas({ ok: false, error: "Agenda tersimpan, kandidat gagal disimpan." }, 503);
          idBaru.add(baru.id);
        }
      }
      for (const p of lama ?? []) {
        if (!idBaru.has(p.id)) {
          await db.from("pilihan_voting").delete().eq("id", p.id).eq("voting_id", id);
        }
      }
      return balas({ ok: true, msg: "Agenda pemungutan suara berhasil diubah." });
    }

    const id = parseUuid(b.id);
    if (!id) return balas({ ok: false, error: "Agenda tidak valid." }, 400);
    const agenda = await ambilAgenda(db, id);
    if (!agenda || parseDeskripsiVoting(agenda.deskripsi).meta.terhapus) {
      return balas({ ok: false, error: "Agenda tidak ditemukan." }, 404);
    }
    const total = await totalSuaraAgenda(db, id);
    const bersuara = total.partisipasi > 0 || total.hitungan > 0;

    if (aksi === "status") {
      const status = teksBersih(b.status, 10);
      const boleh =
        (agenda.status === "draft" && (status === "aktif" || status === "tutup")) ||
        (agenda.status === "aktif" && status === "tutup");
      if (!boleh) {
        return balas({ ok: false, error: agenda.status === "tutup"
          ? "Agenda sudah tutup dan tidak bisa dibuka lagi."
          : "Perubahan status itu tidak diizinkan." }, 409);
      }
      const deskripsiAudit = await catatAudit(db, agenda,
        entri(status === "aktif" ? "buka-agenda" : "tutup-agenda",
          `Status diubah dari ${agenda.status} menjadi ${status}.`));
      const payload: Record<string, unknown> = { status };
      if (deskripsiAudit !== null) payload.deskripsi = deskripsiAudit;
      const { error } = await db.from("voting").update(payload).eq("id", id);
      if (error) return balas({ ok: false, error: "Gagal mengubah status." }, 503);
      return balas({ ok: true, msg: status === "aktif" ? "Pemungutan suara dibuka." : "Pemungutan suara ditutup." });
    }

    if (aksi === "hapus") {
      if (bersuara) {
        return balas({ ok: false, error: "Agenda terkunci: sudah ada suara masuk, agenda tidak bisa dihapus atau dikosongkan." }, 409);
      }
      if (agenda.status === "tutup") {
        return balas({ ok: false, error: "Agenda yang sudah tutup tidak bisa dihapus, hasil dan jejaknya disimpan." }, 409);
      }
      const { teks, meta } = parseDeskripsiVoting(agenda.deskripsi);
      const metaBaru: MetaVoting = { ...meta, terhapus: true };
      const deskripsiAudit = await catatAudit(db,
        { ...agenda, deskripsi: encodeDeskripsiVoting(teks, metaBaru) },
        entri("hapus-agenda", "Agenda belum bersuara dihapus (jejak audit disimpan)."));
      const { error } = await db.from("voting").update({
        status: "draft",
        deskripsi: deskripsiAudit ?? encodeDeskripsiVoting(teks, metaBaru),
      }).eq("id", id);
      if (error) return balas({ ok: false, error: "Gagal menghapus agenda." }, 503);
      return balas({ ok: true, msg: "Agenda dihapus." });
    }

    if (aksi === "berita-acara") {
      if (agenda.status !== "tutup") {
        return balas({ ok: false, error: "Berita acara hanya bisa diterbitkan sesudah agenda tutup." }, 409);
      }
      const catatan = teksBersih(b.catatan, 1000);
      const { teks, meta } = parseDeskripsiVoting(agenda.deskripsi);
      const metaBaru: MetaVoting = {
        ...meta,
        beritaAcara: { diterbitkanPada: new Date().toISOString(), catatan: catatan || undefined },
      };
      const deskripsiAudit = await catatAudit(db,
        { ...agenda, deskripsi: encodeDeskripsiVoting(teks, metaBaru) },
        entri("terbitkan-berita-acara", catatan || "Pengumuman hasil resmi diterbitkan."));
      const { error } = await db.from("voting").update({
        deskripsi: deskripsiAudit ?? encodeDeskripsiVoting(teks, metaBaru),
      }).eq("id", id);
      if (error) return balas({ ok: false, error: "Gagal menerbitkan berita acara." }, 503);
      return balas({ ok: true, msg: "Berita acara dan pengumuman hasil resmi diterbitkan." });
    }

    return balas({ ok: false, error: "Aksi tidak dikenal." }, 400);
  } catch {
    return balas({ ok: false, error: "Gagal memproses permintaan E-Voting." }, 503);
  }
}
