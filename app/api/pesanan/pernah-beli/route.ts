// POST /api/pesanan/pernah-beli { pembeli_id, produk_id } -> { pernah }
// Hanya boolean; tidak ada data pesanan yang keluar.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pernah-beli", 30)) return tooMany();
  const body = await readJson(req);
  const pembeliId = parseUuid(body?.pembeli_id);
  const produkId = parseUuid(body?.produk_id);
  if (!pembeliId || !produkId) return badRequest("Data tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const { data } = await getSupabaseAdmin().from("orders_marketplace")
      .select("id").eq("pembeli_id", pembeliId).ilike("items", `%${produkId}%`).limit(1);
    return NextResponse.json({ ok: true, pernah: Boolean(data && data.length > 0) });
  } catch {
    return serverError();
  }
}
