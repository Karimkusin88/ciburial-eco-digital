// /tracking sudah pensiun: satu halaman lacak pesanan resmi adalah
// /cek-pesanan (nomor pesanan + nomor WhatsApp pembeli harus cocok).
// Tautan lama diarahkan ke sana; nomor pesanan di query diteruskan.
import { redirect } from "next/navigation";

export default async function TrackingPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id } = await searchParams;
  const tujuan = order_id
    ? `/cek-pesanan?order_id=${encodeURIComponent(order_id.slice(0, 40))}`
    : "/cek-pesanan";
  redirect(tujuan);
}
