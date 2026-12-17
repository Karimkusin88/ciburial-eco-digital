// /api/zakat/admin — satu pintu admin Zakat (sesi admin wajib).
// GET: pengaturan, KK ringkas, setoran, zakat mal, penyerahan, audit.
// POST { aksi, ... }: pengaturan, setoran, mal, kategori, yatim,
// serahkan (jaga stok + amil tercatat), batal penyerahan.
// Mutasi tabel zakat lewat jalur generik ditolak di /api/admin/data.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { catatAuditAdmin } from "@/lib/admin-audit";
import { readJson } from "@/lib/api-guard";
import { hariWib } from "@/lib/warga-server";
import {
  ASNAF, JALUR_PEMBAGIAN, ambilPengaturanZakat, catatAuditZakat, fmtKg, fmtRp,
  kwitansiWaZakat, jalurTanpaKk, labelJalur, ringkasanZakat, tahunIniWib,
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
  if (typeof v === "string" && !v.trim()) return NaN;
  const n = Number(typeof v === "string" ? v.trim().replace(",", ".") : v);
  return Number.isFinite(n) ? n : NaN;
};
const tanggalSah = (v: unknown) =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;

export async function GET(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["bendahara"]))
    return balas({ ok: false, error: "Zakat adalah tugas Bendahara." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const tahun = Math.min(2100, Math.max(2020,
    Number(req.nextUrl.searchParams.get("tahun")) || tahunIniWib()));
  const db = getSupabaseAdmin();
  const [ringkas, kkQ, anggotaQ, fitrahQ, malQ, ambilQ, auditQ, infaqQ] = await Promise.all([
    ringkasanZakat(db, tahun),
    db.from("keluarga").select("id, kepala_keluarga, rt, golongan_zakat, kategori_mustahiq")
      .order("rt").order("kepala_keluarga").limit(2000),
    db.from("anggota_kk").select("id, kk_id, nama, hubungan, is_yatim").limit(10000),
    db.from("zakat_fitrah").select("*").eq("tahun", tahun).order("tgl_bayar", { ascending: false }).limit(2000),
    db.from("zakat_mal").select("*").eq("tahun", tahun).order("created_at", { ascending: false }).limit(2000),
    db.from("pengambilan_zakat").select("*").eq("tahun", tahun).order("tgl_ambil", { ascending: false }).limit(2000),
    db.from("zakat_audit").select("*").eq("tahun", tahun).order("created_at", { ascending: false }).limit(100),
    db.from("infaq").select("*").eq("tahun", tahun).order("created_at", { ascending: false }).limit(2000),
  ]);
  return balas({
    ok: true, tahun, ringkas,
    kk: kkQ.data ?? [], anggota: anggotaQ.data ?? [],
    setoran: fitrahQ.data ?? [], mal: malQ.error ? [] : malQ.data ?? [],
    pengambilan: ambilQ.data ?? [], audit: auditQ.error ? [] : auditQ.data ?? [],
    infaq: infaqQ.error ? [] : infaqQ.data ?? [], infaqSqlSiap: !infaqQ.error,
    sqlSiap: ringkas.sqlSiap,
  });
}

export async function POST(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["bendahara"]))
    return balas({ ok: false, error: "Zakat adalah tugas Bendahara." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const db = getSupabaseAdmin();
  const body: any = await readJson(req);
  const aksi = teks(body?.aksi, 40);
  const tahun = Math.min(2100, Math.max(2020, Number(body?.tahun) || tahunIniWib()));
  const oleh = sesi.email;
  catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: `zakat:${aksi || "mutasi"}` });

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
      // Ubah setoran: simpan nilai lama buat audit, sumber/order online
      // tidak ditimpa jadi manual.
      const lamaSetoran = id
        ? (await db.from("zakat_fitrah").select("*").eq("id", id).maybeSingle()).data
        : null;
      if (id && !lamaSetoran) return balas({ ok: false, error: "Setoran yang diubah tidak ditemukan." }, 404);
      if (lamaSetoran?.sumber) payload.sumber = lamaSetoran.sumber;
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
      await catatAuditZakat(db, id && body?.id ? "ubah_setoran" : "setoran", oleh,
        lamaSetoran ? { id, lama: lamaSetoran, baru: payload } : { id, ...payload });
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
      const alasan = teks(body?.alasan, 300);
      if (!id || !alasan) return balas({ ok: false, error: "Alasan penghapusan setoran wajib diisi." }, 400);
      const { data: lama } = await db.from("zakat_fitrah").select("*").eq("id", id).maybeSingle();
      if (!lama) return balas({ ok: false, error: "Setoran tidak ditemukan." }, 404);
      const { error } = await db.from("zakat_fitrah").delete().eq("id", id);
      if (error) return balas({ ok: false, error: "Setoran gagal dihapus." }, 500);
      await catatAuditZakat(db, "hapus_setoran", oleh, { alasan, lama });
      return balas({ ok: true, msg: "Setoran dihapus, alasan dan data lamanya tercatat di audit." });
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

    // Menu Infaq sendiri (arahan Ubay 17 Des 2026): pencatatan dan
    // penyaluran terpisah dari zakat, saldo infaq dijaga server,
    // ubah/hapus wajib alasan dan masuk audit.
    if (aksi === "infaq" || aksi === "ubah_infaq") {
      const arah = body?.arah === "keluar" ? "keluar" : "masuk";
      const nominal = Math.round(angka(body?.nominal));
      const penyalur = teks(body?.penyalur, 80);
      if (!(nominal > 0)) return balas({ ok: false, error: "Nominal infaq wajib diisi." }, 400);
      if (arah === "keluar" && !penyalur) return balas({ ok: false, error: "Nama penyalur infaq wajib diisi." }, 400);
      const id = teks(body?.id, 60);
      const lama = id ? (await db.from("infaq").select("*").eq("id", id).maybeSingle()).data : null;
      if (id && !lama) return balas({ ok: false, error: "Catatan infaq tidak ditemukan. Jalankan supabase/infaq.sql dulu." }, 404);
      if (arah === "keluar") {
        const ringkas = await ringkasanZakat(db, tahun);
        const tersedia = ringkas.saldoInfaq + (lama?.arah === "keluar" ? Number(lama.nominal) || 0 : 0);
        if (nominal > tersedia) return balas({ ok: false, error: `Saldo infaq tidak cukup (saldo ${fmtRp(Math.max(0, tersedia))}).` }, 409);
      }
      const payload: Record<string, unknown> = {
        tahun, arah, nominal,
        kk_id: teks(body?.kk_id, 60) || null,
        nama: teks(body?.nama, 80) || "Hamba Allah",
        metode: teks(body?.metode, 40) || "tunai",
        peruntukan: teks(body?.peruntukan, 120) || null,
        penyalur: penyalur || null,
        catatan: teks(body?.catatan, 300) || null,
        status: "aktif", dicatat_oleh: oleh,
        tgl: tanggalSah(body?.tgl) || hariWib(),
      };
      const hasil = id
        ? await db.from("infaq").update(payload).eq("id", id).select("id").maybeSingle()
        : await db.from("infaq").insert(payload).select("id").maybeSingle();
      if (hasil.error) return balas({ ok: false, error: "Infaq belum bisa dicatat. Jalankan supabase/infaq.sql dulu." }, 503);
      const infaqId = hasil.data?.id ?? id;
      await catatAuditZakat(db, id ? "ubah_infaq" : arah === "masuk" ? "infaq_masuk" : "infaq_keluar", oleh,
        lama ? { id: infaqId, lama, baru: payload } : { id: infaqId, ...payload });
      let waMsg = "";
      if (payload.kk_id) {
        const wa = await kwitansiWaZakat(db, {
          kkId: String(payload.kk_id), kunci: `infaq:kwitansi:${infaqId}:${arah}:${nominal}`,
          judul: arah === "masuk" ? "Kwitansi Infaq" : "Tanda Terima Infaq", oleh,
          baris: [arah === "masuk"
            ? `Infaq sebesar ${fmtRp(nominal)} tercatat${payload.peruntukan ? ` untuk ${payload.peruntukan}` : ""}. Dicatat terpisah dari zakat.`
            : `Keluarga Bapak/Ibu menerima penyaluran infaq sebesar ${fmtRp(nominal)}${payload.peruntukan ? ` untuk ${payload.peruntukan}` : ""}, disalurkan ${penyalur}.`],
        });
        if (wa.terkirim) waMsg = " WA terkirim ke keluarga.";
      }
      return balas({ ok: true, msg: `${arah === "masuk" ? "Infaq masuk" : "Penyaluran infaq"} tercatat terpisah dari zakat.${waMsg}` });
    }

    if (aksi === "hapus_infaq") {
      const id = teks(body?.id, 60);
      const alasan = teks(body?.alasan, 300);
      if (!id || !alasan) return balas({ ok: false, error: "Alasan penghapusan infaq wajib diisi." }, 400);
      const { data: lama } = await db.from("infaq").select("*").eq("id", id).maybeSingle();
      if (!lama) return balas({ ok: false, error: "Catatan infaq tidak ditemukan." }, 404);
      const { error } = await db.from("infaq").delete().eq("id", id);
      if (error) return balas({ ok: false, error: "Catatan infaq gagal dihapus." }, 500);
      await catatAuditZakat(db, "hapus_infaq", oleh, { alasan, lama });
      return balas({ ok: true, msg: "Catatan infaq dihapus, alasan dan data lamanya tercatat di audit." });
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
      // Dobel/tripel per KK (setuju Ubay 17 Des 2026): jatah atas nama
      // KK, tiap jalur tercatat sendiri dengan alasan. Catatan kosong
      // berjudul bebas: admin memberi judulnya sendiri.
      const jalur = JALUR_PEMBAGIAN.some((j) => j.v === body?.jalur) ? body.jalur : "utama";
      // Setoran ke desa dan catatan sendiri dibedakan (Ubay 17 Des
      // 2026 01:30 WIB): tidak wajib penerima KK, cukup judul+alasan.
      const tanpaKk = jalurTanpaKk(jalur);
      const judul = tanpaKk ? teks(body?.judul, 80) : "";
      const alasanJalur = teks(body?.alasan_jalur, 300);
      if (!tipe || !amilNama || (!tanpaKk && !kkId)) {
        return balas({ ok: false, error: tanpaKk
          ? "Isi jenis penyerahan dan nama amil."
          : "Pilih penerima, jenis penyerahan, dan nama amil." }, 400);
      }
      if (tanpaKk && !judul) {
        return balas({ ok: false, error: jalur === "setoran_desa"
          ? "Setoran ke desa wajib diberi judul, mis. Setoran ke Desa Hanjuang."
          : "Catatan sendiri wajib diberi judul." }, 400);
      }
      if (tanpaKk && !alasanJalur) {
        return balas({ ok: false, error: "Alasan jalur ini wajib diisi supaya catatannya jelas." }, 400);
      }
      const ringkas = await ringkasanZakat(db, tahun);
      const p = ringkas.pengaturan;
      const qSudah = () => {
        const q = db.from("pengambilan_zakat").select("id, status, jalur, judul, alasan")
          .eq("tahun", tahun).eq("tipe", tipe);
        return tanpaKk ? q.is("kk_id", null) : q.eq("kk_id", kkId);
      };
      const [{ data: kk }, { data: anggota }, sudahQ] = await Promise.all([
        tanpaKk
          ? Promise.resolve({ data: null })
          : db.from("keluarga").select("id, kepala_keluarga, golongan_zakat, kategori_mustahiq").eq("id", kkId).maybeSingle(),
        tanpaKk
          ? Promise.resolve({ data: [] as any[] })
          : db.from("anggota_kk").select("id, is_yatim").eq("kk_id", kkId),
        qSudah(),
      ]);
      if (!tanpaKk && !kk) return balas({ ok: false, error: "Keluarga tidak ditemukan." }, 404);
      const sudahAktif = ((sudahQ.error
        ? (await (() => {
            const q = db.from("pengambilan_zakat").select("id, status").eq("tahun", tahun).eq("tipe", tipe);
            return tanpaKk ? q.is("kk_id", null) : q.eq("kk_id", kkId);
          })()).data
        : sudahQ.data) ?? []) as any[];
      const aktifRows = sudahAktif.filter((x) => x.status !== "dibatalkan");
      const urutan = aktifRows.length + 1;
      const judulJalur = labelJalur(jalur, judul);
      if (urutan > 1 && jalur === "utama" && !alasanJalur) {
        return balas({ ok: false, error: "KK ini sudah menerima jenis ini. Pilih jalur tambahannya (bantu masjid, panitia, setoran desa, atau catatan sendiri) atau isi alasan tambahannya." }, 400);
      }
      if (jalur !== "utama" && !alasanJalur) {
        return balas({ ok: false, error: `Alasan jalur "${judulJalur}" wajib diisi supaya catatannya jelas.` }, 400);
      }
      // Anti kepencet dobel: jalur + judul + alasan yang persis sama
      // tidak dicatat dua kali; jalur lain tetap bisa.
      const kunciJalur = `${jalur}|${judul.toLowerCase()}|${alasanJalur.toLowerCase()}`;
      if (aktifRows.some((x) => `${x.jalur || "utama"}|${String(x.judul || "").toLowerCase()}|${String(x.alasan || "").toLowerCase()}` === kunciJalur && (jalur !== "utama" || alasanJalur))) {
        return balas({ ok: false, error: `Jalur "${judulJalur}"${tanpaKk ? "" : " untuk KK ini"} sudah tercatat tahun ini. Bila memang catatan lain, ubah judul atau alasannya.` }, 409);
      }
      const jiwa = (anggota ?? []).length || 1;
      const yatim = (anggota ?? []).filter((a: any) => a.is_yatim).length;
      const kategori = kk?.golongan_zakat === "amil" ? "amil" : String(kk?.kategori_mustahiq || "");
      const jumlahManual = angka(body?.jumlah);
      let jumlah = 0;
      let jatahIdeal: number | null = null;
      if (tanpaKk) {
        // Tanpa KK tidak ada jatah otomatis per jiwa: jumlah manual
        // wajib, stok beras / saldo uang tetap dijaga server.
        if (!(jumlahManual > 0)) {
          return balas({ ok: false, error: tipe === "zakat_beras" ? "Isi beras yang diserahkan (kg)." : "Isi nominal uang yang diserahkan." }, 400);
        }
        jumlah = tipe === "zakat_beras" ? Math.round(jumlahManual * 100) / 100 : Math.round(jumlahManual);
        if (tipe === "zakat_beras" && jumlah > ringkas.stokBerasKg + 0.0001) {
          return balas({ ok: false, error: `Stok beras tidak cukup (stok ${fmtKg(ringkas.stokBerasKg)}).` }, 409);
        }
        if (tipe !== "zakat_beras" && jumlah > ringkas.sisaUang) {
          return balas({ ok: false, error: `Saldo uang zakat tidak cukup (sisa ${fmtRp(Math.max(0, ringkas.sisaUang))}).` }, 409);
        }
      } else if (tipe === "zakat_beras") {
        // Jatah utama hanya mustahiq/amil; jalur tambahan boleh KK
        // mana pun asal alasannya tercatat (mis. panitia, bantu masjid).
        if (jalur === "utama" && !["mustahiq", "amil"].includes(kk?.golongan_zakat)) {
          return balas({ ok: false, error: "Keluarga ini bukan mustahiq/amil terdaftar. Untuk jalur tambahan pilih jalurnya dan isi alasannya." }, 403);
        }
        jatahIdeal = jiwa * p.jatahKgPerJiwa * (p.bobotAsnaf[kategori] ?? 1);
        jumlah = jumlahManual > 0
          ? Math.round(jumlahManual * 100) / 100
          : Math.min(ringkas.stokBerasKg, jatahIdeal * ringkas.faktorProRata);
        if (!(jumlah > 0)) return balas({ ok: false, error: "Stok beras zakat kosong, penyerahan tidak bisa dicatat." }, 409);
        if (jumlah > ringkas.stokBerasKg + 0.0001) {
          return balas({ ok: false, error: `Stok beras tidak cukup (stok ${fmtKg(ringkas.stokBerasKg)}).` }, 409);
        }
      } else if (tipe === "santunan_uang") {
        jumlah = jumlahManual > 0 ? Math.round(jumlahManual) : yatim * p.santunanPerYatim;
        if (!(jumlah > 0)) return balas({ ok: false, error: "Tidak ada anak yatim terdata di keluarga ini, atau isi nominal santunannya." }, 403);
        if (jumlah > ringkas.sisaUang) return balas({ ok: false, error: `Saldo uang zakat tidak cukup (sisa ${fmtRp(Math.max(0, ringkas.sisaUang))}).` }, 409);
      } else {
        if (jalur === "utama" && !["mustahiq", "amil"].includes(kk?.golongan_zakat)) {
          return balas({ ok: false, error: "Keluarga ini bukan mustahiq/amil terdaftar. Untuk jalur tambahan pilih jalurnya dan isi alasannya." }, 403);
        }
        jumlah = Math.round(jumlahManual);
        if (!(jumlah > 0)) return balas({ ok: false, error: "Isi nominal uang yang diserahkan." }, 400);
        if (jumlah > ringkas.sisaUang) return balas({ ok: false, error: `Saldo uang zakat tidak cukup (sisa ${fmtRp(Math.max(0, ringkas.sisaUang))}).` }, 409);
      }
      const payload: Record<string, unknown> = {
        kk_id: tanpaKk ? null : kkId, tahun, tipe, jumlah,
        status: "aktif", amil_nama: amilNama, amil_email: oleh,
        kategori_asnaf: kategori || null, jatah_ideal: jatahIdeal,
        faktor_pro_rata: tipe === "zakat_beras" ? ringkas.faktorProRata : null,
        jalur, judul: judul || null, alasan: alasanJalur || null,
      };
      let hasil = await db.from("pengambilan_zakat").insert(payload).select("id").maybeSingle();
      if (hasil.error && /jalur|judul|alasan/.test(hasil.error.message) && urutan === 1 && jalur === "utama") {
        const { jalur: _j, judul: _jd, alasan: _a, ...tanpaJalur } = payload;
        hasil = await db.from("pengambilan_zakat").insert(tanpaJalur).select("id").maybeSingle();
        if (hasil.error && /status|amil_|kategori_asnaf|jatah_ideal|faktor/.test(hasil.error.message)) {
          hasil = await db.from("pengambilan_zakat")
            .insert({ kk_id: kkId, tahun, tipe, jumlah }).select("id").maybeSingle();
        }
      }
      if (hasil.error) {
        const perluSql = /jalur|judul|alasan|duplicate|unique/i.test(hasil.error.message);
        const perluSqlTanpaKk = tanpaKk && /kk_id|not-null|null value/i.test(hasil.error.message);
        return balas({ ok: false, error: perluSqlTanpaKk
          ? "Jalur tanpa penerima KK belum bisa dicatat. Jalankan supabase/zakat-tanpa-kk.sql sekali di Supabase SQL Editor."
          : perluSql
          ? "Pembagian dobel/tripel belum bisa dicatat. Jalankan supabase/zakat-jalur.sql sekali di Supabase SQL Editor."
          : "Penyerahan gagal dicatat." }, 409);
      }
      await catatAuditZakat(db, "serahkan", oleh, { id: hasil.data?.id, urutan, ...payload });
      const wa = tanpaKk ? { terkirim: false } : await kwitansiWaZakat(db, {
        kkId, kunci: `zakat:kwitansi:serah:${hasil.data?.id}`,
        judul: "Tanda Terima Zakat", oleh,
        baris: [
          `Keluarga Bapak/Ibu menerima ${tipe === "zakat_beras" ? fmtKg(jumlah) + " beras zakat" : fmtRp(jumlah) + (tipe === "santunan_uang" ? " santunan yatim" : " zakat")} tahun ${tahun}, diserahkan amil ${amilNama}.`,
          `Jalur: ${judulJalur}${urutan > 1 ? ` (penerimaan ke-${urutan} jenis ini)` : ""}${alasanJalur ? `. Alasan: ${alasanJalur}` : ""}.`,
        ],
      });
      return balas({ ok: true, msg: `Penyerahan jalur "${judulJalur}" tercatat oleh amil ${amilNama}${!tanpaKk && urutan > 1 ? ` (ke-${urutan} untuk KK ini)` : ""}.${wa.terkirim ? " Tanda terima WA terkirim." : ""}` });
    }

    // Ubah/hapus catatan pembagian (arahan Ubay 17 Des 2026): keliru
    // bisa dibetulkan, wajib alasan, nilai lama masuk audit, stok dan
    // saldo tetap dijaga server.
    if (aksi === "ubah_serahkan") {
      const id = teks(body?.id, 60);
      const alasan = teks(body?.alasan, 300);
      const amilNama = teks(body?.amil_nama, 80);
      const jumlahBaru = angka(body?.jumlah);
      if (!id || !alasan || !amilNama || !(jumlahBaru > 0)) {
        return balas({ ok: false, error: "Isi jumlah, nama amil, dan alasan perubahan." }, 400);
      }
      const { data: lama } = await db.from("pengambilan_zakat").select("*").eq("id", id).maybeSingle();
      if (!lama) return balas({ ok: false, error: "Catatan pembagian tidak ditemukan." }, 404);
      if (lama.status === "dibatalkan") return balas({ ok: false, error: "Penyerahan yang sudah dibatalkan tidak bisa diubah." }, 409);
      const ringkas = await ringkasanZakat(db, tahun);
      const tersedia = lama.tipe === "zakat_beras"
        ? ringkas.stokBerasKg + (Number(lama.jumlah) || 0)
        : ringkas.sisaUang + (Number(lama.jumlah) || 0);
      const jumlah = lama.tipe === "zakat_beras" ? Math.round(jumlahBaru * 100) / 100 : Math.round(jumlahBaru);
      if (jumlah > tersedia) {
        return balas({ ok: false, error: lama.tipe === "zakat_beras"
          ? `Stok beras tidak cukup (tersedia ${fmtKg(Math.max(0, tersedia))} termasuk catatan ini).`
          : `Saldo uang zakat tidak cukup (tersedia ${fmtRp(Math.max(0, tersedia))} termasuk catatan ini).` }, 409);
      }
      const jalurBaru = JALUR_PEMBAGIAN.some((j) => j.v === body?.jalur) ? body.jalur : (lama.jalur || "utama");
      const tanpaKkBaru = jalurTanpaKk(jalurBaru);
      const judulBaru = tanpaKkBaru ? teks(body?.judul, 80) : "";
      if (tanpaKkBaru && !judulBaru) {
        return balas({ ok: false, error: "Jalur tanpa penerima KK wajib diberi judul." }, 400);
      }
      const alasanJalurBaru = teks(body?.alasan_jalur, 300);
      if (tanpaKkBaru && !alasanJalurBaru) {
        return balas({ ok: false, error: "Alasan jalur ini wajib diisi supaya catatannya jelas." }, 400);
      }
      if (!tanpaKkBaru && !lama.kk_id) {
        return balas({ ok: false, error: "Catatan tanpa penerima KK tidak bisa diubah jadi jalur KK. Buat catatan penyerahan baru untuk KK itu." }, 400);
      }
      const ubahPayload: Record<string, unknown> = {
        jumlah, amil_nama: amilNama, amil_email: oleh,
        kk_id: tanpaKkBaru ? null : lama.kk_id,
        jalur: jalurBaru, judul: judulBaru || null, alasan: alasanJalurBaru || null,
      };
      let { data, error } = await db.from("pengambilan_zakat")
        .update(ubahPayload)
        .eq("id", id).select("id, kk_id, tipe, jumlah").maybeSingle();
      if (error && /jalur|judul|alasan/.test(error.message)) {
        const { jalur: _j, judul: _jd, alasan: _a, ...tanpaJalur } = ubahPayload;
        ({ data, error } = await db.from("pengambilan_zakat")
          .update(tanpaJalur)
          .eq("id", id).select("id, kk_id, tipe, jumlah").maybeSingle());
      }
      if (error || !data) return balas({ ok: false, error: "Perubahan pembagian gagal disimpan." }, 500);
      await catatAuditZakat(db, "ubah_serahkan", oleh, { id, alasan, lama, baru: { jumlah, amil_nama: amilNama, jalur: jalurBaru, judul: judulBaru || null, alasan_jalur: alasanJalurBaru || null } });
      const wa = lama.kk_id && !tanpaKkBaru ? await kwitansiWaZakat(db, {
        kkId: lama.kk_id, kunci: `zakat:kwitansi:serah-ubah:${id}:${jumlah}:${alasan.slice(0, 40)}`,
        judul: "Koreksi Penyerahan Zakat", oleh,
        baris: [`Catatan penyerahan zakat tahun ${tahun} dibetulkan menjadi ${lama.tipe === "zakat_beras" ? fmtKg(jumlah) + " beras zakat" : fmtRp(jumlah)}, diserahkan amil ${amilNama}.`],
      }) : { terkirim: false };
      return balas({ ok: true, msg: `Pembagian dibetulkan dan tercatat di audit.${wa.terkirim ? " Koreksi WA terkirim ke keluarga." : ""}` });
    }

    if (aksi === "hapus_serahkan") {
      const id = teks(body?.id, 60);
      const alasan = teks(body?.alasan, 300);
      if (!id || !alasan) return balas({ ok: false, error: "Alasan penghapusan pembagian wajib diisi." }, 400);
      const { data: lama } = await db.from("pengambilan_zakat").select("*").eq("id", id).maybeSingle();
      if (!lama) return balas({ ok: false, error: "Catatan pembagian tidak ditemukan." }, 404);
      const { error } = await db.from("pengambilan_zakat").delete().eq("id", id);
      if (error) return balas({ ok: false, error: "Catatan pembagian gagal dihapus." }, 500);
      await catatAuditZakat(db, "hapus_serahkan", oleh, { alasan, lama });
      return balas({ ok: true, msg: "Catatan pembagian dihapus, stok/saldo kembali, alasan dan data lamanya tercatat di audit." });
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
