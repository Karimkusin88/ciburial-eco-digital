import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { ADMIN_COOKIE, adminEmails } from "@/lib/admin-auth";
import { rateLimited, tooMany, readJson } from "@/lib/api-guard";

// Login admin: email+password diverifikasi Supabase Auth di server,
// email wajib terdaftar di ADMIN_EMAILS. Error selalu generik.
export async function POST(req: NextRequest) {
  if (rateLimited(req, "admin-login", 8, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";
  const gagal = () => NextResponse.json(
    { ok: false, error: "Email atau password salah." }, { status: 401 });
  if (!email || !password) return gagal();
  if (!adminEmails().includes(email)) return gagal();

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon) return NextResponse.json(
    { ok: false, error: "Layanan login belum dikonfigurasi." }, { status: 503 });

  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.session) return gagal();

  const res = NextResponse.json({ ok: true });
  res.cookies.set(ADMIN_COOKIE, data.session.access_token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: data.session.expires_in ?? 3600,
  });
  return res;
}
