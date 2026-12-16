// POST /api/pesanan/cari { order_id, no_wa } — lacak satu pesanan.
// Wajib DUA bukti yang cocok: nomor pesanan DAN nomor WhatsApp pembeli.
// Nomor WA saja (atau nomor pesanan saja) tidak cukup, supaya orang lain
// tidak bisa mengintip pesanan hanya dari salah satunya.
// Balasan minimal: tanpa alamat, tanpa no WA, tanpa pembeli_id/toko_id.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import { teks, varianWa, parseItems, kolomBelumAda } from "../_pesanan";
import { sinkronPesanan } from "@/lib/midtrans-sync-server";

// no_resi belum ada di skema live; menyertakannya membuat cek
// pesanan selalu 500 (16 Des 2026). Lihat supabase/pesanan-no-resi.sql.
const KOLOM =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, metode_kirim, metode_bayar, nama_pembeli, ekspedisi, estimasi_kirim";
const KOLOM_DASAR =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, metode_kirim, metode_bayar, nama_pembeli";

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
    const ambil = (kolom: string) => db
      .from("orders_marketplace")
      .select(kolom)
      .eq("order_id", orderId)
      .in("no_wa", varian)
      .limit(1)
      .maybeSingle();
    let hasil: any = await ambil(KOLOM);
    if (hasil.error && kolomBelumAda(hasil.error)) hasil = await ambil(KOLOM_DASAR);
    if (!hasil.error && hasil.data?.status === "pending") {
      await sinkronPesanan(db, orderId).catch(() => null);
      hasil = await ambil(KOLOM);
      if (hasil.error && kolomBelumAda(hasil.error)) hasil = await ambil(KOLOM_DASAR);
    }
    const { data, error } = hasil;
    if (error) return serverError();
    // Tidak ditemukan dan WA tidak cocok dibalas sama persis.
    const order = data ? { no_resi: null, ...data, items: parseItems(data.items) } : null;
    return NextResponse.json({ ok: true, order, orders: order ? [order] : [] });
  } catch {
    return serverError();
  }
}
