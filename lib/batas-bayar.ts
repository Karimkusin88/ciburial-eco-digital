// Batas waktu pembayaran pesanan marketplace: lewat batas ini pesanan
// pending batal otomatis dan stoknya dilepas (lib/midtrans-sync-server).
export const BATAS_BAYAR_MENIT = 60;

/** Sisa waktu bayar (ms) dari created_at pesanan; negatif = lewat batas. */
export function sisaBayarMs(createdAt: string): number {
  const mulai = new Date(createdAt).getTime();
  if (!Number.isFinite(mulai)) return 0;
  return mulai + BATAS_BAYAR_MENIT * 60_000 - Date.now();
}

/** "59:12" / "1:02:03" untuk hitung mundur batas bayar. */
export function formatSisaBayar(ms: number): string {
  const detik = Math.max(0, Math.floor(ms / 1000));
  const j = Math.floor(detik / 3600);
  const m = Math.floor((detik % 3600) / 60);
  const d = detik % 60;
  const mm = String(m).padStart(2, "0");
  const dd = String(d).padStart(2, "0");
  return j > 0 ? `${j}:${mm}:${dd}` : `${mm}:${dd}`;
}
