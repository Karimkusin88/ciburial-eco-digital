// lib/warga-server.ts — pencarian warga dari UID NFC, HANYA di server.
// Hasil fungsi ini berisi data internal (id, kk_id, tgl lahir) untuk
// dipakai API route; jangan teruskan mentah-mentah ke browser.
import type { SupabaseClient } from "@supabase/supabase-js";
import { hashNfcId, varianNfcLama } from "@/lib/nfc-hash";

if (typeof window !== "undefined") {
  throw new Error("warga-server hanya boleh dipakai di server.");
}

export interface WargaInternal {
  /** id anggota_kk, atau id keluarga bila kartu milik kepala keluarga */
  id: string;
  kk_id: string;
  nama: string;
  rt: string;
  tgl_lahir: string | null;
  hubungan: string | null;
  saldo_poin: number;
  sumber: "anggota" | "keluarga";
}

/** Tanggal hari ini di Asia/Jakarta (YYYY-MM-DD). */
export function hariWib(kapan: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(kapan);
}

/** Rentang UTC satu hari WIB, untuk filter created_at (timestamptz). */
export function rentangHariWib(hari: string): { mulai: string; selesai: string } {
  return { mulai: `${hari}T00:00:00+07:00`, selesai: `${hari}T23:59:59.999+07:00` };
}

/**
 * Umur penuh; null bila tanggal lahir kosong/tidak valid. Pemanggil yang
 * menegakkan syarat umur (mis. voting 18+) WAJIB membedakan null dari
 * "belum cukup umur" agar pesannya jujur.
 */
export function umurOrNull(tglLahir: string | null | undefined): number | null {
  if (!tglLahir) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(tglLahir));
  if (!m) return null;
  const [ly, lm, ld] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const cek = new Date(Date.UTC(ly, lm - 1, ld));
  if (cek.getUTCFullYear() !== ly || cek.getUTCMonth() !== lm - 1 || cek.getUTCDate() !== ld) return null;
  const [ky, km, kd] = hariWib().split("-").map(Number);
  let umur = ky - ly;
  if (km < lm || (km === lm && kd < ld)) umur--;
  return umur;
}

export function hitungUmur(tglLahir: string | null): number {
  return umurOrNull(tglLahir) ?? 0;
}

/**
 * Cari baris berdasarkan kartu: hash lebih dulu (nfc_id_hash), fallback
 * kolom polos selama transisi. Bila fallback berhasil, hash diisi sekalian
 * (best-effort). Toleran sebelum supabase/hash-nfc.sql dijalankan:
 * query hash yang error karena kolom belum ada langsung jatuh ke polos.
 */
async function cariByKartu(
  db: SupabaseClient,
  tabel: "anggota_kk" | "keluarga",
  kolom: string,
  nfcId: string
): Promise<Record<string, any> | null> {
  const hash = hashNfcId(nfcId);
  const viaHash = await db.from(tabel).select(kolom).eq("nfc_id_hash", hash).limit(1).maybeSingle();
  if (!viaHash.error && viaHash.data) return viaHash.data as Record<string, any>;

  for (const varian of varianNfcLama(nfcId)) {
    const { data } = await db.from(tabel).select(kolom).eq("nfc_id", varian).limit(1).maybeSingle();
    if (data) {
      // Isi hash agar pencarian berikutnya tidak perlu kolom polos lagi.
      await db.from(tabel).update({ nfc_id_hash: hash }).eq("id", (data as any).id).is("nfc_id_hash", null);
      return data as Record<string, any>;
    }
  }
  return null;
}

/**
 * Cari pemilik kartu: pertama anggota_kk, lalu kepala keluarga.
 * Mengembalikan null bila kartu tidak terdaftar.
 */
export async function cariWargaByNfc(
  db: SupabaseClient,
  nfcId: string
): Promise<WargaInternal | null> {
  const anggota = await cariByKartu(
    db, "anggota_kk",
    "id, kk_id, nama, tgl_lahir, hubungan, saldo_poin, keluarga(rt)",
    nfcId
  );

  if (anggota) {
    return {
      id: anggota.id,
      kk_id: anggota.kk_id,
      nama: anggota.nama,
      rt: (anggota.keluarga as { rt?: string } | null)?.rt ?? "",
      tgl_lahir: anggota.tgl_lahir ?? null,
      hubungan: anggota.hubungan ?? null,
      saldo_poin: anggota.saldo_poin ?? 0,
      sumber: "anggota",
    };
  }

  const kk = await cariByKartu(
    db, "keluarga",
    "id, kepala_keluarga, rt, tgl_lahir_kepala",
    nfcId
  );

  if (kk) {
    return {
      id: kk.id,
      kk_id: kk.id,
      nama: kk.kepala_keluarga,
      rt: kk.rt ?? "",
      tgl_lahir: kk.tgl_lahir_kepala ?? null,
      hubungan: "kepala",
      saldo_poin: 0,
      sumber: "keluarga",
    };
  }

  return null;
}

/**
 * Sinkronkan saldo KK turunan: saldo_poin.total_poin = jumlah
 * anggota_kk.saldo_poin semua anggota KK itu (saldo resmi per orang).
 * Bila hitungKg, total_setor_kg dihitung ulang dari setor_sampah.
 * Mengembalikan true bila baris saldo_poin berhasil ditulis.
 */
export async function sinkronSaldoKk(
  db: SupabaseClient,
  kkId: string,
  opts?: { hitungKg?: boolean }
): Promise<boolean> {
  const { data: anggota, error } = await db
    .from("anggota_kk").select("saldo_poin").eq("kk_id", kkId);
  if (error) return false;
  const totalPoin = (anggota ?? []).reduce((a: number, r: any) => a + (Number(r.saldo_poin) || 0), 0);

  let totalKg: number | undefined;
  if (opts?.hitungKg) {
    const { data: setor, error: errKg } = await db
      .from("setor_sampah").select("berat_kg").eq("kk_id", kkId);
    if (!errKg) totalKg = (setor ?? []).reduce((a: number, r: any) => a + (Number(r.berat_kg) || 0), 0);
  }

  const { data: existing } = await db
    .from("saldo_poin").select("kk_id, total_setor_kg").eq("kk_id", kkId).maybeSingle();
  const payload: Record<string, unknown> = {
    total_poin: totalPoin,
    last_update: new Date().toISOString(),
  };
  if (totalKg !== undefined) payload.total_setor_kg = Math.round(totalKg * 1000) / 1000;
  if (existing) {
    const { error: errUp } = await db.from("saldo_poin").update(payload).eq("kk_id", kkId);
    return !errUp;
  }
  const { error: errIn } = await db.from("saldo_poin").insert({
    kk_id: kkId, total_poin: totalPoin, total_setor_kg: totalKg ?? 0,
  });
  return !errIn;
}

/**
 * PAUSE POIN (keputusan Ubay 16 Des 2026): poin saat ini KHUSUS Bank
 * Sampah. Posyandu, Ronda, Ruang Belajar, dan layanan lain berhenti
 * memberi poin sampai keputusan berikutnya. Saldo lama tidak dihapus
 * dan tetap bisa ditukar; refund tukar + koreksi admin tercatat tetap
 * jalan agar saldo warga tidak rusak. Untuk menghidupkan lagi, ubah
 * daftar sumber ini di satu tempat ini saja.
 */
export const SUMBER_POIN_POSITIF_DIIZINKAN = ["bank_sampah", "koreksi_admin", "refund_tukar"];
export function poinDipause(sumber: string): boolean {
  return !SUMBER_POIN_POSITIF_DIIZINKAN.includes(sumber);
}

export interface HasilUbahSaldo {
  ok: boolean;
  saldoBaru?: number;
  nama?: string;
  kkId?: string;
  sinkronKk?: boolean;
  kode?: "minus" | "tidak_ditemukan" | "balapan" | "gagal";
  error?: string;
}

/**
 * Ubah saldo satu anggota secara kondisional (update hanya bila saldo
 * masih sama dengan yang dibaca; retry terbatas saat balapan), catat
 * riwayat_poin bertanda (keluar = negatif, masuk/refund = positif),
 * lalu sinkronkan saldo KK turunan. Hasil minus ditolak kecuali
 * izinkanMinus eksplisit (koreksi admin beralasan).
 */
export async function ubahSaldoAnggota(
  db: SupabaseClient,
  opts: {
    anggotaId: string; kkId?: string; jumlah: number;
    sumber: string; keterangan: string; izinkanMinus?: boolean;
  }
): Promise<HasilUbahSaldo> {
  if (!Number.isFinite(opts.jumlah) || opts.jumlah === 0) {
    return { ok: false, kode: "gagal", error: "Jumlah poin tidak valid." };
  }
  if (opts.jumlah > 0 && poinDipause(opts.sumber)) {
    return { ok: false, kode: "gagal", error: "Poin layanan ini sedang dipause. Poin saat ini khusus Bank Sampah." };
  }
  for (let coba = 0; coba < 4; coba++) {
    const { data: anggota, error } = await db
      .from("anggota_kk").select("id, kk_id, nama, saldo_poin")
      .eq("id", opts.anggotaId).maybeSingle();
    if (error) return { ok: false, kode: "gagal", error: "Gagal membaca saldo warga." };
    if (!anggota) return { ok: false, kode: "tidak_ditemukan", error: "Anggota tidak ditemukan." };
    if (opts.kkId && anggota.kk_id !== opts.kkId) {
      return { ok: false, kode: "gagal", error: "Anggota bukan bagian KK tersebut." };
    }
    const saldoLama = Number(anggota.saldo_poin) || 0;
    const saldoBaru = saldoLama + opts.jumlah;
    if (saldoBaru < 0 && !opts.izinkanMinus) {
      return {
        ok: false, kode: "minus", nama: anggota.nama, kkId: anggota.kk_id,
        error: `Saldo ${anggota.nama} hanya ${saldoLama} poin, tidak cukup untuk pengurangan ${Math.abs(opts.jumlah)} poin.`,
      };
    }
    let q = db.from("anggota_kk").update({ saldo_poin: saldoBaru }).eq("id", opts.anggotaId);
    q = anggota.saldo_poin == null ? q.is("saldo_poin", null) : q.eq("saldo_poin", anggota.saldo_poin);
    const { data: terupdate, error: errUp } = await q.select("id").maybeSingle();
    if (errUp) return { ok: false, kode: "gagal", error: "Gagal mengubah saldo warga." };
    if (!terupdate) continue; // saldo berubah di tengah jalan: baca ulang

    const { error: errRiwayat } = await db.from("riwayat_poin").insert({
      anggota_id: opts.anggotaId,
      kk_id: anggota.kk_id,
      jumlah: opts.jumlah,
      jenis: opts.jumlah >= 0 ? "masuk" : "keluar",
      sumber: opts.sumber,
      keterangan: opts.keterangan,
    });
    if (errRiwayat) {
      // Kembalikan saldo (best-effort, kondisional) agar tidak ada
      // perubahan saldo tanpa catatan riwayat.
      await db.from("anggota_kk").update({ saldo_poin: saldoLama })
        .eq("id", opts.anggotaId).eq("saldo_poin", saldoBaru);
      return { ok: false, kode: "gagal", error: "Gagal mencatat riwayat poin." };
    }
    const sinkronKk = await sinkronSaldoKk(db, anggota.kk_id);
    return { ok: true, saldoBaru, nama: anggota.nama, kkId: anggota.kk_id, sinkronKk };
  }
  return { ok: false, kode: "balapan", error: "Saldo sedang berubah, coba lagi sebentar." };
}

/** Kepala keluarga deterministik: hubungan "kepala", lalu urut nama/id. */
export async function cariKepalaKk(db: SupabaseClient, kkId: string) {
  const { data } = await db.from("anggota_kk")
    .select("id, kk_id, nama, hubungan, saldo_poin")
    .eq("kk_id", kkId).order("nama").order("id");
  const rows = data ?? [];
  return rows.find((r: any) => r.hubungan === "kepala") ?? rows[0] ?? null;
}

/**
 * Kelompok sumber poin harian kanonis. Semua jalur pemberian poin
 * posyandu (kiosk verifikasi, kiosk timbangan, scan admin, input manual
 * admin) memakai sumber "posyandu" dan dedupe-nya memeriksa seluruh
 * nama lama di kelompok ini, supaya satu orang tidak dapat poin posyandu
 * dua kali dalam satu hari WIB lewat jalur berbeda. Baris penarikan
 * ("*_hapus", jumlah negatif) ikut dihitung: neto hari itu <= 0 berarti
 * poin hari itu sudah ditarik dan boleh diberikan lagi.
 */
export const SUMBER_POIN_POSYANDU = ["posyandu", "posyandu_kunjungan", "posyandu_timbangan", "posyandu_hapus"];
export const SUMBER_POIN_RONDA = ["ronda", "ronda_hapus"];

/**
 * Penerima poin sebenarnya: baris anggota_kk pemilik kartu; bila kartu
 * milik kepala keluarga (baris keluarga), kepala keluarga deterministik
 * KK tersebut. null bila KK belum punya anggota sama sekali.
 */
export async function penerimaPoin(
  db: SupabaseClient,
  opts: { anggotaId: string; kkId: string }
): Promise<string | null> {
  const { data: ada } = await db.from("anggota_kk").select("id, kk_id").eq("id", opts.anggotaId).maybeSingle();
  if (ada && ada.kk_id === opts.kkId) return ada.id;
  const kepala = await cariKepalaKk(db, opts.kkId);
  return kepala?.id ?? null;
}

export interface HasilPoinHarian {
  diberi: boolean;
  /** anggota_kk penerima sebenarnya (untuk disimpan di catatan asal). */
  anggotaId: string | null;
  /** true bila tidak diberi karena sudah dapat hari ini (WIB). */
  sudahHariIni: boolean;
  /** true bila tidak diberi karena poin layanan ini sedang dipause. */
  dipause?: boolean;
}

/**
 * Tambah poin sekali per orang per hari WIB untuk satu kelompok sumber.
 * Dedupe kanonis: neto riwayat_poin anggota itu pada kelompok sumber
 * yang sama di hari WIB berjalan > 0 berarti sudah dapat.
 */
export async function tambahPoinHarianDetail(
  db: SupabaseClient,
  opts: {
    anggotaId: string; kkId: string; jumlah: number; sumber: string;
    keterangan: string; sekaliPerHari?: boolean;
    /** Kelompok sumber untuk dedupe; bawaan hanya sumber itu sendiri. */
    kelompokSumber?: string[];
  }
): Promise<HasilPoinHarian> {
  if (poinDipause(opts.sumber)) {
    return { diberi: false, anggotaId: null, sudahHariIni: false, dipause: true };
  }
  const anggotaId = await penerimaPoin(db, opts);
  if (!anggotaId) return { diberi: false, anggotaId: null, sudahHariIni: false };
  if (opts.sekaliPerHari !== false) {
    const { mulai, selesai } = rentangHariWib(hariWib());
    const { data: cek, error } = await db
      .from("riwayat_poin")
      .select("jumlah")
      .eq("anggota_id", anggotaId)
      .in("sumber", opts.kelompokSumber ?? [opts.sumber])
      .gte("created_at", mulai)
      .lte("created_at", selesai);
    if (error) return { diberi: false, anggotaId, sudahHariIni: false };
    const neto = (cek ?? []).reduce((a: number, r: any) => a + (Number(r.jumlah) || 0), 0);
    if (neto > 0) return { diberi: false, anggotaId, sudahHariIni: true };
  }
  const hasil = await ubahSaldoAnggota(db, {
    anggotaId, kkId: opts.kkId, jumlah: opts.jumlah,
    sumber: opts.sumber, keterangan: opts.keterangan,
  });
  return { diberi: hasil.ok, anggotaId, sudahHariIni: false };
}

/**
 * Tambah poin sekali per hari per sumber (pola lama kiosk).
 * Mengembalikan true bila poin benar-benar ditambahkan.
 */
export async function tambahPoinHarian(
  db: SupabaseClient,
  opts: { anggotaId: string; kkId: string; jumlah: number; sumber: string; keterangan: string; sekaliPerHari?: boolean; kelompokSumber?: string[] }
): Promise<boolean> {
  return (await tambahPoinHarianDetail(db, opts)).diberi;
}

/**
 * Identitas pemilih kanonis: kartu anggota = dirinya; kartu KK (keluarga)
 * = baris anggota kepala keluarga yang sama, supaya kepala keluarga tidak
 * bisa memilih dua kali (sekali pakai kartu KK, sekali pakai kartu
 * anggotanya). Bila KK belum punya baris anggota, id keluarga dipakai.
 * Tanggal lahir mengikuti baris anggota bila kartu KK tidak punya.
 */
export async function pemilihKanonis(
  db: SupabaseClient,
  warga: WargaInternal
): Promise<{ id: string; tgl_lahir: string | null }> {
  if (warga.sumber === "anggota") return { id: warga.id, tgl_lahir: warga.tgl_lahir };
  const kepala = await cariKepalaKk(db, warga.kk_id);
  if (!kepala) return { id: warga.id, tgl_lahir: warga.tgl_lahir };
  const { data } = await db.from("anggota_kk").select("tgl_lahir").eq("id", kepala.id).maybeSingle();
  return { id: kepala.id, tgl_lahir: warga.tgl_lahir ?? data?.tgl_lahir ?? null };
}

/**
 * Penerima poin asal untuk catatan lama yang belum menyimpan anggota_id:
 * baris riwayat_poin positif pada kelompok sumber itu, KK itu, dan hari
 * WIB catatan asalnya. Bila keteranganMengandung diisi (mis. nama anak),
 * hanya baris yang keterangannya memuat teks itu yang dianggap asal —
 * kunjungan kiosk hari yang sama tidak ikut tertarik saat timbangan
 * dihapus. Mengembalikan baris terdekat waktunya / terakhir.
 */
export async function cariPenerimaPoinAsal(
  db: SupabaseClient,
  opts: { kkId: string; kelompokSumber: string[]; tanggalWib: string; keteranganMengandung?: string }
): Promise<{ anggotaId: string; jumlah: number } | null> {
  const { mulai, selesai } = rentangHariWib(opts.tanggalWib);
  const { data, error } = await db
    .from("riwayat_poin")
    .select("anggota_id, jumlah, keterangan, created_at")
    .eq("kk_id", opts.kkId)
    .in("sumber", opts.kelompokSumber)
    .gt("jumlah", 0)
    .gte("created_at", mulai)
    .lte("created_at", selesai)
    .order("created_at", { ascending: false });
  if (error || !data) return null;
  const cocok = opts.keteranganMengandung
    ? data.filter((r: any) => String(r.keterangan ?? "").includes(opts.keteranganMengandung!))
    : data;
  const baris = cocok[0] as any;
  if (!baris?.anggota_id) return null;
  return { anggotaId: baris.anggota_id, jumlah: Number(baris.jumlah) || 0 };
}
