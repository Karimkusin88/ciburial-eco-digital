// lib/zakat-server.ts — logika zakat HANYA di server.
// Satu sumber angka: pengaturan_zakat per tahun (admin bisa ubah tiap
// musim). Sebelum SQL zakat-lengkap.sql dijalankan, nilai bawaan di
// bawah dipakai agar halaman tetap jalan dan angkanya konsisten di
// kiosk, admin, WA, dan pembayaran online.
// Dana zakat TERPISAH tegas dari Dukung Ciburial: pembayaran online
// berawalan ZAKAT- dicatat ke zakat_fitrah/zakat_mal, tidak pernah ke
// tabel transaksi (kas dukungan).
import type { SupabaseClient } from "@supabase/supabase-js";
import { cariWargaByNfc, hariWib } from "@/lib/warga-server";
import { kirimPengingatWa, nomorWaKk } from "@/lib/wa-warga-server";

if (typeof window !== "undefined") {
  throw new Error("zakat-server hanya boleh dipakai di server.");
}

export function tahunIniWib(): number {
  return Number(hariWib().slice(0, 4));
}

export const ASNAF = [
  { v: "fakir", l: "Fakir", bobot: 1.5 },
  { v: "miskin", l: "Miskin", bobot: 1.25 },
  { v: "amil", l: "Amil", bobot: 1 },
  { v: "muallaf", l: "Muallaf", bobot: 1 },
  { v: "riqab", l: "Riqab", bobot: 1 },
  { v: "gharimin", l: "Gharimin", bobot: 1 },
  { v: "fisabilillah", l: "Fisabilillah", bobot: 1 },
  { v: "ibnu_sabil", l: "Ibnu Sabil", bobot: 1 },
] as const;
export type Asnaf = (typeof ASNAF)[number]["v"];
export const labelAsnaf = (v?: string | null) =>
  ASNAF.find((a) => a.v === v)?.l ?? "Belum dikategorikan";

// Pembagian bisa dobel/tripel per KK (setuju Ubay 17 Des 2026): jatah
// atas nama KK, tiap jalur tercatat sendiri dengan alasan, misalnya
// miskin sekaligus rajin bantu masjid, jadi panitia, atau ada setoran
// beras ke desa. Ada juga catatan kosong berjudul bebas yang admin
// beri judul sendiri. Jalur utama tetap jatah asnaf KK itu.
export const JALUR_PEMBAGIAN = [
  { v: "utama", l: "Jatah utama asnaf" },
  { v: "bantu_masjid", l: "Rajin bantu masjid" },
  { v: "panitia", l: "Panitia pembagian" },
  { v: "setoran_desa", l: "Setoran beras ke desa" },
  { v: "sendiri", l: "Catatan sendiri (judul bebas)" },
] as const;
export type JalurPembagian = (typeof JALUR_PEMBAGIAN)[number]["v"];
// Dua jalur tanpa penerima KK (keluhan Ubay 17 Des 2026 01:30 WIB):
// setoran ke desa dan catatan sendiri cukup judul + alasan.
export const JALUR_TANPA_KK = ["setoran_desa", "sendiri"] as const;
export const jalurTanpaKk = (v?: string | null) =>
  (JALUR_TANPA_KK as readonly string[]).includes(String(v || ""));
export const labelJalur = (v?: string | null, judul?: string | null) =>
  jalurTanpaKk(v) && judul?.trim()
    ? judul.trim()
    : JALUR_PEMBAGIAN.find((j) => j.v === v)?.l ?? "Jatah utama asnaf";

export interface PengaturanZakat {
  tahun: number;
  musim: string;
  kewajibanKgPerJiwa: number;
  kewajibanUangPerJiwa: number;
  jatahKgPerJiwa: number;
  santunanPerYatim: number;
  hargaEmasPerGram: number;
  nisabEmasGram: number;
  persenAmil: number;
  bobotAsnaf: Record<string, number>;
  penerimaanMulai: string | null;
  penerimaanSelesai: string | null;
  pembagianTanggal: string | null;
  sqlSiap: boolean;
}

// Harga emas Antam Logam Mulia 16 Desember 2026: Rp2.483.000/gram.
export const HARGA_EMAS_PER_GRAM_TERBARU = 2483000;

export function pengaturanBawaan(tahun = tahunIniWib()): PengaturanZakat {
  return {
    tahun,
    musim: `Ramadhan ${tahun}`,
    // Keputusan lama Ubay: kewajiban 2,5 kg; jatah terima 2,0 kg.
    // Selisihnya dijelaskan terbuka sebagai cadangan amil/operasional
    // penyaluran dan sisa stok, bukan hilang diam-diam.
    kewajibanKgPerJiwa: 2.5,
    kewajibanUangPerJiwa: 40000,
    jatahKgPerJiwa: 2.0,
    santunanPerYatim: 50000,
    hargaEmasPerGram: HARGA_EMAS_PER_GRAM_TERBARU,
    nisabEmasGram: 85,
    persenAmil: 12.5,
    bobotAsnaf: Object.fromEntries(ASNAF.map((a) => [a.v, a.bobot])),
    penerimaanMulai: null,
    penerimaanSelesai: null,
    pembagianTanggal: null,
    sqlSiap: false,
  };
}

const num = (v: unknown, bawaan: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : bawaan;
};

export async function ambilPengaturanZakat(
  db: SupabaseClient,
  tahun = tahunIniWib()
): Promise<PengaturanZakat> {
  const bawaan = pengaturanBawaan(tahun);
  const { data, error } = await db
    .from("pengaturan_zakat")
    .select("*")
    .eq("tahun", tahun)
    .maybeSingle();
  if (error || !data) return bawaan;
  const bobot = { ...bawaan.bobotAsnaf };
  if (data.bobot_asnaf && typeof data.bobot_asnaf === "object") {
    for (const a of ASNAF) bobot[a.v] = num((data.bobot_asnaf as any)[a.v], bobot[a.v]);
  }
  return {
    tahun,
    musim: String(data.musim || bawaan.musim),
    kewajibanKgPerJiwa: num(data.kewajiban_kg_per_jiwa, bawaan.kewajibanKgPerJiwa),
    kewajibanUangPerJiwa: num(data.kewajiban_uang_per_jiwa, bawaan.kewajibanUangPerJiwa),
    jatahKgPerJiwa: num(data.jatah_kg_per_jiwa, bawaan.jatahKgPerJiwa),
    santunanPerYatim: num(data.santunan_per_yatim, bawaan.santunanPerYatim),
    // Baris lama yang masih memakai bawaan usang Rp1.400.000 diganti
    // harga terbaru; nilai lain hasil edit admin tetap dihormati.
    hargaEmasPerGram: (() => { const h = num(data.harga_emas_per_gram, bawaan.hargaEmasPerGram); return h === 1400000 ? HARGA_EMAS_PER_GRAM_TERBARU : h; })(),
    nisabEmasGram: num(data.nisab_emas_gram, bawaan.nisabEmasGram),
    persenAmil: Math.min(100, num(data.persen_amil, bawaan.persenAmil)),
    bobotAsnaf: bobot,
    penerimaanMulai: data.penerimaan_mulai ? String(data.penerimaan_mulai).slice(0, 10) : null,
    penerimaanSelesai: data.penerimaan_selesai ? String(data.penerimaan_selesai).slice(0, 10) : null,
    pembagianTanggal: data.pembagian_tanggal ? String(data.pembagian_tanggal).slice(0, 10) : null,
    sqlSiap: true,
  };
}

export interface RingkasanZakat {
  tahun: number;
  pengaturan: PengaturanZakat;
  berasMasukKg: number;
  berasKeluarKg: number;
  stokBerasKg: number;
  uangFitrah: number;
  uangMal: number;
  infaq: number;
  infaqMasuk: number;
  infaqKeluar: number;
  saldoInfaq: number;
  uangMasuk: number;
  uangKeluar: number;
  sisaUang: number;
  santunanKeluar: number;
  jiwaMustahiq: number;
  kkMustahiq: number;
  targetJatahKg: number;
  faktorProRata: number;
  jatahAktualPerJiwa: number;
  perAsnaf: { kategori: string; label: string; kk: number; jiwa: number; bobot: number }[];
  sqlSiap: boolean;
}

const aktif = (r: any) => !["dibatalkan", "refund", "chargeback"].includes(String(r?.status ?? "aktif"));

async function semuaBaris(db: SupabaseClient, tabel: string, kolom: string, tahun: number) {
  const { data, error } = await db.from(tabel).select(kolom).eq("tahun", tahun).limit(10000);
  return { rows: error ? [] : ((data ?? []) as any[]), error };
}

export async function ringkasanZakat(
  db: SupabaseClient,
  tahun = tahunIniWib()
): Promise<RingkasanZakat> {
  const pengaturan = await ambilPengaturanZakat(db, tahun);
  const [fitrahQ, ambilQ, malQ, infaqQ, kkQ, anggotaQ] = await Promise.all([
    semuaBaris(db, "zakat_fitrah", "jenis, nominal_kg, nominal_uang, infaq_uang, status", tahun),
    semuaBaris(db, "pengambilan_zakat", "tipe, jumlah, status", tahun),
    semuaBaris(db, "zakat_mal", "jenis, nominal, status", tahun),
    semuaBaris(db, "infaq", "arah, nominal, status", tahun),
    db.from("keluarga").select("id, golongan_zakat, kategori_mustahiq").limit(5000),
    db.from("anggota_kk").select("kk_id").limit(10000),
  ]);
  // Kolom status mungkin belum ada sebelum SQL: ulangi tanpa status.
  const fitrah = fitrahQ.error
    ? (await semuaBaris(db, "zakat_fitrah", "jenis, nominal_kg, nominal_uang, infaq_uang", tahun)).rows
    : fitrahQ.rows;
  const ambil = ambilQ.error
    ? (await semuaBaris(db, "pengambilan_zakat", "tipe, jumlah", tahun)).rows
    : ambilQ.rows;
  const mal = malQ.rows;
  const jumlah = (rows: any[], saring: (r: any) => boolean, kolom: string) =>
    rows.filter((r) => aktif(r) && saring(r)).reduce((s, r) => s + (Number(r[kolom]) || 0), 0);

  const berasMasukKg = jumlah(fitrah, (z) => z.jenis === "beras", "nominal_kg");
  const berasKeluarKg = jumlah(ambil, (p) => p.tipe === "zakat_beras", "jumlah");
  const uangFitrah = jumlah(fitrah, (z) => z.jenis === "uang", "nominal_uang");
  const infaqFitrah = jumlah(fitrah, () => true, "infaq_uang");
  const uangMal = jumlah(mal, (m) => m.jenis !== "infaq", "nominal");
  const infaqMal = jumlah(mal, (m) => m.jenis === "infaq", "nominal");
  // Infaq terpisah tegas dari zakat (menu Infaq sendiri, 17 Des 2026):
  // infaq tambahan lama tetap terhitung saldo infaq, bukan sisa zakat.
  const infaqTabel = infaqQ.error ? [] : infaqQ.rows;
  const infaqMasuk = infaqFitrah + infaqMal + jumlah(infaqTabel, (r) => r.arah === "masuk", "nominal");
  const infaqKeluar = jumlah(infaqTabel, (r) => r.arah === "keluar", "nominal");
  const infaq = infaqMasuk;
  const uangMasuk = uangFitrah + uangMal;
  const uangKeluar = jumlah(ambil, (p) => p.tipe !== "zakat_beras", "jumlah");
  const santunanKeluar = jumlah(ambil, (p) => p.tipe === "santunan_uang", "jumlah");

  const jiwaPerKk = new Map<string, number>();
  for (const a of (anggotaQ.data ?? []) as any[]) {
    jiwaPerKk.set(a.kk_id, (jiwaPerKk.get(a.kk_id) ?? 0) + 1);
  }
  const mustahiq = ((kkQ.data ?? []) as any[]).filter(
    (k) => k.golongan_zakat === "mustahiq" || k.golongan_zakat === "amil"
  );
  let jiwaMustahiq = 0;
  let targetJatahKg = 0;
  const petaAsnaf = new Map<string, { kategori: string; label: string; kk: number; jiwa: number; bobot: number }>();
  for (const k of mustahiq) {
    const jiwa = jiwaPerKk.get(k.id) || 1;
    const kategori = k.golongan_zakat === "amil" ? "amil" : String(k.kategori_mustahiq || "");
    const bobot = pengaturan.bobotAsnaf[kategori] ?? 1;
    jiwaMustahiq += jiwa;
    targetJatahKg += jiwa * pengaturan.jatahKgPerJiwa * bobot;
    const kunci = kategori || "belum";
    const lama = petaAsnaf.get(kunci) ?? {
      kategori: kunci, label: labelAsnaf(kategori), kk: 0, jiwa: 0, bobot,
    };
    lama.kk++; lama.jiwa += jiwa;
    petaAsnaf.set(kunci, lama);
  }
  const stokBerasKg = Math.max(0, berasMasukKg - berasKeluarKg);
  // Pro-rata dihitung dari stok yang masih ada terhadap target yang
  // belum terpenuhi, sehingga penyerahan awal tidak menghabiskan stok
  // untuk yang datang belakangan secara tidak adil.
  const targetBelum = Math.max(0, targetJatahKg - berasKeluarKg);
  const faktorProRata = targetBelum > 0 ? Math.min(1, stokBerasKg / targetBelum) : 1;

  return {
    tahun, pengaturan,
    berasMasukKg, berasKeluarKg, stokBerasKg,
    uangFitrah, uangMal, infaq, infaqMasuk, infaqKeluar,
    saldoInfaq: infaqMasuk - infaqKeluar, uangMasuk, uangKeluar,
    sisaUang: uangMasuk - uangKeluar,
    santunanKeluar,
    jiwaMustahiq, kkMustahiq: mustahiq.length,
    targetJatahKg, faktorProRata,
    jatahAktualPerJiwa: pengaturan.jatahKgPerJiwa * faktorProRata,
    perAsnaf: [...petaAsnaf.values()].sort((a, b) => b.jiwa - a.jiwa),
    sqlSiap: pengaturan.sqlSiap && !malQ.error,
  };
}

export interface StatusZakatKeluarga {
  kk_id: string;
  kepala: string;
  rt: string;
  jiwa: number;
  yatimCount: number;
  isMustahiq: boolean;
  golongan: string;
  kategoriAsnaf: string;
  labelAsnaf: string;
  tahun: number;
  musim: string;
  statusBayar: { jenis: string; nominal_kg: number | null; nominal_uang: number | null } | null;
  kewajibanKg: number;
  kewajibanUang: number;
  terbayarKg: number;
  terbayarUang: number;
  kekuranganKg: number;
  kekuranganUang: number;
  lunas: boolean;
  sudahAmbilBeras: boolean;
  sudahAmbilUang: boolean;
  // Berapa jalur pembagian aktif yang sudah diterima KK ini (dobel/
  // tripel tercatat sendiri-sendiri di admin).
  jalurBeras: number;
  jalurUang: number;
  jatahIdealBeras: number;
  totalJatahBeras: number;
  faktorProRata: number;
  stokBerasKg: number;
  totalSantunanUang: number;
  jatahPerJiwa: number;
  kewajibanKgPerJiwa: number;
  kewajibanUangPerJiwa: number;
  santunanPerYatim: number;
  pembagianTanggal: string | null;
}

export async function statusZakatByNfc(
  db: SupabaseClient,
  nfcId: string
): Promise<StatusZakatKeluarga | null> {
  const warga = await cariWargaByNfc(db, nfcId);
  if (!warga) return null;
  const tahun = tahunIniWib();
  const ringkas = await ringkasanZakat(db, tahun);
  const p = ringkas.pengaturan;

  const [{ data: kk }, { data: anggota }, setorQ, ambilQ] = await Promise.all([
    db.from("keluarga").select("id, kepala_keluarga, rt, golongan_zakat, kategori_mustahiq").eq("id", warga.kk_id).maybeSingle(),
    db.from("anggota_kk").select("id, is_yatim").eq("kk_id", warga.kk_id),
    db.from("zakat_fitrah").select("jenis, nominal_kg, nominal_uang, status").eq("kk_id", warga.kk_id).eq("tahun", tahun),
    db.from("pengambilan_zakat").select("tipe, status, jalur").eq("kk_id", warga.kk_id).eq("tahun", tahun),
  ]);
  if (!kk) return null;
  const setorRows = setorQ.error
    ? (await db.from("zakat_fitrah").select("jenis, nominal_kg, nominal_uang").eq("kk_id", warga.kk_id).eq("tahun", tahun)).data
    : setorQ.data;
  const ambil = ambilQ.error
    ? (await db.from("pengambilan_zakat").select("tipe").eq("kk_id", warga.kk_id).eq("tahun", tahun)).data
    : ambilQ.data;

  const jiwa = (anggota ?? []).length || 1;
  const yatimCount = (anggota ?? []).filter((a: any) => a.is_yatim).length;
  const rows = ((setorRows ?? []) as any[]).filter(aktif);
  const terbayarKg = rows.filter((z) => z.jenis === "beras")
    .reduce((s, z) => s + (Number(z.nominal_kg) || 0), 0);
  const terbayarUang = rows.filter((z) => z.jenis === "uang")
    .reduce((s, z) => s + (Number(z.nominal_uang) || 0), 0);
  const kewajibanKg = jiwa * p.kewajibanKgPerJiwa;
  const kewajibanUang = jiwa * p.kewajibanUangPerJiwa;
  const porsi = (kewajibanKg > 0 ? terbayarKg / kewajibanKg : 0) +
    (kewajibanUang > 0 ? terbayarUang / kewajibanUang : 0);
  const kategori = kk.golongan_zakat === "amil" ? "amil" : String(kk.kategori_mustahiq || "");
  const bobot = p.bobotAsnaf[kategori] ?? 1;
  const jatahIdeal = jiwa * p.jatahKgPerJiwa * bobot;
  const ambilAktif = ((ambil ?? []) as any[]).filter(aktif);

  return {
    kk_id: kk.id,
    kepala: kk.kepala_keluarga,
    rt: kk.rt ?? "",
    jiwa, yatimCount,
    isMustahiq: kk.golongan_zakat === "mustahiq" || kk.golongan_zakat === "amil",
    golongan: kk.golongan_zakat ?? "netral",
    kategoriAsnaf: kategori,
    labelAsnaf: labelAsnaf(kategori),
    tahun, musim: p.musim,
    statusBayar: rows[0] ?? null,
    kewajibanKg, kewajibanUang, terbayarKg, terbayarUang,
    kekuranganKg: Math.max(0, kewajibanKg * (1 - Math.min(1, porsi))),
    kekuranganUang: Math.max(0, kewajibanUang * (1 - Math.min(1, porsi))),
    lunas: porsi >= 1,
    // Kiosk hanya menyerahkan jatah utama; jalur tambahan (dobel/
    // tripel) dicatat admin dengan alasan, jadi tidak menutup kiosk.
    sudahAmbilBeras: ambilAktif.some((x) => x.tipe === "zakat_beras" && (!x.jalur || x.jalur === "utama")),
    sudahAmbilUang: ambilAktif.some((x) => x.tipe === "santunan_uang" && (!x.jalur || x.jalur === "utama")),
    jalurBeras: ambilAktif.filter((x) => x.tipe === "zakat_beras").length,
    jalurUang: ambilAktif.filter((x) => x.tipe !== "zakat_beras").length,
    jatahIdealBeras: jatahIdeal,
    totalJatahBeras: Math.min(ringkas.stokBerasKg, jatahIdeal * ringkas.faktorProRata),
    faktorProRata: ringkas.faktorProRata,
    stokBerasKg: ringkas.stokBerasKg,
    totalSantunanUang: yatimCount * p.santunanPerYatim,
    jatahPerJiwa: p.jatahKgPerJiwa,
    kewajibanKgPerJiwa: p.kewajibanKgPerJiwa,
    kewajibanUangPerJiwa: p.kewajibanUangPerJiwa,
    santunanPerYatim: p.santunanPerYatim,
    pembagianTanggal: p.pembagianTanggal,
  };
}

export async function catatAuditZakat(
  db: SupabaseClient,
  aksi: string,
  oleh: string,
  detail: Record<string, unknown>
) {
  const { error } = await db.from("zakat_audit").insert({
    aksi, oleh, detail, tahun: tahunIniWib(),
  });
  if (error) console.error("Audit zakat gagal:", error.message);
}

const fmtRp = (n: number) => "Rp" + Math.round(n).toLocaleString("id-ID");
const fmtKg = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " kg";

/** Kwitansi WA pribadi ke KK (bukan siaran), anti dobel per kunci. */
export async function kwitansiWaZakat(
  db: SupabaseClient,
  opts: { kkId: string; kunci: string; judul: string; baris: string[]; oleh: string }
) {
  const penerima = await nomorWaKk(db, opts.kkId, { hubungan: "kepala" });
  if (!penerima) return { terkirim: false, tanpaNomor: true };
  const hasil = await kirimPengingatWa(db, {
    kunci: opts.kunci,
    layanan: "zakat",
    penerima,
    pesan: [`*Karang Taruna Ciburial — ${opts.judul}*`, "", ...opts.baris, "", "Terima kasih. Catatan ini khusus untuk keluarga Bapak/Ibu."].join("\n"),
    dikirimOleh: opts.oleh,
  });
  return { ...hasil, tanpaNomor: false };
}

export { fmtRp, fmtKg };
