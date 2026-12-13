// POST /api/pesanan/buat — catat pesanan marketplace lewat server.
// Status pembayaran tetap klaim klien Midtrans Snap (verifikasi webhook
// Midtrans adalah pekerjaan terpisah); route ini memvalidasi bentuk data
// dan membatasi field yang bisa ditulis browser.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";

function teks(v: unknown, maks: number): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}
function angka(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 1_000_000_000 ? n : -1;
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-buat", 10)) return tooMany();
  const body = await readJson(req);
  const orderId = teks(body?.order_id, 40).toUpperCase();
  const nama = teks(body?.nama_pembeli, 120);
  const noWa = teks(body?.no_wa, 20).replace(/[^\d+]/g, "");
  const totalBayar = angka(body?.total_bayar);
  const status = body?.status === "dibayar" ? "dibayar" : "pending";
  if (!orderId || !nama || noWa.replace(/\D/g, "").length < 9 || totalBayar < 0) {
    return badRequest("Data pesanan tidak valid.");
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const { error } = await getSupabaseAdmin().from("orders_marketplace").insert({
      order_id: orderId,
      nama_pembeli: nama,
      no_wa: noWa,
      pembeli_id: parseUuid(body?.pembeli_id),
      toko_id: parseUuid(body?.toko_id),
      alamat: teks(body?.alamat, 500),
      catatan: teks(body?.catatan, 500),
      metode_kirim: teks(body?.metode_kirim, 40),
      metode_bayar: teks(body?.metode_bayar, 60),
      total_harga: Math.max(0, angka(body?.total_harga)),
      ongkos_kirim: Math.max(0, angka(body?.ongkos_kirim)),
      total_bayar: totalBayar,
      items: typeof body?.items === "string" ? body.items.slice(0, 10000) : JSON.stringify(body?.items ?? []),
      status,
    });
    if (error) return serverError();
    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}
