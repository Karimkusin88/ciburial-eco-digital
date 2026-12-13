// POST /api/pesanan/cari { order_id } atau { no_wa }
// Balasan minimal status pesanan: tanpa alamat, tanpa no WA, tanpa
// pembeli_id. Pencarian no WA harus cocok persis (bukan like sebagian).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";

const KOLOM = "id, order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, no_resi, metode_kirim, nama_pembeli";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-cari", 20)) return tooMany();
  const body = await readJson(req);
  const orderId = typeof body?.order_id === "string" ? body.order_id.trim().toUpperCase().slice(0, 40) : "";
  const noWaRaw = typeof body?.no_wa === "string" ? body.no_wa.replace(/\D/g, "") : "";
  if (!orderId && noWaRaw.length < 9) return badRequest("Order ID atau nomor WA tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    if (orderId) {
      const { data } = await db.from("orders_marketplace").select(KOLOM)
        .eq("order_id", orderId).limit(1).maybeSingle();
      return NextResponse.json({ ok: true, orders: data ? [data] : [] });
    }
    const alt = noWaRaw.startsWith("62") ? "0" + noWaRaw.slice(2)
      : noWaRaw.startsWith("0") ? "62" + noWaRaw.slice(1) : noWaRaw;
    const { data } = await db.from("orders_marketplace").select(KOLOM)
      .or(`no_wa.eq.${noWaRaw},no_wa.eq.${alt}`)
      .order("created_at", { ascending: false }).limit(20);
    return NextResponse.json({ ok: true, orders: data ?? [] });
  } catch {
    return serverError();
  }
}
