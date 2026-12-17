// Definisi badge pemberitahuan admin (angka merah seperti Facebook).
// Semua angka dihitung server dari data nyata; lihat /api/admin/badge.
//
// - Buku Kas: transaksi MASUK baru sejak terakhir operator membuka
//   Buku Kas (penanda per operator di cookie server). Membuka halaman
//   menandai sudah dilihat karena transaksi tidak punya status baca.
// - Zakat & Infaq: setoran fitrah/mal + infaq masuk baru sejak terakhir
//   operator membuka Zakat (penanda yang sama).
// - Pesanan: status dibayar/diproses (sudah dibayar, belum dikirim/
//   selesai). Pending belum dihitung: pembeli belum membayar.
// - Produk: stok terbatas tersisa 0–5. Stok kosong (null) = tak terbatas.
// - Toko: toko berstatus nonaktif.
// - Warga: KK yang belum punya nomor WA.
// - Posyandu: imunisasi jatuh tempo/lewat yang masih "belum" +
//   rujukan yang belum selesai.
// - Ronda: laporan berstatus baru + petugas alpa 30 hari terakhir.
// - Bank Sampah: penukaran poin menunggu + hadiah aktif stok habis.
// - Pemungutan Suara: agenda aktif yang jadwal selesainya sudah lewat
//   (perlu ditutup/dibuatkan berita acara).
// - Pengaduan: laporan baru masuk atau menunggu moderasi (tidak dobel).
// - Kalender/Kegiatan & Galeri: agenda 7 hari ke depan.
// Menu tanpa status/tugas yang bisa dihitung (Tokoh & Berita,
// Iklan & Sponsor, Pengurus, Darurat) tidak diberi badge karangan.

export type BadgeAdmin = Record<string, number>;

export function formatBadge(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "";
  return n > 99 ? "99+" : String(Math.trunc(n));
}

export function totalBadge(badge: BadgeAdmin, hrefs?: string[]): number {
  const nilai = hrefs ? hrefs.map((h) => badge[h] ?? 0) : Object.values(badge);
  return nilai.reduce((s, n) => s + (Number.isFinite(n) ? Math.max(0, n) : 0), 0);
}
