// POST /api/paypal/orders/[id]/capture — server menyelesaikan order
// yang sudah disetujui donatur di popup PayPal, lalu mencatat capture
// COMPLETED ke buku kas Transparansi (dedupe per capture ID, jalur
// yang sama dengan webhook).
import { NextRequest, NextResponse } from "next/server";
import { rateLimited, tooMany, badRequest, serverError } from "@/lib/api-guard";
import {
  captureOrderPayPal,
  captureSelesaiDariOrder,
  catatCapturePayPal,
  konteksDariOrder,
  orderPayPalDariCiburial,
  paypalConfig,
} from "@/lib/paypal-server";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (rateLimited(req, "paypal-capture", 20)) return tooMany();
  const cfg = paypalConfig();
  if (!cfg) return serverError("Donasi PayPal belum aktif.");
  const { id } = await params;
  if (!/^[A-Za-z0-9-]{5,64}$/.test(id || "")) return badRequest("Order PayPal tidak valid.");
  try {
    const order = await captureOrderPayPal(cfg, id);
    const capture = captureSelesaiDariOrder(order);
    if (!capture) {
      // PENDING (tinjauan PayPal/eCheck): belum uang masuk, jangan
      // dicatat. Webhook PAYMENT.CAPTURE.COMPLETED mencatatnya nanti.
      return NextResponse.json({
        ok: true,
        status: "pending",
        pesan:
          "Pembayaran PayPal sedang ditinjau PayPal. Donasi tercatat otomatis di Transparansi sesudah PayPal menyelesaikannya.",
      });
    }
    const konteks = konteksDariOrder(order);
    if (!orderPayPalDariCiburial(konteks)) return badRequest("Order PayPal ini bukan donasi Ciburial.");
    const hasil = await catatCapturePayPal(capture, konteks);
    return NextResponse.json({
      ok: true,
      status: "selesai",
      jumlahIdrPerkiraan: hasil.jumlahIdr,
      bersihUsd: hasil.bersihUsd,
    });
  } catch (e) {
    console.error("PayPal capture route:", e instanceof Error ? e.message : e);
    return serverError(
      e instanceof Error && e.message.includes("Kurs")
        ? "Pembayaran diterima PayPal, pencatatan Transparansi menyusul otomatis."
        : e instanceof Error
          ? e.message
          : undefined
    );
  }
}
