// GET /api/paypal/config — status tombol PayPal untuk form donasi.
// Client ID memang publik (dipakai SDK di browser); secret tidak pernah
// keluar dari server. Kurs perkiraan ikut dikirim untuk pratinjau saja.
import { NextRequest, NextResponse } from "next/server";
import { rateLimited, tooMany } from "@/lib/api-guard";
import { kursUsdIdr, paypalConfig } from "@/lib/paypal-server";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "paypal-config", 60)) return tooMany();
  const cfg = paypalConfig();
  if (!cfg) {
    return NextResponse.json({ ok: true, aktif: false });
  }
  const kurs = await kursUsdIdr().catch(() => null);
  return NextResponse.json({
    ok: true,
    aktif: true,
    clientId: cfg.clientId,
    sandbox: cfg.sandbox,
    kursPerkiraan: kurs?.kurs ?? null,
  });
}
