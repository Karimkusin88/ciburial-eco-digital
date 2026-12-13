// lib/seller-server.ts — HANYA server. Sesi penjual = cookie httpOnly
// bertanda tangan HMAC (kunci: service role key, tidak pernah ke browser).
// Menggantikan seller_session localStorage lama yang bisa dipalsukan.
import { createHmac, timingSafeEqual, randomInt } from "crypto";
import type { NextRequest } from "next/server";

if (typeof window !== "undefined") throw new Error("seller-server hanya server.");

export const SELLER_COOKIE = "ciburial_seller_token";
const UMUR_MS = 7 * 24 * 60 * 60 * 1000;

function secret(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

export function buatTokenSeller(tokoId: string): string | null {
  const s = secret();
  if (!s) return null;
  const exp = Date.now() + UMUR_MS;
  const payload = `${tokoId}.${exp}`;
  const sig = createHmac("sha256", s).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

export function tokoDariRequest(req: NextRequest): string | null {
  const s = secret();
  const token = req.cookies.get(SELLER_COOKIE)?.value;
  if (!s || !token) return null;
  const [tokoId, expStr, sig] = token.split(".");
  if (!tokoId || !expStr || !sig) return null;
  if (Number(expStr) < Date.now()) return null;
  const expect = createHmac("sha256", s).update(`${tokoId}.${expStr}`).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return tokoId;
}

export function cookieSeller(token: string) {
  return {
    name: SELLER_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: UMUR_MS / 1000,
  };
}

// ── OTP WA penjual: disimpan server (hash), kedaluwarsa 5 menit,
//    maks 5 percobaan. In-memory: cukup untuk skala kampung; OTP yang
//    hilang karena instance bangun ulang tinggal minta kirim lagi.
const otpStore = new Map<string, { hash: string; exp: number; coba: number }>();

function hashOtp(noWa: string, otp: string): string {
  return createHmac("sha256", secret() ?? "dev").update(`${noWa}:${otp}`).digest("hex");
}

export function buatOtp(noWa: string): string {
  const otp = String(randomInt(1000, 10000));
  otpStore.set(noWa, { hash: hashOtp(noWa, otp), exp: Date.now() + 5 * 60_000, coba: 0 });
  if (otpStore.size > 1000) otpStore.clear();
  return otp;
}

export function cekOtp(noWa: string, otp: string): boolean {
  const rec = otpStore.get(noWa);
  if (!rec || rec.exp < Date.now()) { otpStore.delete(noWa); return false; }
  rec.coba++;
  if (rec.coba > 5) { otpStore.delete(noWa); return false; }
  const ok = hashOtp(noWa, otp) === rec.hash;
  if (ok) otpStore.delete(noWa);
  return ok;
}

export function formatWa(noWa: string): { utama: string; alt: string } {
  const bersih = noWa.replace(/\D/g, "");
  const alt = bersih.startsWith("0") ? "62" + bersih.slice(1)
    : bersih.startsWith("62") ? "0" + bersih.slice(2) : bersih;
  return { utama: bersih, alt };
}
