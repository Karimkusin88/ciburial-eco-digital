// lib/ecoReward.ts — helper poin panel admin. Browser TIDAK lagi
// menyentuh tabel warga: tambah poin lewat POST /api/admin/poin
// (sesi admin diverifikasi server), pencarian lewat /api/admin/data.

export const POIN_CONFIG = {
  posyandu: 15,
  ronda: 30,
  bank_sampah: 20,
  kerja_bakti: 50,
  masjid: 5,
  learning_hub: 25,
  lapor_fasilitas: 20,
};

export async function tambahPoin(opts: {
  anggotaId: string;
  kkId: string;
  jumlah: number;
  sumber: string;
  keterangan: string;
  beratKg?: number;
}) {
  try {
    const res = await fetch("/api/admin/poin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(opts),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) return { ok: false, msg: data?.error || "Gagal tambah poin" };
    return { ok: true, msg: data.msg, saldoBaru: data.saldoBaru, nama: data.nama };
  } catch {
    return { ok: false, msg: "Gagal tambah poin" };
  }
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
