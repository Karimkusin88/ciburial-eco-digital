// GET /api/seller/data — toko + produk + pesanan milik penjual yang
// sedang login (cookie sesi). Pesanan hanya toko sendiri; pembeli hanya
// nama + no WA untuk keperluan konfirmasi pesanan penjual itu sendiri.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";

export async function GET(req: NextRequest) {
  const tokoId = tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const [{ data: toko }, { data: produk }, { data: pesanan }] = await Promise.all([
      db.from("toko").select("id, nama_toko, deskripsi, foto_toko, status").eq("id", tokoId).maybeSingle(),
      db.from("produk").select("*").eq("toko_id", tokoId).order("created_at", { ascending: false }),
      db.from("orders_marketplace")
        .select("id, status, created_at, total_harga, items, catatan, guest_name, guest_phone, pembeli(nama, no_wa)")
        .eq("toko_id", tokoId).order("created_at", { ascending: false }).limit(200),
    ]);
    if (!toko) return NextResponse.json({ ok: false, error: "Toko tidak ditemukan." }, { status: 404 });
    return NextResponse.json({ ok: true, toko, produk: produk ?? [], pesanan: pesanan ?? [] });
  } catch {
    return serverError();
  }
}
