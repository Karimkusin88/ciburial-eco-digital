// lib/konstanta.ts — sumber tunggal data resmi yang tampil di banyak tempat.
// Jangan tulis ulang nomor rekening di komponen/prompt AI; impor dari sini
// agar tidak ada lagi varian salah ketik (pernah beredar versi yang
// kurang satu digit 6 di akhir).

/** Rekening resmi donasi/gotong royong Ciburial (dikonfirmasi Ubay). */
export const SEABANK_NAMA = "SeaBank";
export const SEABANK_KODE = "901";
export const SEABANK_REKENING = "901355550666";
export const SEABANK_ATAS_NAMA = "Ubay Rahmat H";

/** Minimum donasi online (Midtrans) — satu angka untuk semua tombol donasi. */
export const DONASI_MINIMUM = 10_000;
