// POST /api/seller/pesanan { id, status } — hanya pesanan toko sendiri.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";

const STATUS = ["pending", "diproses", "selesai", "dibatalkan"];

export async function POST(req: NextRequest) {
  const tokoId = tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const id = parseUuid(body?.id);
  const status = typeof body?.status === "string" ? body.status : "";
  if (!id || !STATUS.includes(status)) return badRequest("Pesanan atau status tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const { error } = await getSupabaseAdmin().from("orders_marketplace")
      .update({ status }).eq("id", id).eq("toko_id", tokoId);
    if (error) return serverError();
    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}
