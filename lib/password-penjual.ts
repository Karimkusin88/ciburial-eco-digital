// lib/password-penjual.ts — hash password penjual (scrypt, garam acak).
// Hanya server. Password polos tidak pernah disimpan/ditampilkan;
// yang disimpan di kolom toko.password_hash hanya string format:
//   scrypt$N$r$p$<garam base64>$<hash base64>
import { randomBytes, scryptSync, timingSafeEqual } from "crypto";

if (typeof window !== "undefined") throw new Error("password-penjual hanya server.");

const N = 16384;
const R = 8;
const P = 1;
const PANJANG_HASH = 64;

export function passwordSah(password: unknown): password is string {
  return typeof password === "string" && password.length >= 8 && password.length <= 200;
}

export function hashPasswordPenjual(password: string): string {
  const garam = randomBytes(16);
  const hash = scryptSync(password, garam, PANJANG_HASH, { N, r: R, p: P });
  return ["scrypt", N, R, P, garam.toString("base64"), hash.toString("base64")].join("$");
}

export function cekPasswordPenjual(password: string, tersimpan: unknown): boolean {
  if (typeof tersimpan !== "string" || !tersimpan) {
    // Samakan waktu proses agar nomor tanpa password tidak lebih cepat
    // dijawab daripada nomor dengan password salah.
    scryptSync(password || "x", randomBytes(16), PANJANG_HASH, { N, r: R, p: P });
    return false;
  }
  const bagian = tersimpan.split("$");
  if (bagian.length !== 6 || bagian[0] !== "scrypt") return false;
  const n = Number(bagian[1]);
  const r = Number(bagian[2]);
  const p = Number(bagian[3]);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) return false;
  if (n < 1024 || n > 262144 || r < 1 || r > 32 || p < 1 || p > 16) return false;
  try {
    const garam = Buffer.from(bagian[4], "base64");
    const harap = Buffer.from(bagian[5], "base64");
    if (garam.length < 8 || harap.length < 32 || harap.length > 128) return false;
    const hasil = scryptSync(password, garam, harap.length, { N: n, r, p });
    return hasil.length === harap.length && timingSafeEqual(hasil, harap);
  } catch {
    return false;
  }
}
