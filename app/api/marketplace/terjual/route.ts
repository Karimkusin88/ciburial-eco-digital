// GET /api/marketplace/terjual — jumlah terjual per produk, dihitung
// server dari pesanan yang benar-benar terbayar (dibayar/diproses/
// dikirim/selesai). Pesanan pending/dibatalkan tidak dihitung, dan
// tidak ada angka karangan: produk tanpa pesanan terbayar = 0.
// Hanya agregat per produk yang dikirim ke publik, tanpa data pembeli.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { STATUS_TERBAYAR } from "@/lib/status-pesanan";
import { parseItems } from "../../pesanan/_pesanan";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "marketplace-terjual", 120)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const terjual: Record<string, number> = {};
    const halaman = 1000;
    for (let mulai = 0; ; mulai += halaman) {
      const { data, error } = await db
        .from("orders_marketplace")
        .select("items")
        .in("status", [...STATUS_TERBAYAR])
        .order("created_at", { ascending: true })
        .range(mulai, mulai + halaman - 1);
      if (error) return serverError();
      for (const order of data ?? []) {
        for (const item of parseItems(order.items)) {
          terjual[item.id] = (terjual[item.id] ?? 0) + item.qty;
        }
      }
      if (!data || data.length < halaman) break;
    }
    return NextResponse.json(
      { ok: true, terjual },
      { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } }
    );
  } catch {
    return serverError();
  }
}
