// lib/admin-auth.ts — HANYA server. Sesi admin = access_token Supabase Auth
// di cookie httpOnly; setiap permintaan diverifikasi ke Supabase Auth
// (auth.getUser) + email harus ada di env ADMIN_EMAILS (pisah koma).
// ADMIN_EMAILS kosong = tidak ada yang boleh masuk.
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";

if (typeof window !== "undefined") throw new Error("admin-auth hanya server.");

export const ADMIN_COOKIE = "ciburial_admin_token";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

export async function verifyAdminToken(token: string | undefined | null): Promise<string | null> {
  if (!token || !isServiceRoleReady()) return null;
  const allowed = adminEmails();
  if (allowed.length === 0) return null;
  try {
    const { data, error } = await getSupabaseAdmin().auth.getUser(token);
    const email = data?.user?.email?.toLowerCase();
    if (error || !email || !allowed.includes(email)) return null;
    return email;
  } catch { return null; }
}

export async function adminFromRequest(req: NextRequest): Promise<string | null> {
  return verifyAdminToken(req.cookies.get(ADMIN_COOKIE)?.value);
}

export async function adminFromCookies(): Promise<string | null> {
  const store = await cookies();
  return verifyAdminToken(store.get(ADMIN_COOKIE)?.value);
}
