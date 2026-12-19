// lib/wa-server.ts — HANYA server. Kirim WhatsApp lewat Fonnte dan
// notifikasi status pesanan marketplace ke pembeli. Best effort:
// kegagalan kirim tidak boleh menggagalkan transaksi/status pesanan.

if (typeof window !== "undefined") throw new Error("wa-server hanya server.");
import { SITUS } from "./domain";

/** true bila jalur Fonnte terpasang (FONNTE_API_KEY ada). */
export function waSiap(): boolean {
  return Boolean(process.env.FONNTE_API_KEY);
}

/**
 * Kirim satu pesan WA via Fonnte. Nomor tujuan bentuk internasional
 * 62… (digit saja). Mengembalikan true bila Fonnte menerima; tidak
 * pernah melempar galat.
 */
export async function kirimWa(noWaInternasional: string, pesan: string): Promise<boolean> {
  const kunci = process.env.FONNTE_API_KEY;
  const target = noWaInternasional.replace(/\D/g, "");
  if (!kunci || target.length < 10) return false;
  try {
    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: kunci },
      body: new URLSearchParams({ target, message: pesan }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = await res.json().catch(() => null);
    if (!data?.status) {
      // Tercatat di log server supaya kegagalan kirim kelihatan,
      // bukan diam-diam dianggap terkirim. Nomor disamarkan.
      console.error(
        `Kirim WA gagal ke …${target.slice(-4)}:`,
        data?.reason || data?.message || `HTTP ${res.status}`
      );
    }
    return Boolean(data?.status);
  } catch (e) {
    console.error("Kirim WA gagal:", e instanceof Error ? e.message : e);
    return false;
  }
}

const LABEL_STATUS: Record<string, string> = {
  pending: "menunggu pembayaran",
  dibayar: "sudah dibayar, pembayaran diterima",
  diproses: "sedang diproses penjual",
  selesai: "selesai, terima kasih sudah belanja di Marketplace Ciburial",
  dibatalkan: "dibatalkan",
};

/** Label WA status "dikirim" menyesuaikan metode kirim pesanan. */
function labelDikirim(metodeKirim?: string | null): string {
  return metodeKirim === "ambil_sendiri"
    ? "siap diambil di Pos Kampung Ciburial, silakan datang mengambilnya"
    : "sedang dikirim penjual";
}

/**
 * Kabari pembeli tiap status pesanannya berubah. Dipanggil webhook
 * Midtrans (dibayar/dibatalkan) dan perubahan status/resi penjual.
 * Isi pesan ringkas + tautan riwayat pembelian (masuk pakai nomor
 * WA ini + OTP), tanpa data pribadi lain.
 */
export async function notifStatusPesanan(pesanan: {
  order_id: string;
  no_wa: string;
  status: string;
  no_resi?: string | null;
  ekspedisi?: string | null;
  metode_kirim?: string | null;
  /** Batal karena lewat batas bayar 60 menit, bukan dibatalkan orang. */
  kedaluwarsa?: boolean;
}): Promise<boolean> {
  const label =
    pesanan.status === "dibatalkan" && pesanan.kedaluwarsa
      ? "dibatalkan otomatis karena lewat batas pembayaran 60 menit. Buat pesanan baru bila masih ingin membeli"
      : pesanan.status === "dikirim"
        ? labelDikirim(pesanan.metode_kirim)
        : pesanan.status === "diproses" && pesanan.no_resi
          ? "sudah dikirim penjual"
        : LABEL_STATUS[pesanan.status] ?? pesanan.status;
  const baris = [
    "*Karang Taruna Ciburial*",
    "",
    `Pesanan *${pesanan.order_id}* ${label}.`,
  ];
  if (pesanan.no_resi) {
    baris.push(
      `No. resi${pesanan.ekspedisi ? ` ${pesanan.ekspedisi}` : ""}: *${pesanan.no_resi}*`
    );
  }
  baris.push(
    "",
    `Lihat riwayat pembelianmu di ${SITUS}/riwayat-pembelian (masuk pakai nomor WhatsApp ini, kode OTP dikirim ke sini).`
  );
  return kirimWa(pesanan.no_wa, baris.join("\n"));
}
