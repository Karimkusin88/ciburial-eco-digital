// lib/pembeli-server.ts — HANYA server. Sesi pembeli marketplace:
// masuk pakai nomor WhatsApp yang dipakai checkout + OTP yang dikirim
// ke nomor itu (Fonnte). Tanpa akun/password. Cookie httpOnly
// bertanda tangan HMAC (kunci: service role key, tidak ke browser),
// OTP stateless per jendela 5 menit (lihat di bawah).
import { createHmac, timingSafeEqual } from "crypto";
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

// ── OTP pembeli: 6 digit, diturunkan dari HMAC service role +
//    nomor + jendela waktu 5 menit (stateless). OTP in-memory hilang
//    bila permintaan kirim dan verifikasi mendarat di instance
//    serverless berbeda — pembeli jadi tidak bisa masuk (kasus
//    16 Des 2026). Kode jendela ini dan sebelumnya diterima supaya
//    kode yang dikirim di ujung jendela tetap bisa dipakai; percobaan
//    dibatasi rate limit route verifikasi + rem per nomor di sini.
const JENDELA_OTP_MS = 5 * 60_000;
const cobaOtp = new Map<string, { jendela: number; coba: number }>();
const otpTerpakai = new Map<string, number>(); // kunci nomor:jendela -> waktu pakai

function kodeOtp(noWa: string, jendela: number): string {
  const h = createHmac("sha256", secret() ?? "dev")
    .update(`pembeli-otp:${noWa}:${jendela}`)
    .digest("hex");
  return String(100000 + (parseInt(h.slice(0, 8), 16) % 900000));
}

export function buatOtpPembeli(noWaKanonis: string): string {
  return kodeOtp(noWaKanonis, Math.floor(Date.now() / JENDELA_OTP_MS));
}

export function cekOtpPembeli(noWaKanonis: string, otp: string): boolean {
  const jendela = Math.floor(Date.now() / JENDELA_OTP_MS);
  const rem = cobaOtp.get(noWaKanonis);
  if (rem && rem.jendela === jendela && rem.coba >= 10) return false;
  cobaOtp.set(noWaKanonis, {
    jendela,
    coba: rem && rem.jendela === jendela ? rem.coba + 1 : 1,
  });
  while (cobaOtp.size > 1000) {
    const tertua = cobaOtp.keys().next().value;
    if (tertua === undefined) break;
    cobaOtp.delete(tertua);
  }
  for (const j of [jendela, jendela - 1]) {
    const a = Buffer.from(kodeOtp(noWaKanonis, j));
    const b = Buffer.from(otp);
    if (a.length === b.length && timingSafeEqual(a, b)) {
      // Sekali pakai: kode yang sudah berhasil tidak bisa diulang.
      const kunci = `${noWaKanonis}:${j}`;
      if (otpTerpakai.has(kunci)) return false;
      otpTerpakai.set(kunci, Date.now());
      while (otpTerpakai.size > 2000) {
        const tertua = otpTerpakai.keys().next().value;
        if (tertua === undefined) break;
        otpTerpakai.delete(tertua);
      }
      return true;
    }
  }
  return false;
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
