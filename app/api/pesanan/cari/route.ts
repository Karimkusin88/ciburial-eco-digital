// POST /api/pesanan/cari { order_id, no_wa } — lacak satu pesanan.
// Wajib DUA bukti yang cocok: nomor pesanan DAN nomor WhatsApp pembeli.
// Nomor WA saja (atau nomor pesanan saja) tidak cukup, supaya orang lain
// tidak bisa mengintip pesanan hanya dari salah satunya.
// Balasan minimal: tanpa alamat, tanpa no WA, tanpa pembeli_id/toko_id.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import { teks, varianWa, parseItems, kolomBelumAda } from "../_pesanan";

const KOLOM =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, no_resi, metode_kirim, metode_bayar, nama_pembeli";
const KOLOM_LENGKAP = `${KOLOM}, ekspedisi, estimasi_kirim`;

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-cari", 20)) return tooMany();
  const body = await readJson(req);
  const orderId = teks(body?.order_id, 40).toUpperCase();
  const varian = varianWa(body?.no_wa);
  if (!orderId || varian.length === 0 || varian[0].length < 10) {
    return badRequest("Masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.");
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    let hasil: any = await db
      .from("orders_marketplace")
      .select(KOLOM_LENGKAP)
      .eq("order_id", orderId)
      .in("no_wa", varian)
      .limit(1)
      .maybeSingle();
    if (hasil.error && kolomBelumAda(hasil.error)) {
      hasil = await db
        .from("orders_marketplace")
        .select(KOLOM)
        .eq("order_id", orderId)
        .in("no_wa", varian)
        .limit(1)
        .maybeSingle();
    }
    const { data, error } = hasil;
    if (error) return serverError();
    // Tidak ditemukan dan WA tidak cocok dibalas sama persis.
    const order = data ? { ...data, items: parseItems(data.items) } : null;
    return NextResponse.json({ ok: true, order, orders: order ? [order] : [] });
  } catch {
    return serverError();
  }
}
