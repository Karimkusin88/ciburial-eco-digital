// lib/admin-auth.ts — HANYA server. Sesi admin = access_token Supabase Auth
// di cookie httpOnly; setiap permintaan diverifikasi ke Supabase Auth
// (auth.getUser) + email harus punya peran: ADMIN_EMAILS (selalu Admin
// Utama) atau ADMIN_ROLES (operator per portal, lihat lib/admin-portal.ts).
// Keduanya kosong = tidak ada yang boleh masuk.
//
// Refresh diam-diam: refresh_token disimpan di cookie httpOnly terpisah.
// Saat access token kedaluwarsa, pemanggil yang bisa menulis cookie balasan
// (middleware untuk halaman, /api/admin/data untuk polling halaman) menukar
// refresh_token jadi pasangan token baru lewat Supabase Auth. Route lain
// yang memakai adminFromRequest() tetap verifikasi-saja (tidak menukar
// token) agar rotasi refresh_token tidak terbakar tanpa cookie baru
// tersimpan; sesi mereka pulih lewat middleware saat navigasi/login.
import { cookies } from "next/headers";
import type { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseAdminRoles, peranUntukEmail, punyaPeran, type AdminRole } from "@/lib/admin-portal";

export type { AdminRole };

if (typeof window !== "undefined") throw new Error("admin-auth hanya server.");

export const ADMIN_COOKIE = "ciburial_admin_token";
export const ADMIN_REFRESH_COOKIE = "ciburial_admin_refresh";
// Refresh token Supabase berumur panjang; cookie dibatasi 30 hari agar
// sesi admin tidak abadi di perangkat yang lupa logout.
export const ADMIN_REFRESH_MAX_AGE = 30 * 24 * 60 * 60;

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** Semua email yang boleh masuk admin (utama + operator ber-peran). */
export function emailAdminDiizinkan(): string[] {
  return [...new Set([...adminEmails(), ...parseAdminRoles(process.env.ADMIN_ROLES).keys()])];
}

/** Peran efektif email menurut konfigurasi server saat ini. */
export function peranAdmin(email: string | undefined | null): AdminRole[] {
  return peranUntukEmail(email, adminEmails(), process.env.ADMIN_ROLES);
}

export interface SesiAdmin {
  email: string;
  peran: AdminRole[];
}

export interface AdminTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Tulis pasangan cookie sesi (access + refresh) ke balasan. */
export function setAdminCookies(res: NextResponse, tokens: AdminTokens): void {
  res.cookies.set(ADMIN_COOKIE, tokens.accessToken, cookieOptions(tokens.expiresIn));
  res.cookies.set(ADMIN_REFRESH_COOKIE, tokens.refreshToken, cookieOptions(ADMIN_REFRESH_MAX_AGE));
}

/** Hapus kedua cookie sesi dari balasan (logout / sesi mati). */
export function clearAdminCookies(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE, "", cookieOptions(0));
  res.cookies.set(ADMIN_REFRESH_COOKIE, "", cookieOptions(0));
}

/**
 * Tujuan kembali setelah login: hanya path internal /admin (boleh query).
 * URL eksternal, protocol-relative (//host), backslash, dan halaman
 * login/atur-password ditolak -> "/admin". Mencegah open-redirect dan loop.
 */
export function safeAdminNext(next: unknown): string {
  if (typeof next !== "string") return "/admin";
  const v = next.trim();
  if (!v || v.length > 512) return "/admin";
  if (/[\s\\]/.test(v) || /[\u0000-\u001f\u007f]/.test(v)) return "/admin";
  if (!v.startsWith("/admin")) return "/admin";
  const rest = v.slice("/admin".length);
  if (rest !== "" && !rest.startsWith("/") && !rest.startsWith("?") && !rest.startsWith("#"))
    return "/admin"; // mis. /administrator bukan area admin
  if (rest.startsWith("//")) return "/admin";
  const pathOnly = v.split(/[?#]/)[0];
  if (pathOnly === "/admin/login" || pathOnly === "/admin/atur-password") return "/admin";
  return v;
}

export async function verifyAdminToken(token: string | undefined | null): Promise<string | null> {
  const sesi = await verifyAdminSession(token);
  return sesi?.email ?? null;
}

export async function verifyAdminSession(
  token: string | undefined | null
): Promise<SesiAdmin | null> {
  if (!token || !isServiceRoleReady()) return null;
  if (emailAdminDiizinkan().length === 0) return null;
  try {
    const { data, error } = await getSupabaseAdmin().auth.getUser(token);
    const email = data?.user?.email?.toLowerCase();
    if (error || !email) return null;
    const peran = peranAdmin(email);
    if (!peran.length) return null;
    return { email, peran };
  } catch { return null; }
}

// Permintaan bersamaan (halaman admin menembak banyak query sekaligus)
// berbagi satu penukaran refresh_token yang sama di instance ini, agar
// rotasi token Supabase tidak dianggap penyalahgunaan token lama.
const refreshBerjalan = new Map<string, Promise<{ email: string; peran: AdminRole[]; tokens: AdminTokens } | null>>();

/**
 * Tukar refresh_token jadi sesi baru via Supabase Auth.
 * Email hasil wajib punya peran admin. Gagal -> null (pemanggil
 * mengarahkan ke login seperti sebelumnya).
 */
export function refreshAdminSession(
  refreshToken: string | undefined | null
): Promise<{ email: string; peran: AdminRole[]; tokens: AdminTokens } | null> {
  if (!refreshToken) return Promise.resolve(null);
  const berjalan = refreshBerjalan.get(refreshToken);
  if (berjalan) return berjalan;
  const janji = (async () => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const allowed = emailAdminDiizinkan();
    if (!url || !anon || allowed.length === 0) return null;
    try {
      const client = createClient(url, anon, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data, error } = await client.auth.refreshSession({ refresh_token: refreshToken });
      const email = data?.user?.email?.toLowerCase() ?? data?.session?.user?.email?.toLowerCase();
      if (error || !data.session || !email || !allowed.includes(email)) return null;
      const peran = peranAdmin(email);
      if (!peran.length) return null;
      return {
        email,
        peran,
        tokens: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresIn: data.session.expires_in ?? 3600,
        },
      };
    } catch { return null; }
  })();
  refreshBerjalan.set(refreshToken, janji);
  // Lepas dari peta setelah selesai; hasil tidak di-cache lebih lama dari
  // permintaan yang sedang berjalan.
  void janji.finally(() => {
    if (refreshBerjalan.get(refreshToken) === janji) refreshBerjalan.delete(refreshToken);
  });
  return janji;
}

/**
 * Selesaikan sesi dari pasangan cookie: verifikasi access token dulu;
 * bila kedaluwarsa/tidak valid dan ada refresh_token, tukar diam-diam.
 * `tokensBaru` terisi hanya bila refresh terjadi — pemanggil WAJIB
 * menulisnya ke cookie balasan (setAdminCookies) agar rotasi tersimpan.
 */
export async function resolveAdminSession(
  accessToken: string | undefined | null,
  refreshToken: string | undefined | null
): Promise<{ email: string; peran: AdminRole[]; tokensBaru: AdminTokens | null } | null> {
  const sesi = await verifyAdminSession(accessToken);
  if (sesi) return { ...sesi, tokensBaru: null };
  const segar = await refreshAdminSession(refreshToken);
  if (!segar) return null;
  return { email: segar.email, peran: segar.peran, tokensBaru: segar.tokens };
}

/** Sesi + peran dari cookie permintaan; null bila tidak berwenang. */
export async function adminSessionFromRequest(req: NextRequest): Promise<SesiAdmin | null> {
  return verifyAdminSession(req.cookies.get(ADMIN_COOKIE)?.value);
}

/** Sesi + peran dari cookie halaman (layout server). */
export async function adminSessionFromCookies(): Promise<SesiAdmin | null> {
  const store = await cookies();
  return verifyAdminSession(store.get(ADMIN_COOKIE)?.value);
}

/** true bila sesi punya salah satu peran yang dibutuhkan (utama selalu boleh). */
export function sesiBoleh(
  sesi: { peran: readonly AdminRole[] } | null | undefined,
  dibutuhkan: readonly AdminRole[]
): boolean {
  return Boolean(sesi && punyaPeran(sesi.peran, dibutuhkan));
}

export async function adminFromRequest(req: NextRequest): Promise<string | null> {
  return verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value);
}

export async function adminFromCookies(): Promise<string | null> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}
