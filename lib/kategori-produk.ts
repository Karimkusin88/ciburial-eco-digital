// Kategori produk Marketplace Ciburial: satu daftar baku untuk
// tampilan, filter, form penjual/admin, dan penyimpanan server.
// Tag lama yang bebas ("makanan", "Food & Beverage", "eco", kosong)
// dinormalkan ke sini supaya tidak dobel dan ikonnya tidak seragam.

export const KATEGORI_PRODUK = [
  { nilai: "makanan-minuman", label: "Makanan & Minuman" },
  { nilai: "hasil-bumi", label: "Hasil Bumi" },
  { nilai: "tanaman-hias", label: "Tanaman Hias" },
  { nilai: "kerajinan", label: "Kerajinan" },
  { nilai: "eco", label: "Eco" },
  { nilai: "hampers", label: "Hampers" },
  { nilai: "fashion", label: "Fashion" },
  { nilai: "elektronik", label: "Elektronik" },
  { nilai: "jasa", label: "Jasa" },
  { nilai: "lainnya", label: "Lainnya" },
] as const;

export type NilaiKategoriProduk = (typeof KATEGORI_PRODUK)[number]["nilai"];

const LABEL = new Map<string, string>(
  KATEGORI_PRODUK.map((k) => [k.nilai, k.label]),
);

function rapikan(teks: string): string {
  return teks
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/&/g, " dan ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

/**
 * Ubah tag/kategori lama menjadi nilai baku.
 * `namaProduk` hanya dipakai bila tag kosong/tidak dikenal, misalnya
 * "Keranjang Hampers Anyaman Bambu" yang tag-nya kosong masuk Hampers.
 */
export function normalisasiKategoriProduk(
  tag?: string | null,
  namaProduk?: string | null,
): NilaiKategoriProduk {
  const t = rapikan(String(tag ?? ""));
  const n = rapikan(String(namaProduk ?? ""));
  const cocok = (pola: RegExp, nilai: NilaiKategoriProduk) =>
    pola.test(t) ? nilai : null;

  const dariTag =
    cocok(/^(makanan minuman|makanan|food and beverage|food beverage|kuliner|minuman|snack|kopi|kue|dapur)$/, "makanan-minuman") ??
    cocok(/^(hasil bumi|pertanian|sayur|sayuran|buah|beras|kebun|tani)$/, "hasil-bumi") ??
    cocok(/^(tanaman hias|tanaman|bunga|anggrek)$/, "tanaman-hias") ??
    cocok(/^(kerajinan|kerajinan tangan|anyaman|handmade|bambu|kayu)$/, "kerajinan") ??
    cocok(/^(eco|ramah lingkungan|organik|alami|herbal)$/, "eco") ??
    cocok(/^(hampers|hamper|paket hadiah|hadiah)$/, "hampers") ??
    cocok(/^(fashion|pakaian|baju|hijab|sepatu|tas)$/, "fashion") ??
    cocok(/^(elektronik|gadget|hp|lampu|listrik)$/, "elektronik") ??
    cocok(/^(jasa|layanan|servis|service)$/, "jasa") ??
    cocok(/^(lainnya|lain lain|umum)$/, "lainnya");
  if (dariTag) return dariTag;

  // Kata kunci di dalam tag bebas lama, urutan dari yang paling khas.
  if (/\bhampers?\b/.test(t)) return "hampers";
  if (/\btanaman|anggrek|bunga\b/.test(t)) return "tanaman-hias";
  if (/\bfood|beverage|makanan|minuman|kuliner\b/.test(t)) return "makanan-minuman";
  if (/\beco|organik|ramah lingkungan\b/.test(t)) return "eco";
  if (/\bkerajinan|anyaman|handmade\b/.test(t)) return "kerajinan";
  if (/\bhasil bumi|sayur|buah|beras\b/.test(t)) return "hasil-bumi";

  if (!t && n) {
    if (/\bhampers?\b/.test(n)) return "hampers";
    if (/\banggrek|tanaman|bunga\b/.test(n)) return "tanaman-hias";
    if (/\bkeranjang|anyaman|tumbler bambu\b/.test(n)) return "kerajinan";
    if (/\bpakcoy|sayur|buah|beras\b/.test(n)) return "hasil-bumi";
  }

  return "lainnya";
}

export function labelKategoriProduk(
  tag?: string | null,
  namaProduk?: string | null,
): string {
  return LABEL.get(normalisasiKategoriProduk(tag, namaProduk)) ?? "Lainnya";
}
