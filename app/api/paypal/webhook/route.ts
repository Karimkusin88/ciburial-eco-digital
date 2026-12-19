// POST /api/paypal/webhook — notifikasi PayPal, diverifikasi ke API
// PayPal (verify-webhook-signature) sebelum mengubah apa pun.
// PAYMENT.CAPTURE.COMPLETED dicatat ke buku kas (dedupe per capture ID,
// sama dengan jalur capture); refund/reversal membalik catatannya.
import { NextResponse } from "next/server";
import {
  ambilOrderPayPal,
  balikCapturePayPal,
  catatCapturePayPal,
  konteksDariOrder,
  orderPayPalDariCiburial,
  paypalConfig,
  webhookPayPalSah,
} from "@/lib/paypal-server";

export async function POST(req: Request) {
  const cfg = paypalConfig();
  if (!cfg) return NextResponse.json({ error: "PayPal belum aktif" }, { status: 503 });
  if (!cfg.webhookId) {
    // 503 supaya PayPal mengirim ulang sesudah PAYPAL_WEBHOOK_ID diisi;
    // jalur capture tetap mencatat donasi yang selesai di browser.
    console.error("PayPal Webhook: PAYPAL_WEBHOOK_ID belum dikonfigurasi");
    return NextResponse.json({ error: "Webhook ID belum dikonfigurasi" }, { status: 503 });
  }
  const event: any = await req.json().catch(() => null);
  if (!event?.event_type || !event?.resource) {
    return NextResponse.json({ error: "Payload tidak lengkap" }, { status: 400 });
  }
  try {
    const sah = await webhookPayPalSah(cfg, req.headers, event);
    if (!sah) {
      console.warn("PayPal Webhook: signature tidak sah");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
      const capture = event.resource;
      if (capture?.status !== "COMPLETED") return NextResponse.json({ status: "success" });
      // Nama donatur/program ada di order, bukan di capture.
      let konteks: ReturnType<typeof konteksDariOrder> | null = null;
      const orderId = capture?.supplementary_data?.related_ids?.order_id;
      if (typeof orderId === "string" && orderId) {
        const order = await ambilOrderPayPal(cfg, orderId).catch(() => null);
        if (order) konteks = konteksDariOrder(order);
      }
      if (!konteks || !orderPayPalDariCiburial(konteks)) {
        console.warn("PayPal Webhook: capture bukan order donasi Ciburial, diabaikan");
        return NextResponse.json({ status: "success" });
      }
      await catatCapturePayPal(capture, konteks);
      return NextResponse.json({ status: "success" });
    }

    if (
      event.event_type === "PAYMENT.CAPTURE.REFUNDED" ||
      event.event_type === "PAYMENT.CAPTURE.REVERSED"
    ) {
      await balikCapturePayPal(event.resource);
      return NextResponse.json({ status: "success" });
    }

    return NextResponse.json({ status: "success" });
  } catch (e) {
    // 500 agar PayPal mengirim ulang (mis. kurs sesaat tidak tersedia).
    console.error("PayPal Webhook error:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Gagal memproses webhook" }, { status: 500 });
  }
}
