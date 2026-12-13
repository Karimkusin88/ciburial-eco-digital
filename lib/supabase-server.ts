// lib/supabase-server.ts — HANYA untuk server (API routes).
// Kunci service role melewati RLS, jadi file ini tidak boleh pernah
// diimpor komponen client. Env yang dibutuhkan di Vercel:
//   NEXT_PUBLIC_SUPABASE_URL
//   SUPABASE_SERVICE_ROLE_KEY   (rahasia, jangan diberi awalan NEXT_PUBLIC_)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

if (typeof window !== "undefined") {
  throw new Error("supabase-server hanya boleh dipakai di server.");
}

let cached: SupabaseClient | null = null;

export function isServiceRoleReady(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Client service role. Melempar error bila env belum dikonfigurasi. */
export function getSupabaseAdmin(): SupabaseClient {
  if (cached) return cached;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi di server.");
  }
  cached = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
