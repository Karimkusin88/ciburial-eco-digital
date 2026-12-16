// lib/status-pesanan.ts — satu kosakata status pesanan marketplace,
// aman dipakai klien maupun server. Nilai "dikirim" berarti barang
// sudah lepas dari penjual: labelnya "Sedang dikirim" untuk pengiriman
// (ekspedisi/kurir kampung) dan "Siap diambil" untuk ambil di pos.
// Data lama berstatus "dikirim" terbaca apa adanya dengan label ini.

export const STATUS_PESANAN = [
  "pending",
  "dibayar",
  "diproses",
  "dikirim",
  "selesai",
  "dibatalkan",
] as const;
export type StatusPesanan = (typeof STATUS_PESANAN)[number];

/** Status yang berarti pesanan sudah terbayar (untuk ulasan & komisi). */
export const STATUS_TERBAYAR: readonly string[] = [
  "dibayar",
  "diproses",
  "dikirim",
  "selesai",
];

/** Label status menyesuaikan metode kirim pesanan. */
export function labelStatusPesanan(
  status: string | null | undefined,
  metodeKirim?: string | null
): string {
  switch (status) {
    case "pending":
      return "Menunggu bayar";
    case "dibayar":
      return "Dibayar";
    case "diproses":
      return "Diproses";
    case "dikirim":
      return metodeKirim === "ambil_sendiri" ? "Siap diambil" : "Sedang dikirim";
    case "selesai":
      return "Selesai";
    case "dibatalkan":
      return "Dibatalkan";
    default:
      return status?.trim() || "—";
  }
}
