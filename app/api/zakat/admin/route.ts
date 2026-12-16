// /api/zakat/admin — satu pintu admin Zakat (sesi admin wajib).
// GET: pengaturan, KK ringkas, setoran, zakat mal, penyerahan, audit.
// POST { aksi, ... }: pengaturan, setoran, mal, kategori, yatim,
// serahkan (jaga stok + amil tercatat), batal penyerahan.
// Mutasi tabel zakat lewat jalur generik ditolak di /api/admin/data.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
} from "@/lib/admin-auth";
import { readJson } from "@/lib/api-guard";
import { hariWib } from "@/lib/warga-server";
import {
  ASNAF, ambilPengaturanZakat, catatAuditZakat, fmtKg, fmtRp,
  kwitansiWaZakat, ringkasanZakat, tahunIniWib,
} from "@/lib/zakat-server";

async function konteks(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  const balas = (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  return { sesi, balas };
}

const teks = (v: unknown, maks = 200) =>
  typeof v === "string" ? v.trim().slice(0, maks) : "";
const angka = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
const tanggalSah = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

export async function GET(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const tahun = Math.min(2100, Math.max(2020,
    Number(req.nextUrl.searchParams.get("tahun")) || tahunIniWib()));
  const db = getSupabaseAdmin();
  const [ringkas, kkQ, anggotaQ, fitrahQ, malQ, ambilQ, auditQ] = await Promise.all([
    ringkasanZakat(db, tahun),
    db.from("keluarga").select("id, kepala_keluarga, rt, golongan_zakat, kategori_mustahiq")
      .order("rt").order("kepala_keluarga").limit(2000),
    db.from("anggota_kk").select("id, kk_id, nama, hubungan, is_yatim").limit(10000),
    db.from("zakat_fitrah").select("*").eq("tahun", tahun).order("tgl_bayar", { ascending: false }).limit(2000),
    db.from("zakat_mal").select("*").eq("tahun", tahun).order("created_at", { ascending: false }).limit(2000),
    db.from("pengambilan_zakat").select("*").eq("tahun", tahun).order("tgl_ambil", { ascending: false }).limit(2000),
    db.from("zakat_audit").select("*").eq("tahun", tahun).order("created_at", { ascending: false }).limit(100),
  ]);
  return balas({
    ok: true, tahun, ringkas,
    kk: kkQ.data ?? [], anggota: anggotaQ.data ?? [],
    setoran: fitrahQ.data ?? [], mal: malQ.error ? [] : malQ.data ?? [],
    pengambilan: ambilQ.data ?? [], audit: auditQ.error ? [] : auditQ.data ?? [],
    sqlSiap: ringkas.sqlSiap,
  });
}

export async function POST(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const db = getSupabaseAdmin();
  const body: any = await readJson(req);
  const aksi = teks(body?.aksi, 40);
  const tahun = Math.min(2100, Math.max(2020, Number(body?.tahun) || tahunIniWib()));
  const oleh = sesi.email;

  try {
    if (aksi === "pengaturan") {
      const p: any = body?.pengaturan ?? {};
      const bobot: Record<string, number> = {};
      for (const a of ASNAF) {
        const b = angka(p.bobotAsnaf?.[a.v]);
        bobot[a.v] = Number.isFinite(b) && b >= 0 && b <= 10 ? b : a.bobot;
      }
      const baris = {
        tahun,
        musim: teks(p.musim, 80) || `Ramadhan ${tahun}`,
        kewajiban_kg_per_jiwa: angka(p.kewajibanKgPerJiwa),
        kewajiban_uang_per_jiwa: Math.round(angka(p.kewajibanUangPerJiwa)),
        jatah_kg_per_jiwa: angka(p.jatahKgPerJiwa),
        santunan_per_yatim: Math.round(angka(p.santunanPerYatim)),
        harga_emas_per_gram: Math.round(angka(p.hargaEmasPerGram)),
        nisab_emas_gram: angka(p.nisabEmasGram),
        persen_amil: angka(p.persenAmil),
        bobot_asnaf: bobot,
        penerimaan_mulai: tanggalSah(p.penerimaanMulai),
        penerimaan_selesai: tanggalSah(p.penerimaanSelesai),
        pembagian_tanggal: tanggalSah(p.pembagianTanggal),
        diubah_oleh: oleh,
        updated_at: new Date().toISOString(),
      };
      if ([baris.kewajiban_kg_per_jiwa, baris.kewajiban_uang_per_jiwa, baris.jatah_kg_per_jiwa,
        baris.santunan_per_yatim, baris.harga_emas_per_gram, baris.nisab_emas_gram,
        baris.persen_amil].some((n) => !Number.isFinite(n) || n < 0)) {
        return balas({ ok: false, error: "Angka pengaturan tidak valid." }, 400);
      }
      const { error } = await db.from("pengaturan_zakat").upsert(baris, { onConflict: "tahun" });
      if (error) return balas({ ok: false, error: "Pengaturan belum bisa disimpan. Jalankan supabase/zakat-lengkap.sql dulu." }, 503);
      await catatAuditZakat(db, "pengaturan", oleh, baris);
      return balas({ ok: true, msg: "Pengaturan zakat tersimpan dan berlaku di kiosk, admin, dan WA." });
    }

    if (aksi === "setoran" || aksi === "ubah_setoran") {
      const kkId = teks(body?.kk_id, 60);
      const jenis = body?.jenis === "uang" ? "uang" : "beras";
      const jiwa = Math.round(angka(body?.jumlah_jiwa));
      const kg = jenis === "beras" ? angka(body?.nominal_kg) : 0;
      const uang = jenis === "uang" ? Math.round(angka(body?.nominal_uang)) : 0;
      const infaq = Math.max(0, Math.round(angka(body?.infaq_uang) || 0));
      if (!kkId || !(jiwa > 0) || (jenis === "beras" ? !(kg > 0) : !(uang > 0))) {
        return balas({ ok: false, error: "Pilih KK dan isi jumlah setoran yang benar-benar diterima." }, 400);
      }
      const payload: Record<string, unknown> = {
        kk_id: kkId, tahun, jumlah_jiwa: jiwa, jenis,
        nominal_kg: kg, nominal_uang: uang, infaq_uang: infaq,
        tgl_bayar: tanggalSah(body?.tgl_bayar) || hariWib(),
        sumber: "manual", status: "aktif", dicatat_oleh: oleh,
      };
      let id = teks(body?.id, 60);
      let q = id
        ? db.from("zakat_fitrah").update(payload).eq("id", id).select("id").maybeSingle()
        : db.from("zakat_fitrah").insert(payload).select("id").maybeSingle();
      let hasil = await q;
      if (hasil.error && /sumber|status|dicatat_oleh/.test(hasil.error.message)) {
        const { sumber: _s, status: _st, dicatat_oleh: _d, ...lama } = payload;
        hasil = id
          ? await db.from("zakat_fitrah").update(lama).eq("id", id).select("id").maybeSingle()
          : await db.from("zakat_fitrah").insert(lama).select("id").maybeSingle();
      }
      if (hasil.error) return balas({ ok: false, error: "Setoran gagal disimpan." }, 500);
      id = hasil.data?.id ?? id;
      await catatAuditZakat(db, id && body?.id ? "ubah_setoran" : "setoran", oleh, { id, ...payload });
      const wa = await kwitansiWaZakat(db, {
        kkId, kunci: `zakat:kwitansi:setoran:${id}:${kg}:${uang}:${infaq}`,
        judul: "Kwitansi Zakat Fitrah", oleh,
        baris: [
          `Setoran zakat fitrah tahun ${tahun} tercatat: ${jenis === "beras" ? fmtKg(kg) : fmtRp(uang)} untuk ${jiwa} jiwa${infaq ? `, infaq tambahan ${fmtRp(infaq)}` : ""}.`,
          "Dana zakat dicatat terpisah dari dana dukungan kampung.",
        ],
      });
      return balas({ ok: true, msg: `Setoran tersimpan.${wa.terkirim ? " Kwitansi WA terkirim ke keluarga." : wa.tanpaNomor ? " Keluarga belum punya nomor WA." : ""}` });
    }

    if (aksi === "hapus_setoran") {
      const id = teks(body?.id, 60);
      if (!id) return balas({ ok: false, error: "Setoran tidak ditemukan." }, 400);
      const { data: lama } = await db.from("zakat_fitrah").select("*").eq("id", id).maybeSingle();
      const { error } = await db.from("zakat_fitrah").delete().eq("id", id);
      if (error) return balas({ ok: false, error: "Setoran gagal dihapus." }, 500);
      await catatAuditZakat(db, "hapus_setoran", oleh, { lama });
      return balas({ ok: true, msg: "Setoran dihapus dan tercatat di audit." });
    }

    if (aksi === "mal") {
      const jenis = ["mal", "profesi", "perdagangan", "fidyah", "kafarat", "infaq"].includes(body?.jenis)
        ? body.jenis : "mal";
      const nominal = Math.round(angka(body?.nominal));
      if (!(nominal > 0)) return balas({ ok: false, error: "Nominal zakat mal wajib diisi." }, 400);
      const payload = {
        kk_id: teks(body?.kk_id, 60) || null,
        nama: teks(body?.nama, 80) || "Hamba Allah",
        tahun, jenis, nominal,
        metode: teks(body?.metode, 40) || "tunai",
        catatan: teks(body?.catatan, 300) || null,
        dicatat_oleh: oleh,
        tgl_bayar: tanggalSah(body?.tgl_bayar) || hariWib(),
      };
      const { data, error } = await db.from("zakat_mal").insert(payload).select("id").maybeSingle();
      if (error) return balas({ ok: false, error: "Zakat mal belum bisa dicatat. Jalankan supabase/zakat-lengkap.sql dulu." }, 503);
      await catatAuditZakat(db, "zakat_mal", oleh, { id: data?.id, ...payload });
      let waMsg = "";
      if (payload.kk_id) {
        const wa = await kwitansiWaZakat(db, {
          kkId: payload.kk_id, kunci: `zakat:kwitansi:mal:${data?.id}`,
          judul: "Kwitansi Zakat", oleh,
          baris: [`Zakat ${jenis} sebesar ${fmtRp(nominal)} tercatat tahun ${tahun}.`],
        });
        if (wa.terkirim) waMsg = " Kwitansi WA terkirim.";
      }
      return balas({ ok: true, msg: `Zakat ${jenis} tersimpan terpisah dari dana dukungan.${waMsg}` });
    }

    if (aksi === "kategori") {
      const kkId = teks(body?.kk_id, 60);
      const golongan = ["muzakki", "mustahiq", "amil", "netral"].includes(body?.golongan)
        ? body.golongan : "netral";
      const kategori = ASNAF.some((a) => a.v === body?.kategori) ? body.kategori : "";
      if (!kkId) return balas({ ok: false, error: "KK tidak ditemukan." }, 400);
      if (golongan === "mustahiq" && !kategori) {
        return balas({ ok: false, error: "Pilih kategori asnaf mustahiq." }, 400);
      }
      const { error } = await db.from("keluarga")
        .update({ golongan_zakat: golongan, kategori_mustahiq: golongan === "mustahiq" ? kategori : golongan === "amil" ? "amil" : "" })
        .eq("id", kkId);
      if (error) return balas({ ok: false, error: "Kategori gagal diubah." }, 500);
      await catatAuditZakat(db, "kategori", oleh, { kkId, golongan, kategori });
      return balas({ ok: true, msg: "Golongan dan kategori asnaf tersimpan." });
    }

    if (aksi === "yatim") {
      const id = teks(body?.anggota_id, 60);
      if (!id) return balas({ ok: false, error: "Anggota tidak ditemukan." }, 400);
      const { error } = await db.from("anggota_kk")
        .update({ is_yatim: body?.is_yatim === true }).eq("id", id);
      if (error) return balas({ ok: false, error: "Data santunan gagal diubah." }, 500);
      await catatAuditZakat(db, "yatim", oleh, { id, is_yatim: body?.is_yatim === true });
      return balas({ ok: true, msg: "Data santunan tersimpan." });
    }

    if (aksi === "serahkan") {
      const kkId = teks(body?.kk_id, 60);
      const tipe = ["zakat_beras", "santunan_uang", "zakat_uang"].includes(body?.tipe)
        ? body.tipe : "";
      const amilNama = teks(body?.amil_nama, 80);
      if (!kkId || !tipe || !amilNama) {
        return balas({ ok: false, error: "Pilih penerima, jenis penyerahan, dan nama amil." }, 400);
      }
      const ringkas = await ringkasanZakat(db, tahun);
      const p = ringkas.pengaturan;
      const [{ data: kk }, { data: anggota }, { data: sudah }] = await Promise.all([
        db.from("keluarga").select("id, kepala_keluarga, golongan_zakat, kategori_mustahiq").eq("id", kkId).maybeSingle(),
        db.from("anggota_kk").select("id, is_yatim").eq("kk_id", kkId),
        db.from("pengambilan_zakat").select("id, status").eq("kk_id", kkId).eq("tahun", tahun).eq("tipe", tipe),
      ]);
      if (!kk) return balas({ ok: false, error: "Keluarga tidak ditemukan." }, 404);
      if (((sudah ?? []) as any[]).some((s) => s.status !== "dibatalkan")) {
        return balas({ ok: false, error: "Penyerahan jenis ini sudah tercatat tahun ini." }, 409);
      }
      const jiwa = (anggota ?? []).length || 1;
      const yatim = (anggota ?? []).filter((a: any) => a.is_yatim).length;
      const kategori = kk.golongan_zakat === "amil" ? "amil" : String(kk.kategori_mustahiq || "");
      let jumlah = 0;
      let jatahIdeal: number | null = null;
      if (tipe === "zakat_beras") {
        if (!["mustahiq", "amil"].includes(kk.golongan_zakat)) {
          return balas({ ok: false, error: "Keluarga ini bukan mustahiq/amil terdaftar." }, 403);
        }
        jatahIdeal = jiwa * p.jatahKgPerJiwa * (p.bobotAsnaf[kategori] ?? 1);
        jumlah = Math.min(ringkas.stokBerasKg, jatahIdeal * ringkas.faktorProRata);
        if (!(jumlah > 0)) return balas({ ok: false, error: "Stok beras zakat kosong, penyerahan tidak bisa dicatat." }, 409);
      } else if (tipe === "santunan_uang") {
        jumlah = yatim * p.santunanPerYatim;
        if (!(jumlah > 0)) return balas({ ok: false, error: "Tidak ada anak yatim terdata di keluarga ini." }, 403);
        if (jumlah > ringkas.sisaUang) return balas({ ok: false, error: `Saldo uang zakat/infaq tidak cukup (sisa ${fmtRp(Math.max(0, ringkas.sisaUang))}).` }, 409);
      } else {
        if (!["mustahiq", "amil"].includes(kk.golongan_zakat)) {
          return balas({ ok: false, error: "Keluarga ini bukan mustahiq/amil terdaftar." }, 403);
        }
        jumlah = Math.round(angka(body?.jumlah));
        if (!(jumlah > 0)) return balas({ ok: false, error: "Isi nominal uang yang diserahkan." }, 400);
        if (jumlah > ringkas.sisaUang) return balas({ ok: false, error: `Saldo uang zakat tidak cukup (sisa ${fmtRp(Math.max(0, ringkas.sisaUang))}).` }, 409);
      }
      const payload: Record<string, unknown> = {
        kk_id: kkId, tahun, tipe, jumlah,
        status: "aktif", amil_nama: amilNama, amil_email: oleh,
        kategori_asnaf: kategori || null, jatah_ideal: jatahIdeal,
        faktor_pro_rata: tipe === "zakat_beras" ? ringkas.faktorProRata : null,
      };
      let hasil = await db.from("pengambilan_zakat").insert(payload).select("id").maybeSingle();
      if (hasil.error && /status|amil_|kategori_asnaf|jatah_ideal|faktor/.test(hasil.error.message)) {
        hasil = await db.from("pengambilan_zakat")
          .insert({ kk_id: kkId, tahun, tipe, jumlah }).select("id").maybeSingle();
      }
      if (hasil.error) return balas({ ok: false, error: "Penyerahan gagal dicatat (mungkin sudah ada)." }, 409);
      await catatAuditZakat(db, "serahkan", oleh, { id: hasil.data?.id, ...payload });
      const wa = await kwitansiWaZakat(db, {
        kkId, kunci: `zakat:kwitansi:serah:${hasil.data?.id}`,
        judul: "Tanda Terima Zakat", oleh,
        baris: [
          `Keluarga Bapak/Ibu menerima ${tipe === "zakat_beras" ? fmtKg(jumlah) + " beras zakat" : fmtRp(jumlah) + (tipe === "santunan_uang" ? " santunan yatim" : " zakat")} tahun ${tahun}, diserahkan amil ${amilNama}.`,
        ],
      });
      return balas({ ok: true, msg: `Penyerahan tercatat oleh amil ${amilNama}.${wa.terkirim ? " Tanda terima WA terkirim." : ""}` });
    }

    if (aksi === "batal_serahkan") {
      const id = teks(body?.id, 60);
      const alasan = teks(body?.alasan, 300);
      if (!id || !alasan) return balas({ ok: false, error: "Alasan pembatalan wajib diisi." }, 400);
      const { data, error } = await db.from("pengambilan_zakat")
        .update({
          status: "dibatalkan", dibatalkan_oleh: oleh,
          dibatalkan_at: new Date().toISOString(), alasan_batal: alasan,
        })
        .eq("id", id).eq("status", "aktif").select("id, kk_id, tipe, jumlah").maybeSingle();
      if (error || !data) return balas({ ok: false, error: "Pembatalan gagal. Jalankan SQL zakat lengkap atau penyerahan sudah dibatalkan." }, 409);
      await catatAuditZakat(db, "batal_serahkan", oleh, { id, alasan, lama: data });
      return balas({ ok: true, msg: "Penyerahan dibatalkan, stok kembali, dan jejaknya tercatat." });
    }

    return balas({ ok: false, error: "Aksi tidak dikenal." }, 400);
  } catch (e) {
    console.error("Admin zakat gagal:", e instanceof Error ? e.message : e);
    return balas({ ok: false, error: "Terjadi kesalahan di server." }, 500);
  }
}
