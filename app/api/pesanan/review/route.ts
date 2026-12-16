// POST /api/pesanan/review { order_id, no_wa, reviews: [{produk_id, rating, komentar}] }
// Ulasan hanya diterima dengan bukti beli dari pembeli beneran:
// pesanan TERBAYAR (dibayar/diproses/dikirim/selesai) yang nomor pesanan +
// nomor WhatsApp-nya cocok, ATAU sesi riwayat pembelian (OTP WhatsApp)
// yang nomornya memiliki pesanan terbayar berisi produk itu. Sembarang
// orang tanpa bukti ditolak server. Satu pesanan satu ulasan per
// produk. Nama pengulas diambil dari pesanan, bukan isian bebas klien.
// Setiap insert dicek errornya; sukses hanya dilaporkan untuk yang
// benar-benar tersimpan (duplikat dilaporkan sebagai sudah diulas).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";
import { teks, varianWa, parseItems, kolomBelumAda } from "../_pesanan";
import { pembeliDariRequest, varianWaKanonis } from "@/lib/pembeli-server";

const STATUS_TERBAYAR = ["dibayar", "diproses", "dikirim", "selesai"];

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-review", 10)) return tooMany();
  const body = await readJson(req);
  const orderId = teks(body?.order_id, 40).toUpperCase();
  const varian = varianWa(body?.no_wa);
  const sesiWa = pembeliDariRequest(req);
  const buktiPasangan = Boolean(orderId) && varian.length > 0 && varian[0].length >= 10;
  if (!buktiPasangan && !sesiWa) {
    return badRequest("Ulasan hanya untuk pembeli: masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan, atau masuk dulu lewat riwayat pembelian.");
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
    let order: any = null;
    if (buktiPasangan) {
      const { data, error } = await db
        .from("orders_marketplace")
        .select("order_id, status, items, nama_pembeli, pembeli_id")
        .eq("order_id", orderId)
        .in("no_wa", varian)
        .limit(1)
        .maybeSingle();
      if (error) return serverError();
      order = data;
    } else if (sesiWa) {
      // Jalur sesi OTP riwayat pembelian: cari pesanan terbayar milik
      // nomor sesi yang memuat semua produk yang diulas.
      const { data, error } = await db
        .from("orders_marketplace")
        .select("order_id, status, items, nama_pembeli, pembeli_id")
        .in("no_wa", varianWaKanonis(sesiWa))
        .in("status", STATUS_TERBAYAR)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) return serverError();
      order = (data ?? []).find((o: any) => {
        const ids = new Set(parseItems(o.items).map((it) => it.id));
        return ulasan.every((u) => ids.has(u.produk_id));
      }) ?? null;
    }
    if (!order) {
      return NextResponse.json(
        { ok: false, error: "Bukti beli tidak ditemukan: pesanan terbayar untuk produk ini tidak ada atau nomor WhatsApp tidak cocok." },
        { status: 404 }
      );
    }
    if (!STATUS_TERBAYAR.includes(order.status)) {
      return badRequest("Ulasan hanya bisa diberikan setelah pesanan dibayar.");
    }
    const produkDiPesanan = new Set(parseItems(order.items).map((it) => it.id));
    if (ulasan.some((u) => !produkDiPesanan.has(u.produk_id))) {
      return badRequest("Ada produk yang tidak termasuk dalam pesanan ini.");
    }

    let tersimpan = 0;
    const gagal: { produk_id: string; alasan: string }[] = [];
    const sudahDiRequest = new Set<string>();
    for (const u of ulasan) {
      if (sudahDiRequest.has(u.produk_id)) {
        gagal.push({ produk_id: u.produk_id, alasan: "Produk ini sudah pernah diulas dari pesanan ini." });
        continue;
      }
      sudahDiRequest.add(u.produk_id);
      // Satu pesanan satu ulasan per produk, dicek server sebelum
      // insert (tidak hanya mengandalkan unique constraint database).
      const { data: lama, error: cekError } = await db
        .from("reviews")
        .select("id")
        .eq("order_id", order.order_id)
        .eq("produk_id", u.produk_id)
        .limit(1)
        .maybeSingle();
      if (!cekError && lama) {
        gagal.push({ produk_id: u.produk_id, alasan: "Produk ini sudah pernah diulas dari pesanan ini." });
        continue;
      }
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
