// lib/katalog-poin.ts — katalog ATM Poin bawaan, dipakai bersama oleh
// halaman tukar-poin (tampilan) dan API server (validasi harga poin,
// agar browser tidak bisa menentukan sendiri poin yang dipotong).
export interface HadiahPoin { id?: string; nama: string; kategori: string; poin_dibutuhkan: number; stok: number; }

export const ATM_ITEMS: HadiahPoin[] = [
  { nama: "Tarik Tunai Rp 10.000", kategori: "uang", poin_dibutuhkan: 100, stok: 999 },
  { nama: "Tarik Tunai Rp 20.000", kategori: "uang", poin_dibutuhkan: 200, stok: 999 },
  { nama: "Tarik Tunai Rp 50.000", kategori: "uang", poin_dibutuhkan: 500, stok: 999 },
  { nama: "Tarik Tunai Rp 100.000", kategori: "uang", poin_dibutuhkan: 1000, stok: 999 },
  { nama: "Pulsa Rp 5.000", kategori: "pulsa", poin_dibutuhkan: 50, stok: 999 },
  { nama: "Pulsa Rp 10.000", kategori: "pulsa", poin_dibutuhkan: 100, stok: 999 },
  { nama: "Pulsa Rp 25.000", kategori: "pulsa", poin_dibutuhkan: 250, stok: 999 },
  { nama: "Pulsa Rp 50.000", kategori: "pulsa", poin_dibutuhkan: 500, stok: 999 },
  { nama: "Topup E-Wallet Rp 10.000", kategori: "ewallet", poin_dibutuhkan: 100, stok: 999 },
  { nama: "Topup E-Wallet Rp 20.000", kategori: "ewallet", poin_dibutuhkan: 200, stok: 999 },
  { nama: "Topup E-Wallet Rp 50.000", kategori: "ewallet", poin_dibutuhkan: 500, stok: 999 },
  { nama: "Beras Premium 1 Kg", kategori: "sembako", poin_dibutuhkan: 150, stok: 999 },
  { nama: "Minyak Goreng 1 Liter", kategori: "sembako", poin_dibutuhkan: 180, stok: 999 },
  { nama: "Gula Pasir 1 Kg", kategori: "sembako", poin_dibutuhkan: 160, stok: 999 },
  { nama: "Telur Ayam 1 Kg", kategori: "sembako", poin_dibutuhkan: 280, stok: 999 },
  { nama: "Paket Hemat (Beras 2Kg, Minyak 1L, Sabun)", kategori: "paket", poin_dibutuhkan: 550, stok: 999 },
  { nama: "Paket Keluarga (Beras 5Kg, Minyak 2L, Sabun, Gula)", kategori: "paket", poin_dibutuhkan: 1300, stok: 999 },
];
