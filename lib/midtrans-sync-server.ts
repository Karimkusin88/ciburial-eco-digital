// lib/midtrans-sync-server.ts — HANYA server. Rekonsiliasi status
// pesanan marketplace pending langsung ke Midtrans (GET status), dan
// pembatalan otomatis pesanan yang lewat batas bayar 60 menit.
//
// Kenapa ada: webhook bisa gagal/tidak sampai (kasus 16 Des 2026,
// kolom no_resi yang tidak ada membuat webhook error dan pesanan
// terbayar tetap "Menunggu bayar"). Jalur baca pesanan (admin, cek
// pesanan, riwayat, dashboard penjual) memanggil sinkronisasi ini
// untuk pesanan pending, jadi status selalu mengejar kebenaran
// Midtrans tanpa menunggu webhook. Semua perubahan dijaga status
// awal "pending" + dedupe komisi per order, jadi aman diulang dan
// tidak dobel dengan webhook.
import { parseItems, lepasStokPesanan, teks } from "@/app/api/pesanan/_pesanan";
import { catatKomisiMarketplace } from "@/lib/komisi-server";
import { notifStatusPesanan } from "@/lib/wa-server";
import { BATAS_BAYAR_MENIT } from "@/lib/batas-bayar";

if (typeof window !== "undefined") throw new Error("midtrans-sync-server hanya server.");

// Rem per pesanan supaya halaman yang dibuka berulang tidak
// menghujani API Midtrans; 15 detik cukup segar untuk pembeli.
const terakhirDicek = new Map<string, number>();

async function statusMidtrans(orderId: string): Promise<{
  transaction_status?: string;
  fraud_status?: string;
  gross_amount?: string;
  payment_type?: string;
} | null | "tidak-ada"> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) return null;
  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const host = isProd ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
  try {
    const res = await fetch(`${host}/v2/${encodeURIComponent(orderId)}/status`, {
      headers: {
        Accept: "application/json",
        Authorization: `Basic ${Buffer.from(serverKey + ":").toString("base64")}`,
      },
      signal: AbortSignal.timeout(6_000),
      cache: "no-store",
    });
    if (res.status === 404) return "tidak-ada";
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as never;
  } catch {
    return null;
  }
}

/**
 * Samakan satu pesanan pending dengan Midtrans.
 * - Lunas di Midtrans -> "dibayar" + komisi 5% masuk kas sekali.
 * - Batal/kedaluwarsa/ditolak di Midtrans -> "dibatalkan" + stok lepas.
 * - Masih pending di Midtrans tetapi lewat batas bayar 60 menit, atau
 *   transaksi tidak pernah ada di Midtrans dan sudah lewat batas ->
 *   "dibatalkan" + stok lepas (batas bayar ditegakkan server).
 * - API Midtrans tidak terjangkau -> tidak mengubah apa pun, dicoba
 *   lagi pada pembacaan berikutnya (tidak membatalkan buta).
 * Mengembalikan status akhir yang diketahui.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function sinkronPesanan(db: any, orderId: string): Promise<string | null> {
  const kini = Date.now();
  if (kini - (terakhirDicek.get(orderId) ?? 0) < 15_000) return null;
  terakhirDicek.set(orderId, kini);
  if (terakhirDicek.size > 500) terakhirDicek.clear();

  const { data: order, error } = await db
    .from("orders_marketplace")
    .select("order_id, status, total_bayar, total_harga, toko_id, items, no_wa, created_at")
    .eq("order_id", orderId)
    .limit(1)
    .maybeSingle();
  if (error || !order) return null;
  if (order.status !== "pending") return order.status as string;

  const dibuat = new Date(order.created_at as string).getTime();
  const lewatBatas =
    Number.isFinite(dibuat) && kini - dibuat > BATAS_BAYAR_MENIT * 60_000;

  const st = await statusMidtrans(orderId);
  if (st === null) return "pending"; // Midtrans tak terjangkau: jangan menebak.

  const statusTx = st === "tidak-ada" ? "" : teks(st.transaction_status, 30);
  const lunas =
    statusTx === "settlement" ||
    (statusTx === "capture" && st !== "tidak-ada" &&
      st.fraud_status !== "challenge" && st.fraud_status !== "deny");
  const batalMidtrans =
    statusTx === "expire" || statusTx === "cancel" || statusTx === "deny";

  if (lunas && st !== "tidak-ada") {
    const nominal = parseFloat(st.gross_amount ?? "");
    if (!Number.isFinite(nominal) || Math.abs(Number(order.total_bayar) - nominal) > 0.01) {
      console.error(
        `Sinkron Midtrans: nominal ${orderId} tidak cocok (Midtrans ${st.gross_amount}, pesanan ${order.total_bayar})`
      );
      return "pending";
    }
    const patch: Record<string, unknown> = { status: "dibayar" };
    const metode = teks(st.payment_type, 60);
    if (metode) patch.metode_bayar = metode;
    let { data: diubah, error: errUp } = await db
      .from("orders_marketplace").update(patch)
      .eq("order_id", orderId).eq("status", "pending").select("order_id");
    if (errUp && "metode_bayar" in patch) {
      ({ data: diubah, error: errUp } = await db
        .from("orders_marketplace").update({ status: "dibayar" })
        .eq("order_id", orderId).eq("status", "pending").select("order_id"));
    }
    if (errUp) throw errUp;
    if (diubah && diubah.length > 0) {
      await catatKomisiMarketplace(db, orderId, Number(order.total_harga) || 0, order.toko_id);
      if (order.no_wa) {
        await notifStatusPesanan({
          order_id: orderId, no_wa: order.no_wa, status: "dibayar",
        });
      }
    }
    return "dibayar";
  }

  if (batalMidtrans || lewatBatas) {
    const { data: diubah, error: errUp } = await db
      .from("orders_marketplace").update({ status: "dibatalkan" })
      .eq("order_id", orderId).eq("status", "pending").select("order_id");
    if (errUp) throw errUp;
    if (diubah && diubah.length > 0) {
      await lepasStokPesanan(db, parseItems(order.items));
      if (order.no_wa) {
        await notifStatusPesanan({
          order_id: orderId, no_wa: order.no_wa, status: "dibatalkan",
          kedaluwarsa: lewatBatas && !batalMidtrans,
        });
      }
    }
    return "dibatalkan";
  }

  return "pending";
}

/**
 * Sinkronkan pesanan pending terbaru (termasuk yang sudah lewat batas
 * bayar, supaya pesanan lama ikut batal otomatis). Dipanggil jalur
 * baca admin/penjual; best effort, kegagalan satu pesanan tidak
 * menggagalkan halaman.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function sinkronPesananPending(
  db: any,
  opsi: { tokoId?: string; maks?: number } = {}
): Promise<{ dicek: number; dibayar: number; dibatalkan: number }> {
  try {
    let q = db
      .from("orders_marketplace")
      .select("order_id")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(opsi.maks ?? 20);
    if (opsi.tokoId) q = q.eq("toko_id", opsi.tokoId);
    const { data, error } = await q;
    if (error || !data) return { dicek: 0, dibayar: 0, dibatalkan: 0 };
    const hasil = await Promise.all(
      (data as { order_id: string }[]).map((o) =>
        sinkronPesanan(db, o.order_id).catch((e) => {
          console.error(`Sinkron pesanan ${o.order_id} gagal:`, e instanceof Error ? e.message : e);
          return null;
        })
      )
    );
    return {
      dicek: hasil.length,
      dibayar: hasil.filter((s) => s === "dibayar").length,
      dibatalkan: hasil.filter((s) => s === "dibatalkan").length,
    };
  } catch (e) {
    console.error("Sinkron pesanan pending gagal:", e instanceof Error ? e.message : e);
    return { dicek: 0, dibayar: 0, dibatalkan: 0 };
  }
}
