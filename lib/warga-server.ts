// lib/warga-server.ts — pencarian warga dari UID NFC, HANYA di server.
// Hasil fungsi ini berisi data internal (id, kk_id, tgl lahir) untuk
// dipakai API route; jangan teruskan mentah-mentah ke browser.
import type { SupabaseClient } from "@supabase/supabase-js";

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

export function hitungUmur(tglLahir: string | null): number {
  if (!tglLahir) return 0;
  const lahir = new Date(tglLahir);
  if (Number.isNaN(lahir.getTime())) return 0;
  const kini = new Date();
  let umur = kini.getFullYear() - lahir.getFullYear();
  const m = kini.getMonth() - lahir.getMonth();
  if (m < 0 || (m === 0 && kini.getDate() < lahir.getDate())) umur--;
  return umur;
}

/**
 * Cari pemilik kartu: pertama anggota_kk, lalu kepala keluarga.
 * Mengembalikan null bila kartu tidak terdaftar.
 */
export async function cariWargaByNfc(
  db: SupabaseClient,
  nfcId: string
): Promise<WargaInternal | null> {
  const { data: anggota } = await db
    .from("anggota_kk")
    .select("id, kk_id, nama, tgl_lahir, hubungan, saldo_poin, keluarga(rt)")
    .eq("nfc_id", nfcId)
    .limit(1)
    .maybeSingle();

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

  const { data: kk } = await db
    .from("keluarga")
    .select("id, kepala_keluarga, rt, tgl_lahir_kepala")
    .eq("nfc_id", nfcId)
    .limit(1)
    .maybeSingle();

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
 * Tambah poin sekali per hari per sumber (pola lama kiosk).
 * Mengembalikan true bila poin benar-benar ditambahkan.
 */
export async function tambahPoinHarian(
  db: SupabaseClient,
  opts: { anggotaId: string; kkId: string; jumlah: number; sumber: string; keterangan: string; sekaliPerHari?: boolean }
): Promise<boolean> {
  if (opts.sekaliPerHari !== false) {
    const hariIni = new Date().toISOString().split("T")[0];
    const { data: cek } = await db
      .from("riwayat_poin")
      .select("id")
      .eq("anggota_id", opts.anggotaId)
      .eq("sumber", opts.sumber)
      .gte("created_at", `${hariIni}T00:00:00`)
      .lte("created_at", `${hariIni}T23:59:59`)
      .limit(1);
    if (cek && cek.length > 0) return false;
  }

  const { error } = await db.from("riwayat_poin").insert({
    anggota_id: opts.anggotaId,
    kk_id: opts.kkId,
    jumlah: opts.jumlah,
    jenis: "masuk",
    sumber: opts.sumber,
    keterangan: opts.keterangan,
  });
  if (error) return false;

  const { data: anggota } = await db
    .from("anggota_kk")
    .select("saldo_poin")
    .eq("id", opts.anggotaId)
    .maybeSingle();
  if (anggota) {
    await db
      .from("anggota_kk")
      .update({ saldo_poin: (anggota.saldo_poin ?? 0) + opts.jumlah })
      .eq("id", opts.anggotaId);
  }

  // Saldo poin global keluarga (pola lama lib/ecoReward.ts)
  const { data: saldoKk } = await db
    .from("saldo_poin")
    .select("total_poin")
    .eq("kk_id", opts.kkId)
    .maybeSingle();
  if (saldoKk) {
    await db
      .from("saldo_poin")
      .update({ total_poin: (saldoKk.total_poin ?? 0) + opts.jumlah, last_update: new Date().toISOString() })
      .eq("kk_id", opts.kkId);
  } else {
    await db.from("saldo_poin").insert({ kk_id: opts.kkId, total_poin: opts.jumlah, total_setor_kg: 0 });
  }
  return true;
}
