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
  qris: ["qris"],
  gopay: ["gopay"],
  shopeepay: ["shopeepay"],
  va_bca: ["bca_va"],
  va_bni: ["bni_va"],
  va_bri: ["bri_va"],
  va_mandiri: ["echannel"],
};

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
