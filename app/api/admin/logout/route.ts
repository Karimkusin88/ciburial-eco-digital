import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE, clearAdminCookies } from "@/lib/admin-auth";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";

// Logout admin: hapus kedua cookie sesi (access + refresh). Best-effort
// cabut sesi di Supabase Auth agar refresh_token lama tidak bisa dipakai
// lagi; kegagalan pencabutan tidak menggagalkan logout di perangkat ini.
export async function POST(req: NextRequest) {
  const access = req.cookies.get(ADMIN_COOKIE)?.value;
  if (access && isServiceRoleReady()) {
    try {
      await getSupabaseAdmin().auth.admin.signOut(access, "local");
    } catch { /* cookie tetap dibersihkan di bawah */ }
  }
  const res = NextResponse.json({ ok: true });
  clearAdminCookies(res);
  return res;
}
