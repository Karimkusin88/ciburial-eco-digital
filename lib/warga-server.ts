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
 * Tambah poin sekali per hari per sumber (pola lama kiosk).
 * Mengembalikan true bila poin benar-benar ditambahkan.
 * Bila anggotaId bukan baris anggota_kk (kartu kepala keluarga lama),
 * poin masuk ke kepala keluarga deterministik KK tersebut.
 */
export async function tambahPoinHarian(
  db: SupabaseClient,
  opts: { anggotaId: string; kkId: string; jumlah: number; sumber: string; keterangan: string; sekaliPerHari?: boolean }
): Promise<boolean> {
  let anggotaId = opts.anggotaId;
  const { data: ada } = await db.from("anggota_kk").select("id").eq("id", anggotaId).maybeSingle();
  if (!ada) {
    const kepala = await cariKepalaKk(db, opts.kkId);
    if (!kepala) return false;
    anggotaId = kepala.id;
  }
  if (opts.sekaliPerHari !== false) {
    const hariIni = new Date().toISOString().split("T")[0];
    const { data: cek } = await db
      .from("riwayat_poin")
      .select("id")
      .eq("anggota_id", anggotaId)
      .eq("sumber", opts.sumber)
      .gte("created_at", `${hariIni}T00:00:00`)
      .lte("created_at", `${hariIni}T23:59:59`)
      .limit(1);
    if (cek && cek.length > 0) return false;
  }
  const hasil = await ubahSaldoAnggota(db, {
    anggotaId, kkId: opts.kkId, jumlah: opts.jumlah,
    sumber: opts.sumber, keterangan: opts.keterangan,
  });
  return hasil.ok;
}
