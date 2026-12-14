// lib/zakat-server.ts — status zakat satu keluarga, HANYA di server.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cariWargaByNfc, hariWib } from "@/lib/warga-server";

if (typeof window !== "undefined") {
  throw new Error("zakat-server hanya boleh dipakai di server.");
}

/** Tahun berjalan menurut Asia/Jakarta (bukan UTC server). */
export function tahunIniWib(): number {
  return Number(hariWib().slice(0, 4));
}

export const JATAH_ZAKAT_PER_JIWA = 2.0; // kg beras diterima mustahiq per jiwa
export const JATAH_SANTUNAN_PER_YATIM = 50000; // Rp per anak yatim
export const KEWAJIBAN_KG_PER_JIWA = 2.5; // kg beras wajib zakat per jiwa
export const KEWAJIBAN_UANG_PER_JIWA = 40000; // Rp wajib zakat per jiwa bila bayar uang

export interface StatusZakatKeluarga {
  kk_id: string;
  kepala: string;
  rt: string;
  jiwa: number;
  yatimCount: number;
  isMustahiq: boolean;
  tahun: number;
  /** Setoran pertama tahun ini (kompatibilitas tampilan lama). */
  statusBayar: { jenis: string; nominal_kg: number | null; nominal_uang: number | null } | null;
  /** Kewajiban vs yang benar-benar terbayar (semua setoran tahun ini). */
  kewajibanKg: number;
  kewajibanUang: number;
  terbayarKg: number;
  terbayarUang: number;
  /** LUNAS hanya bila jumlah terbayar mencapai kewajiban. */
  lunas: boolean;
  sudahAmbilBeras: boolean;
  sudahAmbilUang: boolean;
  totalJatahBeras: number;
  totalSantunanUang: number;
  jatahPerJiwa: number;
  santunanPerYatim: number;
}

export async function statusZakatByNfc(
  db: SupabaseClient,
  nfcId: string
): Promise<StatusZakatKeluarga | null> {
  const warga = await cariWargaByNfc(db, nfcId);
  if (!warga) return null;
  const tahun = tahunIniWib();

  const [{ data: kk }, { data: anggota }, { data: setorRows }, { data: ambil }] = await Promise.all([
    db.from("keluarga").select("id, kepala_keluarga, rt, golongan_zakat").eq("id", warga.kk_id).maybeSingle(),
    db.from("anggota_kk").select("id, is_yatim").eq("kk_id", warga.kk_id),
    db.from("zakat_fitrah").select("jenis, nominal_kg, nominal_uang").eq("kk_id", warga.kk_id).eq("tahun", tahun),
    db.from("pengambilan_zakat").select("tipe").eq("kk_id", warga.kk_id).eq("tahun", tahun),
  ]);
  if (!kk) return null;

  const jiwa = (anggota ?? []).length || 1;
  const yatimCount = (anggota ?? []).filter((a) => a.is_yatim).length;
  const rows = setorRows ?? [];
  // nominal_uang pada setoran beras adalah nilai setara yang dicatat
  // admin, bukan uang yang diterima — hanya jenis "uang" yang dihitung
  // sebagai pembayaran uang, dan sebaliknya untuk beras.
  const terbayarKg = rows
    .filter((z) => z.jenis === "beras")
    .reduce((s, z) => s + (Number(z.nominal_kg) || 0), 0);
  const terbayarUang = rows
    .filter((z) => z.jenis === "uang")
    .reduce((s, z) => s + (Number(z.nominal_uang) || 0), 0);
  const kewajibanKg = jiwa * KEWAJIBAN_KG_PER_JIWA;
  const kewajibanUang = jiwa * KEWAJIBAN_UANG_PER_JIWA;
  // Campuran beras + uang dijumlahkan sebagai porsi kewajiban.
  const porsi = (kewajibanKg > 0 ? terbayarKg / kewajibanKg : 0) +
    (kewajibanUang > 0 ? terbayarUang / kewajibanUang : 0);

  return {
    kk_id: kk.id,
    kepala: kk.kepala_keluarga,
    rt: kk.rt ?? "",
    jiwa,
    yatimCount,
    isMustahiq: kk.golongan_zakat === "mustahiq",
    tahun,
    statusBayar: rows[0] ?? null,
    kewajibanKg,
    kewajibanUang,
    terbayarKg,
    terbayarUang,
    lunas: porsi >= 1,
    sudahAmbilBeras: (ambil ?? []).some((p) => p.tipe === "zakat_beras"),
    sudahAmbilUang: (ambil ?? []).some((p) => p.tipe === "santunan_uang"),
    totalJatahBeras: jiwa * JATAH_ZAKAT_PER_JIWA,
    totalSantunanUang: yatimCount * JATAH_SANTUNAN_PER_YATIM,
    jatahPerJiwa: JATAH_ZAKAT_PER_JIWA,
    santunanPerYatim: JATAH_SANTUNAN_PER_YATIM,
  };
}
