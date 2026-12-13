// lib/zakat-server.ts — status zakat satu keluarga, HANYA di server.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cariWargaByNfc } from "@/lib/warga-server";

if (typeof window !== "undefined") {
  throw new Error("zakat-server hanya boleh dipakai di server.");
}

export const TAHUN_INI = 2026;
export const JATAH_ZAKAT_PER_JIWA = 2.0;
export const JATAH_SANTUNAN_PER_YATIM = 50000;

export interface StatusZakatKeluarga {
  kk_id: string;
  kepala: string;
  rt: string;
  jiwa: number;
  yatimCount: number;
  isMustahiq: boolean;
  statusBayar: { jenis: string; nominal_kg: number | null; nominal_uang: number | null } | null;
  sudahAmbilBeras: boolean;
  sudahAmbilUang: boolean;
  totalJatahBeras: number;
  totalSantunanUang: number;
}

export async function statusZakatByNfc(
  db: SupabaseClient,
  nfcId: string
): Promise<StatusZakatKeluarga | null> {
  const warga = await cariWargaByNfc(db, nfcId);
  if (!warga) return null;

  const [{ data: kk }, { data: anggota }, { data: setor }, { data: ambil }] = await Promise.all([
    db.from("keluarga").select("id, kepala_keluarga, rt, golongan_zakat").eq("id", warga.kk_id).maybeSingle(),
    db.from("anggota_kk").select("id, is_yatim").eq("kk_id", warga.kk_id),
    db.from("zakat_fitrah").select("jenis, nominal_kg, nominal_uang").eq("kk_id", warga.kk_id).eq("tahun", TAHUN_INI).limit(1).maybeSingle(),
    db.from("pengambilan_zakat").select("tipe").eq("kk_id", warga.kk_id).eq("tahun", TAHUN_INI),
  ]);
  if (!kk) return null;

  const jiwa = (anggota ?? []).length || 1;
  const yatimCount = (anggota ?? []).filter((a) => a.is_yatim).length;
  return {
    kk_id: kk.id,
    kepala: kk.kepala_keluarga,
    rt: kk.rt ?? "",
    jiwa,
    yatimCount,
    isMustahiq: kk.golongan_zakat === "mustahiq",
    statusBayar: setor ?? null,
    sudahAmbilBeras: (ambil ?? []).some((p) => p.tipe === "zakat_beras"),
    sudahAmbilUang: (ambil ?? []).some((p) => p.tipe === "santunan_uang"),
    totalJatahBeras: jiwa * JATAH_ZAKAT_PER_JIWA,
    totalSantunanUang: yatimCount * JATAH_SANTUNAN_PER_YATIM,
  };
}
