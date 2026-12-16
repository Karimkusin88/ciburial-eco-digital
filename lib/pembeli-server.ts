// lib/pembeli-server.ts — HANYA server. Sesi pembeli marketplace:
// masuk pakai nomor WhatsApp yang dipakai checkout + OTP yang dikirim
// ke nomor itu (Fonnte). Tanpa akun/password. Cookie httpOnly
// bertanda tangan HMAC (kunci: service role key, tidak ke browser),
// OTP disimpan sebagai hash, kedaluwarsa 5 menit, maks 5 percobaan.
import { createHmac, timingSafeEqual, randomInt } from "crypto";
import type { NextRequest } from "next/server";

if (typeof window !== "undefined") throw new Error("pembeli-server hanya server.");

export const PEMBELI_COOKIE = "ciburial_pembeli_token";
const UMUR_MS = 7 * 24 * 60 * 60 * 1000;

function secret(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

/** Nomor WA kanonis digit awalan 62, atau "" bila tidak masuk akal. */
export function waKanonis(v: unknown): string {
  const digit = typeof v === "string" ? v.replace(/\D/g, "") : "";
  const kanonis = digit.startsWith("62")
    ? digit
    : digit.startsWith("0")
      ? "62" + digit.slice(1)
      : digit
        ? "62" + digit
        : "";
  return kanonis.length >= 11 && kanonis.length <= 15 && kanonis.startsWith("628")
    ? kanonis
    : "";
}

/** Semua bentuk penulisan nomor yang sama (data lama bisa 0…/62…/+62…). */
export function varianWaKanonis(kanonis: string): string[] {
  return Array.from(new Set([kanonis, "0" + kanonis.slice(2), "+" + kanonis]));
}

// ── OTP pembeli: 6 digit, hash bergaram service role, 5 menit,
//    maks 5 percobaan, sekali pakai. In-memory skala kampung: OTP
//    hilang karena instance bangun ulang tinggal minta kirim lagi.
const otpStore = new Map<string, { hash: string; exp: number; coba: number }>();

function hashOtp(noWa: string, otp: string): string {
  return createHmac("sha256", secret() ?? "dev")
    .update(`pembeli:${noWa}:${otp}`)
    .digest("hex");
}

export function buatOtpPembeli(noWaKanonis: string): string {
  const otp = String(randomInt(100000, 1000000));
  otpStore.set(noWaKanonis, {
    hash: hashOtp(noWaKanonis, otp),
    exp: Date.now() + 5 * 60_000,
    coba: 0,
  });
  if (otpStore.size > 1000) {
    const kini = Date.now();
    for (const [k, v] of otpStore) if (v.exp < kini) otpStore.delete(k);
  }
  return otp;
}

export function cekOtpPembeli(noWaKanonis: string, otp: string): boolean {
  const rec = otpStore.get(noWaKanonis);
  if (!rec || rec.exp < Date.now()) {
    otpStore.delete(noWaKanonis);
    return false;
  }
  rec.coba++;
  if (rec.coba > 5) {
    otpStore.delete(noWaKanonis);
    return false;
  }
  const a = Buffer.from(hashOtp(noWaKanonis, otp));
  const b = Buffer.from(rec.hash);
  const ok = a.length === b.length && timingSafeEqual(a, b);
  if (ok) otpStore.delete(noWaKanonis);
  return ok;
}

// ── Sesi pembeli: token v1.<noWa>.<exp>.<sig HMAC>. Nomor hanya ada
//    di cookie httpOnly pemiliknya; server memverifikasi tanda tangan
//    + kedaluwarsa tiap permintaan, lalu riwayat disaring persis ke
//    nomor itu — nomor lain tidak bisa diintip.
export function buatTokenPembeli(noWaKanonis: string): string | null {
  const s = secret();
  if (!s) return null;
  const payload = `v1.${noWaKanonis}.${Date.now() + UMUR_MS}`;
  const sig = createHmac("sha256", s).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

/** Nomor WA kanonis dari cookie sesi, atau null bila tidak sah. */
export function pembeliDariRequest(req: NextRequest): string | null {
  const s = secret();
  const token = req.cookies.get(PEMBELI_COOKIE)?.value;
  if (!s || !token) return null;
  const bagian = token.split(".");
  if (bagian.length !== 4 || bagian[0] !== "v1") return null;
  const [, noWa, expStr, sig] = bagian;
  if (!waKanonis(noWa) || waKanonis(noWa) !== noWa) return null;
  if (!(Number(expStr) >= Date.now())) return null;
  const expect = createHmac("sha256", s)
    .update(`v1.${noWa}.${expStr}`)
    .digest("hex");
  const a = Buffer.from(sig);
  const b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return noWa;
}

export function cookiePembeli(token: string) {
  return {
    name: PEMBELI_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: UMUR_MS / 1000,
  };
}

export function cookiePembeliHapus() {
  return { ...cookiePembeli(""), maxAge: 0 };
}

/** Nomor tersamar untuk ditampilkan: 0812••••7890. */
export function waTersamar(noWaKanonis: string): string {
  const lokal = "0" + noWaKanonis.slice(2);
  return lokal.length > 8
    ? `${lokal.slice(0, 4)}••••${lokal.slice(-4)}`
    : lokal;
}
