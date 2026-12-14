// lib/ecoReward.ts — sumber nilai poin tetap + helper poin panel admin.
// Browser TIDAK lagi menyentuh tabel warga: tambah poin lewat
// POST /api/admin/poin (sesi admin diverifikasi server), pencarian
// lewat /api/admin/data.
//
// Hanya sumber yang benar-benar punya jalur pemberian poin yang
// dicantumkan di sini. Bank sampah TIDAK bertarif tetap: poinnya
// dihitung dari tarif poin/kg di tabel jenis_sampah (diatur admin),
// jadi tidak ada angka tetapnya di file ini. Kerja bakti, masjid,
// dan lapor fasilitas belum punya jalur poin — jangan dijanjikan ke
// warga sebelum jalurnya ada.
export const POIN_CONFIG = {
  posyandu: 15,
  ronda: 30,
  learning_hub: 25,
} as const;

// ── Learning Hub ─────────────────────────────────────────────────────
// Aktivitas resmi yang boleh memberi poin (satu-satunya daftar yang
// diterima server di POST /api/learning-hub/sesi). Menu AI Asisten
// tidak termasuk: membuka AI tidak memberi poin.
export const AKTIVITAS_LEARNING = {
  ebook: "E-Book Digital",
  perpus: "Perpustakaan Desa",
  lab: "Lab Komputer",
  video: "Video Pembelajaran",
  dokumen: "Dokumen & PDF",
  galeri: "Galeri Kegiatan",
} as const;
export type AktivitasLearning = keyof typeof AKTIVITAS_LEARNING;

/** Poin per sesi belajar yang diselesaikan (sekali per aktivitas per hari WIB). */
export const POIN_LEARNING_PER_SESI = POIN_CONFIG.learning_hub;
/** Plafon poin Learning Hub per warga per hari WIB, ditegakkan di server. */
export const PLAFON_POIN_LEARNING_HARIAN = 50;

export interface HasilAksiPoin {
  ok: boolean; msg: string; saldoBaru?: number; nama?: string;
  kode?: string; peringatan?: string;
}

/** Semua operasi poin admin lewat satu API server (sesi admin dicek server). */
export async function aksiPoin(payload: Record<string, unknown>): Promise<HasilAksiPoin> {
  try {
    const res = await fetch("/api/admin/poin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      return { ok: false, msg: data?.error || data?.msg || "Operasi poin gagal.", kode: data?.kode };
    }
    return { ok: true, msg: data.msg, saldoBaru: data.saldoBaru, nama: data.nama, peringatan: data.peringatan };
  } catch {
    return { ok: false, msg: "Gagal menghubungi server poin." };
  }
}

export async function tambahPoin(opts: {
  anggotaId: string;
  kkId: string;
  jumlah: number;
  sumber: string;
  keterangan: string;
  beratKg?: number;
  alasan?: string;
  izinkanMinus?: boolean;
}) {
  return aksiPoin({ ...opts });
}

async function adminSelect(table: string, filters: { col: string; op: string; val: unknown }[]) {
  try {
    const res = await fetch("/api/admin/data", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        table, op: "select", select: "id, kk_id, nama, hubungan, saldo_poin",
        filters: filters.map((f) => ({ column: f.col, op: f.op, value: f.val })), limit: 1,
      }),
    });
    const data = await res.json().catch(() => null);
    return Array.isArray(data?.data) ? data.data[0] ?? null : null;
  } catch {
    return null;
  }
}

/** @deprecated pencarian kartu kini lewat API verifikasi per layanan. */
export async function cariAnggotaNFC(_nfcId: string) {
  return null;
}

export async function cariIbuDariKK(kkId: string) {
  return adminSelect("anggota_kk", [
    { col: "kk_id", op: "eq", val: kkId },
    { col: "hubungan", op: "eq", val: "istri" },
  ]);
}
