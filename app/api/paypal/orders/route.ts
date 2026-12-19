// POST /api/paypal/orders — server membuat order donasi PayPal.
// Nominal USD dari donatur memang inti donasi, dibatasi wajar; order,
// invoice, dan custom_id dibuat server.
import { NextRequest, NextResponse } from "next/server";
import { rateLimited, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import { namaDonaturBersih } from "@/lib/donasi";
import {
  buatOrderPayPal,
  nominalUsdSah,
  paypalConfig,
  PAYPAL_MAKS_USD,
  PAYPAL_MIN_USD,
} from "@/lib/paypal-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "paypal-orders", 10)) return tooMany();
  const cfg = paypalConfig();
  if (!cfg) return serverError("Donasi PayPal belum aktif.");
  const body = await readJson(req);
  if (!body) return badRequest("Permintaan tidak valid.");
  const nominal = nominalUsdSah(body.nominalUsd);
  if (nominal === null) {
    return badRequest(
      `Nominal dukungan PayPal harus antara US$${PAYPAL_MIN_USD} dan US$${PAYPAL_MAKS_USD.toLocaleString("en-US")}.`
    );
  }
  const nama = namaDonaturBersih(body.nama);
  const program =
    typeof body.program === "string"
      ? body.program.replace(/[()<>]/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 60)
      : "";
  try {
    const orderId = await buatOrderPayPal(cfg, nominal, nama, program);
    return NextResponse.json({ ok: true, orderId });
  } catch (e) {
    return serverError(e instanceof Error ? e.message : undefined);
  }
}
