// Pembalikan komisi marketplace di buku kas Transparansi (server saja).
// Komisi 5% dicatat masuk saat pesanan lunas (webhook Midtrans). Bila
// pesanan terbayar itu kemudian dibatalkan penjual atau uangnya kembali
// penuh ke pembeli (refund/chargeback), komisi yang sama harus dicatat
// keluar lagi — kalau tidak, kas kampung kelihatan punya pendapatan dari
// penjualan yang tidak pernah terjadi. Idempoten per order_id: pembalikan
// kedua untuk pesanan yang sama tidak dicatat lagi, dan pesanan lama yang
// komisinya tidak pernah tercatat tidak dibalik apa-apa.
import { hitungKomisi, KOMISI_MARKETPLACE_PERSEN } from "./komisi";

/** Catat komisi 5% masuk kas sekali per pesanan lunas (dedupe order_id). */
export async function catatKomisiMarketplace(
  db: any,
  orderId: string,
  totalHargaBarang: number,
  tokoId?: string | null
): Promise<boolean> {
  const komisi = hitungKomisi(totalHargaBarang);
  if (!orderId || komisi <= 0) return false;
  const { data: sudahAda, error: cekError } = await db
    .from("transaksi")
    .select("id")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "masuk")
    .like("keterangan", polaOrder(orderId))
    .limit(1)
    .maybeSingle();
  if (cekError) throw cekError;
  if (sudahAda) return false;
  let namaToko = "";
  if (tokoId) {
    const { data: tokoRow } = await db
      .from("toko").select("nama_toko").eq("id", tokoId).maybeSingle();
    namaToko = String(tokoRow?.nama_toko ?? "").replace(/[()<>]/g, " ").trim().slice(0, 80);
  }
  const { error } = await db.from("transaksi").insert({
    tanggal: new Date().toISOString().split("T")[0],
    keterangan:
      `Komisi marketplace ${KOMISI_MARKETPLACE_PERSEN}%` +
      (namaToko ? ` dari ${namaToko}` : "") +
      ` (ID: ${orderId})`,
    kategori: "Komisi Marketplace",
    tipe: "masuk",
    jumlah: komisi,
  });
  if (error) throw error;
  return true;
}

function polaOrder(orderId: string): string {
  return `%${orderId.replace(/[%_\\]/g, "\\$&")}%`;
}

export async function balikKomisiMarketplace(
  db: any,
  orderId: string,
  totalHargaBarang: number,
  tokoId?: string | null
): Promise<boolean> {
  const komisi = hitungKomisi(totalHargaBarang);
  if (!orderId || komisi <= 0) return false;

  const { data: sudahDibalik, error: cekBalikError } = await db
    .from("transaksi")
    .select("id")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "keluar")
    .like("keterangan", polaOrder(orderId))
    .limit(1)
    .maybeSingle();
  if (cekBalikError) throw cekBalikError;
  if (sudahDibalik) return false;

  const { data: komisiMasuk, error: cekMasukError } = await db
    .from("transaksi")
    .select("id")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "masuk")
    .like("keterangan", polaOrder(orderId))
    .limit(1)
    .maybeSingle();
  if (cekMasukError) throw cekMasukError;
  if (!komisiMasuk) return false;

  let namaToko = "";
  if (tokoId) {
    const { data: tokoRow } = await db
      .from("toko")
      .select("nama_toko")
      .eq("id", tokoId)
      .maybeSingle();
    namaToko = String(tokoRow?.nama_toko ?? "").replace(/[()<>]/g, " ").trim().slice(0, 80);
  }

  const { error } = await db.from("transaksi").insert({
    tanggal: new Date().toISOString().split("T")[0],
    keterangan:
      `Pembalikan komisi marketplace ${KOMISI_MARKETPLACE_PERSEN}%` +
      (namaToko ? ` dari ${namaToko}` : "") +
      ` — pesanan dibatalkan (ID: ${orderId})`,
    kategori: "Komisi Marketplace",
    tipe: "keluar",
    jumlah: komisi,
  });
  if (error) throw error;
  return true;
}
