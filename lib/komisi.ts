// Komisi Marketplace Ciburial untuk kas kampung.
// E-commerce Indonesia memungut total biaya penjual sekitar 8–15%
// (komisi platform + program + pembayaran, Tokopedia/Shopee 2025-2026).
// Marketplace kampung mengambil jauh lebih ringan: 5% dari harga barang
// saja, ongkir tidak dipotong. Komisi ini satu-satunya uang marketplace
// yang masuk buku kas Transparansi; uang penjualan milik penjual.
export const KOMISI_MARKETPLACE_PERSEN = 5;

export function hitungKomisi(totalHargaBarang: number): number {
  const dasar = Math.max(0, Number(totalHargaBarang) || 0);
  return Math.round((dasar * KOMISI_MARKETPLACE_PERSEN) / 100);
}

export function penghasilanBersih(totalHargaBarang: number): number {
  return Math.max(0, (Number(totalHargaBarang) || 0) - hitungKomisi(totalHargaBarang));
}
