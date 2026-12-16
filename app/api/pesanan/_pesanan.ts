// app/api/pesanan/_pesanan.ts — konstanta & helper bersama marketplace.
// HANYA server (diimpor route API pesanan/midtrans/seller).
// Satu kosakata status, satu tabel ongkir, satu normalisasi nomor WA
// supaya klien, penjual, dan webhook tidak beda tafsir.

if (typeof window !== "undefined") {
  throw new Error("_pesanan hanya boleh dipakai di server.");
}

/** Kosakata status pesanan satu-satunya. "dikirim" sudah pensiun. */
export const STATUS_PESANAN = [
  "pending",
  "dibayar",
  "diproses",
  "selesai",
  "dibatalkan",
] as const;
export type StatusPesanan = (typeof STATUS_PESANAN)[number];

/**
 * Ongkos kirim tetap ambil sendiri & kurir kampung.
 * Ekspedisi dihitung terpisah dari berat + kode pos memakai tabel
 * tarif kampung (lib/ongkir.ts, override admin di tarif_ongkir);
 * nilai 0 di sini hanya penanda metode ini dikenal.
 */
export const ONGKIR: Record<string, number> = {
  ambil_sendiri: 0,
  kurir_kampung: 5000, // antar area Ciburial saja
  ekspedisi: 0, // dihitung pilihanOngkirServer, bukan dari tabel ini
};

/** Metode bayar yang ditawarkan UI -> enabled_payments Midtrans Snap. */
export const METODE_BAYAR: Record<string, string[]> = {
  qris: ["qris", "other_qris"],
  gopay: ["gopay"],
  shopeepay: ["shopeepay"],
  va_bca: ["bca_va"],
  va_bni: ["bni_va"],
  va_bri: ["bri_va"],
  va_mandiri: ["echannel"],
};

/** Minimum total bayar online; di bawah ini kanal Midtrans menolak. */
export const TOTAL_BAYAR_MINIMUM = 1_000;
/** Virtual account Midtrans baru tampil mulai nominal ini. */
export const VA_MINIMUM = 10_000;

/**
 * Kanal yang dikirim ke Snap. Pilihan pembeli ditaruh paling depan,
 * tetapi kanal lain tetap ditawarkan: mengunci Snap ke satu kanal
 * membuat popup "No payment channels available" bila kanal pilihan
 * itu belum aktif di akun Midtrans atau nominalnya di bawah minimum
 * kanal tersebut (kasus 16 Des 2026, pesanan Rp1.000 pilihan QRIS).
 * VA hanya dikirim bila total mencapai minimumnya.
 */
export function kanalBayar(metodeBayar: string, totalBayar: number): string[] {
  const semua = [
    "qris",
    "other_qris",
    "gopay",
    "shopeepay",
    ...(totalBayar >= VA_MINIMUM
      ? ["bca_va", "bni_va", "bri_va", "echannel", "permata_va", "other_va"]
      : []),
  ];
  const pilihan = METODE_BAYAR[metodeBayar] ?? [];
  return Array.from(new Set([...pilihan.filter((k) => semua.includes(k)), ...semua]));
}

export function teks(v: unknown, maks: number): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}

/** Nomor WA kanonis untuk disimpan: digit saja, awalan 62. */
export function normalisasiWa(v: unknown): string {
  const digit = typeof v === "string" ? v.replace(/\D/g, "") : "";
  if (digit.startsWith("62")) return digit;
  if (digit.startsWith("0")) return "62" + digit.slice(1);
  return digit ? "62" + digit : "";
}

/** Semua bentuk penulisan nomor yang sama (data lama bisa 0…/62…/+62…). */
export function varianWa(v: unknown): string[] {
  const kanonis = normalisasiWa(v);
  if (!kanonis) return [];
  const lokal = "0" + kanonis.slice(2);
  return Array.from(new Set([kanonis, lokal, "+" + kanonis]));
}

export interface ItemPesanan {
  id: string;
  nama: string;
  harga: number;
  qty: number;
  catatan?: string;
  /** Stok produk ini sudah dipesan (dikurangi) saat pesanan dibuat. */
  stok_dipesan?: boolean;
}

/** items tersimpan bisa JSON string atau array — selalu kembalikan array aman. */
export function parseItems(items: unknown): ItemPesanan[] {
  let mentah: unknown = items;
  if (typeof mentah === "string") {
    try {
      mentah = JSON.parse(mentah);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(mentah)) return [];
  return mentah
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      const harga = Number(o.harga ?? o.price);
      const qty = Number(o.qty ?? o.jumlah ?? o.quantity);
      return {
        id: typeof o.id === "string" ? o.id : "",
        nama: teks(o.nama ?? o.name, 120) || "Produk",
        harga: Number.isFinite(harga) && harga >= 0 ? Math.round(harga) : 0,
        qty: Number.isFinite(qty) && qty > 0 ? Math.floor(qty) : 1,
        catatan: teks(o.catatan, 300) || undefined,
        stok_dipesan: o.stok_dipesan === true || undefined,
      };
    })
    .filter((it) => it.id);
}

/** Error PostgREST/Postgres karena kolom belum ada di skema live. */
export function kolomBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return (
    error.code === "PGRST204" ||
    error.code === "42703" ||
    /column .* does not exist|could not find the .* column/i.test(error.message ?? "")
  );
}

/**
 * Ubah stok produk sebesar delta secara kondisional (compare-and-swap:
 * update hanya bila stok masih sama dengan yang dibaca), supaya dua
 * checkout bersamaan tidak bisa sama-sama mengambil unit terakhir.
 * Stok null = selalu tersedia (tidak dikurangi/ditambah).
 * Mengembalikan true bila berhasil (termasuk stok tak terbatas),
 * false bila stok kurang / produk hilang / balapan terus-menerus.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ubahStokProduk(db: any, produkId: string, delta: number): Promise<boolean> {
  for (let coba = 0; coba < 6; coba++) {
    const { data, error } = await db
      .from("produk")
      .select("stok")
      .eq("id", produkId)
      .maybeSingle();
    if (error) {
      // Kolom stok belum ada di skema live: perlakukan tak terbatas,
      // sama seperti sebelum kolomnya ada.
      if (kolomBelumAda(error)) return true;
      return false;
    }
    if (!data) return false;
    if (data.stok === null || data.stok === undefined) return true;
    const stokKini = Number(data.stok);
    if (!Number.isFinite(stokKini) || stokKini + delta < 0) return false;
    const { data: terupdate, error: errUp } = await db
      .from("produk")
      .update({ stok: stokKini + delta })
      .eq("id", produkId)
      .eq("stok", data.stok)
      .select("stok")
      .maybeSingle();
    if (!errUp && terupdate) return true;
    if (errUp && kolomBelumAda(errUp)) return true;
    // Baris berubah di tengah jalan: baca ulang lalu coba lagi.
  }
  return false;
}

/**
 * Pesan (kurangi) stok semua item sekaligus. Bila satu saja gagal,
 * yang sudah terpesan dilepas kembali — tidak ada reservasi setengah.
 * Hanya item berpenanda stok_dipesan yang disentuh; pemanggil menandai
 * item berstok terbatas sebelum memanggil ini.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function pesanStokPesanan(db: any, items: ItemPesanan[]): Promise<boolean> {
  const terpesan: ItemPesanan[] = [];
  for (const it of items) {
    if (!it.stok_dipesan) continue;
    if (await ubahStokProduk(db, it.id, -it.qty)) {
      terpesan.push(it);
    } else {
      await lepasStokPesanan(db, terpesan);
      return false;
    }
  }
  return true;
}

/** Lepas kembali stok yang dipesan pesanan (batal/kedaluwarsa/gagal simpan). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function lepasStokPesanan(db: any, items: ItemPesanan[]): Promise<void> {
  for (const it of items) {
    if (!it.stok_dipesan) continue;
    // Best effort: kegagalan di sini tidak boleh menggagalkan pembatalan;
    // penjual bisa mengoreksi stok manual di dashboard.
    await ubahStokProduk(db, it.id, it.qty).catch(() => false);
  }
}
