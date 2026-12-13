import { NextRequest, NextResponse } from "next/server";
import { adminEmails } from "@/lib/admin-auth";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, readJson } from "@/lib/api-guard";

// Atur password admin dari undangan Supabase Auth.
// Token undangan diverifikasi server (auth.getUser), email wajib ada di
// ADMIN_EMAILS, password diganti via service role. Token tidak disimpan.
export async function POST(req: NextRequest) {
  if (rateLimited(req, "admin-atur-password", 8, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const token = typeof body?.access_token === "string" ? body.access_token : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const tokenTidakValid = () => NextResponse.json(
    { ok: false, error: "Tautan undangan tidak valid atau sudah kedaluwarsa. Minta undangan baru." },
    { status: 401 });

  if (!token) return tokenTidakValid();
  if (password.length < 8) return NextResponse.json(
    { ok: false, error: "Password minimal 8 karakter." }, { status: 400 });
  if (!isServiceRoleReady()) return NextResponse.json(
    { ok: false, error: "Layanan belum dikonfigurasi. Coba lagi nanti." }, { status: 503 });

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  const user = data?.user;
  const email = user?.email?.toLowerCase();
  if (error || !user || !email || !adminEmails().includes(email)) return tokenTidakValid();

  const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password });
  if (updateError) return NextResponse.json(
    { ok: false, error: "Gagal mengatur password. Coba lagi, atau minta undangan baru." },
    { status: 502 });

  return NextResponse.json({ ok: true });
}
