// lib/nfc-hash.ts — HANYA server. Hash ID kartu NFC (SHA-256 dari UID
// ternormalisasi: heksadesimal huruf besar tanpa pemisah, sama seperti
// parseNfcId di lib/api-guard). Dipakai agar database tidak perlu lagi
// menyimpan UID kartu dalam bentuk polos setelah masa transisi.
import { createHash } from "crypto";

if (typeof window !== "undefined") throw new Error("nfc-hash hanya server.");

export function normalisasiNfc(value: string): string {
  return value.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
}

export function hashNfcId(nfcId: string): string {
  return createHash("sha256").update(normalisasiNfc(nfcId), "utf8").digest("hex");
}

/** Varian penulisan lama yang mungkin tersimpan di kolom polos. */
export function varianNfcLama(nfcId: string): string[] {
  const norm = normalisasiNfc(nfcId);
  const kolon = norm.match(/.{1,2}/g)?.join(":") ?? norm;
  return Array.from(new Set([norm, norm.toLowerCase(), kolon, kolon.toLowerCase()]));
}
