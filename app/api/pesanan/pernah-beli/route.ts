// POST /api/pesanan/pernah-beli { pembeli_id, produk_id } -> { pernah }
// Hanya boolean; tidak ada data pesanan yang keluar. "Pernah beli" untuk
// keperluan ulasan artinya pesanan TERBAYAR (dibayar/diproses/dikirim/selesai)
// yang memuat produk itu — pesanan pending/dibatalkan tidak dihitung.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";
import { parseItems } from "../_pesanan";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pernah-beli", 30)) return tooMany();
  const body = await readJson(req);
  const pembeliId = parseUuid(body?.pembeli_id);
  const produkId = parseUuid(body?.produk_id);
  if (!pembeliId || !produkId) return badRequest("Data tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("orders_marketplace")
      .select("items")
      .eq("pembeli_id", pembeliId)
      .in("status", ["dibayar", "diproses", "dikirim", "selesai"])
      .limit(200);
    if (error) return serverError();
    const pernah = (data ?? []).some((o) => parseItems(o.items).some((it) => it.id === produkId));
    return NextResponse.json({ ok: true, pernah });
  } catch {
    return serverError();
  }
}
