// POST /api/seller/pesanan { id, status } — ubah status pesanan toko sendiri.
// Kosakata status satu: pending/dibayar/diproses/selesai/dibatalkan.
// Penjual tidak bisa menetapkan "dibayar" (hanya webhook Midtrans) dan
// tidak bisa memproses pesanan yang belum dibayar. Transisi sah:
//   pending -> dibatalkan
//   dibayar -> diproses | dibatalkan
//   diproses -> selesai
//   selesai/dibatalkan: akhir, tidak bisa diubah lagi.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";
import { STATUS_PESANAN } from "../../pesanan/_pesanan";

const TRANSISI: Record<string, string[]> = {
  pending: ["dibatalkan"],
  dibayar: ["diproses", "dibatalkan"],
  diproses: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export async function POST(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const id = parseUuid(body?.id);
  const status = typeof body?.status === "string" ? body.status : "";
  if (!id || !(STATUS_PESANAN as readonly string[]).includes(status)) {
    return badRequest("Pesanan atau status tidak valid.");
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: order, error: cariError } = await db
      .from("orders_marketplace")
      .select("id, status")
      .eq("id", id)
      .eq("toko_id", tokoId)
      .limit(1)
      .maybeSingle();
    if (cariError) return serverError();
    if (!order) {
      return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan di toko ini." }, { status: 404 });
    }
    if (!(TRANSISI[order.status as string] ?? []).includes(status)) {
      return badRequest(
        order.status === "pending" && status === "diproses"
          ? "Pesanan belum dibayar, belum bisa diproses."
          : `Status ${order.status} tidak bisa diubah menjadi ${status}.`
      );
    }
    const { data: diubah, error } = await db
      .from("orders_marketplace")
      .update({ status })
      .eq("id", id)
      .eq("toko_id", tokoId)
      .eq("status", order.status)
      .select("id");
    if (error) return serverError();
    if (!diubah || diubah.length === 0) {
      return badRequest("Status pesanan baru saja berubah. Muat ulang lalu coba lagi.");
    }
    return NextResponse.json({ ok: true, status });
  } catch {
    return serverError();
  }
}
