// Nilai tukar poin Bank Sampah, keputusan Ubay 19 Des 2026.
// 1 poin setara Rp500 untuk penukaran mengikuti katalog hadiah.
// Ini nilai tukar poin, bukan tarif poin/kg (itu diatur admin di
// tabel jenis_sampah) dan tidak mengubah saldo siapa pun.
export const RUPIAH_PER_POIN = 500;

export const fmtRupiah = (n: number) =>
  "Rp" + Math.round(n).toLocaleString("id-ID");

export const poinKeRupiah = (poin: number) => poin * RUPIAH_PER_POIN;
