// POST /api/pesanan/review { order_id, no_wa, reviews: [{produk_id, rating, komentar}] }
// Ulasan hanya diterima dengan bukti beli: pesanan SELESAI yang nomor
// pesanan + nomor WhatsApp-nya cocok, dan produknya benar ada di pesanan
// itu. Nama pengulas diambil dari pesanan, bukan isian bebas klien.
// Setiap insert dicek errornya; sukses hanya dilaporkan untuk yang
// benar-benar tersimpan (duplikat dilaporkan sebagai sudah diulas).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";
import { teks, varianWa, parseItems, kolomBelumAda } from "../_pesanan";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-review", 10)) return tooMany();
  const body = await readJson(req);
  const orderId = teks(body?.order_id, 40).toUpperCase();
  const varian = varianWa(body?.no_wa);
  if (!orderId || varian.length === 0 || varian[0].length < 10) {
    return badRequest("Masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.");
  }
  const mentah = Array.isArray(body?.reviews) ? body.reviews : [];
  const ulasan: { produk_id: string; rating: number; komentar: string }[] = [];
  for (const r of mentah) {
    const o = (r ?? {}) as Record<string, unknown>;
    const produkId = parseUuid(o.produk_id);
    const rating = Math.floor(Number(o.rating));
    if (!produkId || !(rating >= 1 && rating <= 5)) return badRequest("Ulasan tidak valid.");
    ulasan.push({ produk_id: produkId, rating, komentar: teks(o.komentar, 1000) });
  }
  if (ulasan.length === 0 || ulasan.length > 50) return badRequest("Ulasan tidak valid.");

  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: order, error } = await db
      .from("orders_marketplace")
      .select("order_id, status, items, nama_pembeli, pembeli_id")
      .eq("order_id", orderId)
      .in("no_wa", varian)
      .limit(1)
      .maybeSingle();
    if (error) return serverError();
    if (!order) {
      return NextResponse.json(
        { ok: false, error: "Pesanan tidak ditemukan atau nomor WhatsApp tidak cocok." },
        { status: 404 }
      );
    }
    if (order.status !== "selesai") {
      return badRequest("Ulasan hanya bisa diberikan setelah pesanan selesai.");
    }
    const produkDiPesanan = new Set(parseItems(order.items).map((it) => it.id));
    if (ulasan.some((u) => !produkDiPesanan.has(u.produk_id))) {
      return badRequest("Ada produk yang tidak termasuk dalam pesanan ini.");
    }

    let tersimpan = 0;
    const gagal: { produk_id: string; alasan: string }[] = [];
    for (const u of ulasan) {
      const lengkap = {
        produk_id: u.produk_id,
        order_id: order.order_id,
        pembeli_id: order.pembeli_id ?? null,
        nama: order.nama_pembeli,
        rating: u.rating,
        komentar: u.komentar,
      };
      let { error: insertError } = await db.from("reviews").insert(lengkap);
      if (insertError && kolomBelumAda(insertError)) {
        // Skema reviews live belum tentu punya order_id/pembeli_id/nama
        // sekaligus; coba bentuk minimal yang pernah dipakai UI lama.
        ({ error: insertError } = await db.from("reviews").insert({
          produk_id: u.produk_id,
          nama: order.nama_pembeli,
          rating: u.rating,
          komentar: u.komentar,
        }));
      }
      if (!insertError) tersimpan++;
      else if (insertError.code === "23505") {
        gagal.push({ produk_id: u.produk_id, alasan: "Produk ini sudah pernah diulas dari pesanan ini." });
      } else {
        gagal.push({ produk_id: u.produk_id, alasan: "Ulasan gagal disimpan. Coba lagi nanti." });
      }
    }
    if (tersimpan === 0) {
      return NextResponse.json(
        { ok: false, error: gagal[0]?.alasan ?? "Ulasan gagal disimpan.", tersimpan, gagal },
        { status: 409 }
      );
    }
    return NextResponse.json({ ok: true, tersimpan, gagal });
  } catch {
    return serverError();
  }
}
