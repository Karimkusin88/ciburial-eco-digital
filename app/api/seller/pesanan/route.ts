// POST /api/seller/pesanan { id, status?, no_resi? } — ubah status
// pesanan toko sendiri dan/atau isi nomor resi pengiriman.
// Kosakata status satu: pending/dibayar/diproses/dikirim/selesai/dibatalkan.
// "dikirim" = Sedang dikirim (pengiriman) / Siap diambil (ambil di pos).
// Penjual tidak bisa menetapkan "dibayar" (hanya webhook Midtrans) dan
// tidak bisa memproses pesanan yang belum dibayar. Transisi sah:
//   pending -> dibatalkan
//   dibayar -> diproses | dibatalkan
//   diproses -> dikirim
//   dikirim -> selesai
//   selesai/dibatalkan: akhir, tidak bisa diubah lagi.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";
import { STATUS_PESANAN, parseItems, lepasStokPesanan, kolomBelumAda } from "../../pesanan/_pesanan";
import { notifStatusPesanan } from "@/lib/wa-server";
import { balikKomisiMarketplace } from "@/lib/komisi-server";

const TRANSISI: Record<string, string[]> = {
  pending: ["dibatalkan"],
  dibayar: ["diproses", "dibatalkan"],
  diproses: ["dikirim"],
  dikirim: ["selesai"],
  selesai: [],
  dibatalkan: [],
};

export async function POST(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const id = parseUuid(body?.id);
  const status = typeof body?.status === "string" ? body.status : "";
  const noResi =
    typeof body?.no_resi === "string" ? body.no_resi.trim().slice(0, 60) : null;
  if (!id || (!status && noResi === null)) {
    return badRequest("Pesanan atau status tidak valid.");
  }
  if (status && !(STATUS_PESANAN as readonly string[]).includes(status)) {
    return badRequest("Pesanan atau status tidak valid.");
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    let cari: any = await db
      .from("orders_marketplace")
      .select("id, status, items, order_id, no_wa, no_resi, ekspedisi, metode_kirim, total_harga")
      .eq("id", id)
      .eq("toko_id", tokoId)
      .limit(1)
      .maybeSingle();
    if (cari.error && kolomBelumAda(cari.error)) {
      cari = await db
        .from("orders_marketplace")
        .select("id, status, items, order_id, no_wa, metode_kirim, total_harga")
        .eq("id", id)
        .eq("toko_id", tokoId)
        .limit(1)
        .maybeSingle();
    }
    const { data: order, error: cariError } = cari;
    if (cariError) return serverError();
    if (!order) {
      return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan di toko ini." }, { status: 404 });
    }
    if (status && !(TRANSISI[order.status as string] ?? []).includes(status)) {
      return badRequest(
        order.status === "pending" && status === "diproses"
          ? "Pesanan belum dibayar, belum bisa diproses."
          : `Status ${order.status} tidak bisa diubah menjadi ${status}.`
      );
    }
    const patch: Record<string, unknown> = {};
    if (status) patch.status = status;
    if (noResi !== null) patch.no_resi = noResi || null;
    let resiTersimpan = noResi === null;
    let { data: diubah, error } = await db
      .from("orders_marketplace")
      .update(patch)
      .eq("id", id)
      .eq("toko_id", tokoId)
      .eq("status", order.status)
      .select("id");
    if (error && kolomBelumAda(error) && "no_resi" in patch) {
      // Kolom no_resi belum ada di skema live
      // (supabase/pesanan-no-resi.sql): status tetap disimpan,
      // resi saja yang belum bisa.
      if (!status) {
        return serverError("Nomor resi belum bisa disimpan, kolomnya belum aktif di database.");
      }
      const { no_resi: _buang, ...patchTanpaResi } = patch;
      ({ data: diubah, error } = await db
        .from("orders_marketplace")
        .update(patchTanpaResi)
        .eq("id", id)
        .eq("toko_id", tokoId)
        .eq("status", order.status)
        .select("id"));
    }
    if (!error && "no_resi" in patch) resiTersimpan = true;
    if (error) return serverError();
    if (!diubah || diubah.length === 0) {
      return badRequest("Status pesanan baru saja berubah. Muat ulang lalu coba lagi.");
    }
    // Dibatalkan penjual: stok yang dipesan saat checkout kembali.
    if (status === "dibatalkan") {
      await lepasStokPesanan(db, parseItems(order.items));
      // Pesanan yang sudah dibayar komisinya sudah masuk kas kampung;
      // penjualan batal berarti komisi itu dibalik keluar lagi supaya
      // Transparansi tidak mencatat pendapatan dari penjualan batal.
      // Uang pembeli sendiri kembali lewat refund Midtrans oleh admin.
      if (order.status === "dibayar") {
        try {
          await balikKomisiMarketplace(
            db,
            order.order_id,
            Number(order.total_harga) || 0,
            tokoId
          );
        } catch (e) {
          console.error(
            `Pembalikan komisi ${order.order_id} gagal, perlu dicatat manual:`,
            e instanceof Error ? e.message : e
          );
        }
      }
    }
    // Kabari pembeli lewat WA tiap status/resi berubah (best effort).
    const resiBaru = noResi !== null && resiTersimpan ? noResi || null : order.no_resi ?? null;
    if (order.no_wa && (status || resiBaru !== (order.no_resi ?? null))) {
      await notifStatusPesanan({
        order_id: order.order_id,
        no_wa: order.no_wa,
        status: status || order.status,
        no_resi: resiBaru,
        ekspedisi: order.ekspedisi ?? null,
        metode_kirim: order.metode_kirim ?? null,
      });
    }
    return NextResponse.json({ ok: true, status: status || order.status, no_resi: noResi });
  } catch {
    return serverError();
  }
}
