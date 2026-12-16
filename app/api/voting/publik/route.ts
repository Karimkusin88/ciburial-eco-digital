// GET /api/voting/publik — agenda + pilihan e-voting lewat server.
// Selama agenda berjalan yang keluar hanya partisipasi (total + per RT);
// jumlah suara per kandidat TIDAK dikirim sampai agenda tutup, supaya
// hasil sementara tidak mempengaruhi pemilih berikutnya dan pilihan
// orang tidak bisa ditebak dari urutan masuknya. Sesudah tutup, hasil
// per kandidat + berita acara resmi dibuka. Agenda aktif yang lewat
// jam selesai ditutup otomatis di sini (audit aktor sistem).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import {
  faseJadwal, parseDeskripsiVoting, parseKandidatVoting, rentangJadwal,
} from "@/lib/voting-meta";
import {
  KOLOM_AGENDA, partisipasiPerRt, petaRtKeluarga, sinkronTutupOtomatis,
  totalSuaraAgenda, type AgendaRow,
} from "../_server";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "voting-publik", 240)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: votings, error } = await db
      .from("voting")
      .select(KOLOM_AGENDA)
      .in("status", ["aktif", "tutup"])
      .order("created_at", { ascending: false });
    if (error) return serverError();

    const agendas: AgendaRow[] = [];
    for (const v of (votings ?? []) as AgendaRow[]) {
      if (parseDeskripsiVoting(v.deskripsi).meta.terhapus) continue;
      agendas.push(await sinkronTutupOtomatis(db, v));
    }

    const pilihan: Record<string, unknown[]> = {};
    const partisipasi: Record<string, { total: number; per_rt: { rt: string; suara: number }[] }> = {};
    if (agendas.length) {
      const ids = agendas.map((v) => v.id);
      const [{ data: rows, error: errP }, petaRt] = await Promise.all([
        db.from("pilihan_voting")
          .select("id, voting_id, teks, jumlah_vote")
          .in("voting_id", ids),
        petaRtKeluarga(db).catch(() => new Map<string, string>()),
      ]);
      if (errP) return serverError();
      const statusPer = new Map(agendas.map((v) => [v.id, v.status]));
      for (const r of rows ?? []) {
        const tutup = statusPer.get(r.voting_id) === "tutup";
        const k = parseKandidatVoting(r.teks);
        (pilihan[r.voting_id] ??= []).push({
          id: r.id,
          voting_id: r.voting_id,
          teks: r.teks,
          nama: k.nama,
          foto: k.foto,
          visi_misi: k.visiMisi,
          nomor: k.nomor,
          // Hasil per kandidat hanya sesudah tutup.
          jumlah_vote: tutup ? Number(r.jumlah_vote) || 0 : null,
        });
      }
      for (const v of agendas) {
        const [total, perRt] = await Promise.all([
          totalSuaraAgenda(db, v.id),
          partisipasiPerRt(db, v.id, petaRt).catch(() => []),
        ]);
        partisipasi[v.id] = { total: total.partisipasi, per_rt: perRt };
      }
    }

    const daftar = agendas.map((v) => {
      const { teks, meta } = parseDeskripsiVoting(v.deskripsi);
      const { mulai, selesai } = rentangJadwal(v);
      return {
        id: v.id,
        judul: v.judul,
        deskripsi: teks,
        tgl_mulai: v.tgl_mulai,
        tgl_selesai: v.tgl_selesai,
        status: v.status,
        fase: v.status === "tutup" ? "selesai" : faseJadwal(v),
        jadwal_mulai: mulai ? new Date(mulai).toISOString() : null,
        jadwal_selesai: selesai ? new Date(selesai).toISOString() : null,
        berita_acara: v.status === "tutup" ? meta.beritaAcara ?? null : null,
        partisipasi: partisipasi[v.id] ?? { total: 0, per_rt: [] },
      };
    });
    return NextResponse.json({ ok: true, votings: daftar, pilihan });
  } catch {
    return serverError();
  }
}
