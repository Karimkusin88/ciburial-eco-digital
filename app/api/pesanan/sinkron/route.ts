// POST /api/pesanan/sinkron — sapuan rekonsiliasi pesanan pending:
// yang lunas di Midtrans jadi dibayar (+komisi sekali), yang lewat
// batas bayar 60 menit batal otomatis dan stoknya lepas. Idempoten
// dan hanya menyamakan status dengan kebenaran Midtrans, jadi aman
// dipanggil berkala (cron eksternal) maupun manual; rate limit
// menjaga API Midtrans tidak dihujani.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession } from "@/lib/admin-auth";
import crypto from "crypto";
import { sinkronPesananPending } from "@/lib/midtrans-sync-server";

function cronSah(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || "";
  const auth = req.headers.get("authorization") || "";
  if (!secret || !auth.startsWith("Bearer ")) return false;
  const a = Buffer.from(auth.slice(7)); const b = Buffer.from(secret);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
async function berwenang(req: NextRequest): Promise<boolean> {
  if (cronSah(req)) return true;
  const sesi = await resolveAdminSession(req.cookies.get(ADMIN_COOKIE)?.value, req.cookies.get(ADMIN_REFRESH_COOKIE)?.value);
  return Boolean(sesi);
}
export async function GET(req: NextRequest) { return POST(req); }
export async function POST(req: NextRequest) {
  if (!(await berwenang(req))) return NextResponse.json({ error: "Tidak berwenang." }, { status: 401 });
  if (rateLimited(req, "pesanan-sinkron", 5)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  const hasil = await sinkronPesananPending(getSupabaseAdmin(), { maks: 20 });
  return NextResponse.json({ ok: true, ...hasil });
}
