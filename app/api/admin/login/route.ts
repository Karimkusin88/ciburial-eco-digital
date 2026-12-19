import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { peranAdmin, setAdminCookies } from "@/lib/admin-auth";
import { rateLimited, rateLimitedPersisten, tooMany, readJson } from "@/lib/api-guard";

// Login admin: email+password diverifikasi Supabase Auth di server,
// email wajib punya peran (ADMIN_EMAILS/Admin Utama atau ADMIN_ROLES).
// Error selalu generik.
// Sesi disimpan sebagai dua cookie httpOnly: access_token (umur pendek)
// + refresh_token (30 hari) untuk refresh diam-diam.
export async function POST(req: NextRequest) {
  if (rateLimited(req, "admin-login", 8, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const gagal = () => NextResponse.json(
    { ok: false, error: "Email atau password salah." }, { status: 401 });
  if (!email || !password) return gagal();
  if (await rateLimitedPersisten(req, "admin-login-email", 20, 15 * 60_000, email)) return tooMany();
  if (!peranAdmin(email).length) return gagal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json(
    { ok: false, error: "Layanan login belum dikonfigurasi." }, { status: 503 });

  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) return gagal();

  const res = NextResponse.json({ ok: true });
  setAdminCookies(res, {
    accessToken: data.session.access_token,
    refreshToken: data.session.refresh_token,
    expiresIn: data.session.expires_in ?? 3600,
  });
  return res;
}
