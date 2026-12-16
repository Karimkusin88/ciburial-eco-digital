// POST /api/pesanan/sinkron — sapuan rekonsiliasi pesanan pending:
// yang lunas di Midtrans jadi dibayar (+komisi sekali), yang lewat
// batas bayar 60 menit batal otomatis dan stoknya lepas. Idempoten
// dan hanya menyamakan status dengan kebenaran Midtrans, jadi aman
// dipanggil berkala (cron eksternal) maupun manual; rate limit
// menjaga API Midtrans tidak dihujani.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { sinkronPesananPending } from "@/lib/midtrans-sync-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-sinkron", 5)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  const hasil = await sinkronPesananPending(getSupabaseAdmin(), { maks: 20 });
  return NextResponse.json({ ok: true, ...hasil });
}
