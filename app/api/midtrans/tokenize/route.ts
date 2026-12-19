// POST /api/midtrans/tokenize — token Snap Midtrans, hanya untuk konteks sah:
//  - { jenis: "pesanan", order_id } : pesanan marketplace yang SUDAH tersimpan
//    dan masih "pending". Nominal, item, dan pembeli diambil dari pesanan di
//    DB; klien tidak bisa menentukan gross_amount sendiri.
//  - { jenis: "donasi", gross_amount, program? } : donasi kampung dengan
//    nominal wajar (Rp1.000–Rp50.000.000); order_id dibuat server.
// Pemanggil lama donasi ({ order_id: "DONASI-…", gross_amount }) tetap
// diterima sebagai donasi, tetapi order_id klien diabaikan.
// Rate limit sederhana per IP.
import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import { kanalBayar, TOTAL_BAYAR_MINIMUM, teks, parseItems, normalisasiWa } from "../../pesanan/_pesanan";
import { pembeliDariRequest } from "@/lib/pembeli-server";
import { namaDonaturBersih } from "@/lib/donasi";
import { sinkronPesanan } from "@/lib/midtrans-sync-server";
import { BATAS_BAYAR_MENIT, sisaBayarMs } from "@/lib/batas-bayar";
import { ambilPengaturanZakat, statusZakatByNfc, tahunIniWib } from "@/lib/zakat-server";
import { parseNfcId } from "@/lib/api-guard";

const DONASI_MIN = 1_000;
const DONASI_MAKS = 50_000_000;

interface SnapPayload {
  transaction_details: { order_id: string; gross_amount: number };
  customer_details?: { first_name: string; phone?: string };
  item_details: { id: string; price: number; quantity: number; name: string }[];
  enabled_payments?: string[];
  expiry?: { unit: string; duration: number };
  custom_field1?: string;
  custom_field2?: string;
}

async function mintaToken(payload: SnapPayload) {
  const secret = process.env.MIDTRANS_SERVER_KEY;
  if (!secret) return null;
  const isProd = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true";
  const apiUrl = isProd
    ? "https://app.midtrans.com/snap/v1/transactions"
    : "https://app.sandbox.midtrans.com/snap/v1/transactions";
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(secret + ":").toString("base64")}`,
    },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.token) {
    console.error("Midtrans tokenize gagal:", response.status, data?.error_messages ?? "");
    return null;
  }
  return data as { token: string; redirect_url?: string };
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "midtrans-tokenize", 10)) return tooMany();
  const body = await readJson(req);
  if (!body) return badRequest("Permintaan tidak valid.");
  if (!process.env.MIDTRANS_SERVER_KEY) return serverError("Pembayaran online belum aktif.");

  const jenisMentah = teks(body.jenis, 20);
  const orderIdKlien = teks(body.order_id, 40).toUpperCase();
  const jenis =
    jenisMentah === "pesanan" || jenisMentah === "donasi" || jenisMentah === "zakat"
      ? jenisMentah
      : orderIdKlien.startsWith("MKT-")
        ? "pesanan"
        : "donasi";

  try {
    if (jenis === "pesanan") {
      if (!orderIdKlien.startsWith("MKT-")) return badRequest("Nomor pesanan tidak valid.");
      if (!isServiceRoleReady()) return serverError();
      const { data: order, error } = await getSupabaseAdmin()
        .from("orders_marketplace")
        .select("order_id, status, nama_pembeli, no_wa, metode_bayar, metode_kirim, items, ongkos_kirim, total_bayar, created_at")
        .eq("order_id", orderIdKlien)
        .limit(1)
        .maybeSingle();
      if (error) return serverError();
      // Dua bukti: order_id + nomor WA pesanan, atau sesi pembeli
      // terverifikasi OTP untuk nomor yang sama. Balasan sama untuk
      // pesanan tidak ada / bukti salah agar tidak jadi oracle.
      const waBukti = normalisasiWa(body.no_wa);
      const waSesi = pembeliDariRequest(req) ?? "";
      const waOrder = normalisasiWa(order?.no_wa);
      if (!order || !(waOrder && (waBukti === waOrder || waSesi === waOrder))) {
        return NextResponse.json({ ok: false, error: "Pesanan tidak ditemukan." }, { status: 404 });
      }
      if (order.status !== "pending") {
        return badRequest("Pesanan ini sudah tidak menunggu pembayaran.");
      }
      // Batas bayar 60 menit sejak pesanan dibuat: lewat batas,
      // sinkronkan dulu (mungkin sudah lunas di Midtrans), kalau
      // belum lunas pesanan batal otomatis dan tidak bisa dibayar lagi.
      const sisaMs = sisaBayarMs(String(order.created_at ?? ""));
      if (sisaMs <= 0) {
        const statusAkhir = await sinkronPesanan(getSupabaseAdmin(), order.order_id)
          .catch(() => null);
        return badRequest(
          statusAkhir === "dibayar"
            ? "Pesanan ini sudah dibayar."
            : `Batas pembayaran ${BATAS_BAYAR_MENIT} menit sudah lewat, pesanan dibatalkan otomatis. Buat pesanan baru bila masih ingin membeli.`
        );
      }
      const gross = Math.round(Number(order.total_bayar));
      if (!(gross > 0)) return serverError();
      if (gross < TOTAL_BAYAR_MINIMUM) {
        return badRequest(
          `Total pesanan Rp${gross.toLocaleString("id-ID")} di bawah minimum pembayaran online Rp${TOTAL_BAYAR_MINIMUM.toLocaleString("id-ID")}. Tambah barang atau pilih pengiriman berbayar, lalu buat pesanan baru.`
        );
      }

      const itemDetails = parseItems(order.items).map((it) => ({
        id: it.id.slice(0, 50),
        price: it.harga,
        quantity: it.qty,
        name: it.nama.slice(0, 50),
      }));
      const ongkir = Math.round(Number(order.ongkos_kirim) || 0);
      if (ongkir > 0) {
        itemDetails.push({ id: "ONGKIR", price: ongkir, quantity: 1, name: "Ongkos Kirim" });
      }
      // Jumlah item harus persis gross_amount; bila snapshot lama tidak
      // cocok, kirim satu baris total saja daripada ditolak Midtrans.
      const jumlahItem = itemDetails.reduce((s, it) => s + it.price * it.quantity, 0);
      const itemsFinal =
        jumlahItem === gross
          ? itemDetails
          : [{ id: order.order_id.slice(0, 50), price: gross, quantity: 1, name: "Pesanan Ciburial Marketplace" }];

      const hasil = await mintaToken({
        transaction_details: { order_id: order.order_id, gross_amount: gross },
        customer_details: {
          first_name: teks(order.nama_pembeli, 50) || "Pembeli",
        },
        item_details: itemsFinal,
        enabled_payments: kanalBayar(teks(order.metode_bayar, 40), gross),
        // Popup Snap ikut kedaluwarsa tepat di batas bayar pesanan.
        expiry: { unit: "minutes", duration: Math.max(1, Math.ceil(sisaMs / 60_000)) },
      });
      if (!hasil) return serverError("Gagal memulai pembayaran. Coba lagi nanti.");
      return NextResponse.json({ ok: true, token: hasil.token, redirect_url: hasil.redirect_url, order_id: order.order_id });
    }

    if (jenis === "zakat") {
      // Zakat online TERPISAH tegas dari Dukung Ciburial: order ZAKAT-
      // dicatat di pembayaran_zakat_online, webhook memasukkannya ke
      // zakat_fitrah/zakat_mal, tidak pernah ke kas dukungan.
      if (!isServiceRoleReady()) return serverError();
      const db = getSupabaseAdmin();
      const jenisZakat = ["fitrah", "mal", "profesi", "perdagangan", "fidyah", "kafarat", "infaq"].includes(teks(body.jenis_zakat, 20))
        ? teks(body.jenis_zakat, 20) : "fitrah";
      const nama = namaDonaturBersih(body.nama) || "Hamba Allah";
      const noWa = teks(body.no_wa, 20).replace(/[^0-9+]/g, "");
      let kkId: string | null = null;
      let jiwa = Math.max(1, Math.min(50, Math.round(Number(body.jumlah_jiwa)) || 1));
      let gross = Math.round(Number(body.gross_amount));
      const nfcId = parseNfcId(body.nfc_id);
      if (nfcId) {
        const status = await statusZakatByNfc(db, nfcId);
        if (status) {
          kkId = status.kk_id;
          jiwa = status.jiwa;
          if (jenisZakat === "fitrah") {
            if (status.lunas) return badRequest("Zakat fitrah keluarga ini sudah lunas tahun ini.");
            gross = Math.ceil(status.kekuranganUang);
          }
        }
      }
      if (jenisZakat === "fitrah" && !kkId) {
        const p = await ambilPengaturanZakat(db);
        gross = jiwa * p.kewajibanUangPerJiwa;
      }
      if (!Number.isFinite(gross) || gross < 1000 || gross > 500000000) {
        return badRequest("Nominal zakat tidak valid (minimal Rp1.000).");
      }
      const orderId = `ZAKAT-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`;
      const { error: simpanError } = await db.from("pembayaran_zakat_online").insert({
        order_id: orderId, kk_id: kkId, nama, no_wa: noWa || null,
        tahun: tahunIniWib(), jenis: jenisZakat, nominal: gross, jumlah_jiwa: jiwa,
      });
      if (simpanError) {
        return serverError("Pembayaran zakat online belum aktif. Jalankan supabase/zakat-lengkap.sql dulu.");
      }
      const hasil = await mintaToken({
        transaction_details: { order_id: orderId, gross_amount: gross },
        customer_details: { first_name: nama.slice(0, 50), phone: noWa || undefined },
        item_details: [{ id: "zakat", price: gross, quantity: 1, name: `Zakat ${jenisZakat} Ciburial`.slice(0, 50) }],
        enabled_payments: kanalBayar("qris", gross),
        custom_field1: "zakat",
        custom_field2: nama,
      });
      if (!hasil) {
        await db.from("pembayaran_zakat_online").update({ status: "gagal" }).eq("order_id", orderId);
        return serverError("Gagal memulai pembayaran zakat. Coba lagi nanti.");
      }
      return NextResponse.json({ ok: true, token: hasil.token, redirect_url: hasil.redirect_url, order_id: orderId, gross_amount: gross });
    }

    // Donasi: nominal dari klien memang inti donasi, tetapi dibatasi wajar
    // dan order_id + item dibuat server.
    const gross = Math.round(Number(body.gross_amount));
    if (!Number.isFinite(gross) || gross < DONASI_MIN || gross > DONASI_MAKS) {
      return badRequest(`Nominal dukungan harus antara Rp${DONASI_MIN.toLocaleString("id-ID")} dan Rp${DONASI_MAKS.toLocaleString("id-ID")}.`);
    }
    const program = teks(body.program, 100);
    // Nama donatur dari form, diteruskan ke webhook lewat custom_field2
    // supaya tercatat di buku kas. Kosong = anonim ("Hamba Allah").
    const nama = namaDonaturBersih(body.nama);
    const orderId = `DONASI-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`;
    const hasil = await mintaToken({
      transaction_details: { order_id: orderId, gross_amount: gross },
      customer_details: { first_name: (nama || "Hamba Allah").slice(0, 50) },
      item_details: [
        { id: "donasi", price: gross, quantity: 1, name: program ? `Donasi ${program}`.slice(0, 50) : "Donasi Karang Taruna Ciburial" },
      ],
      ...(program ? { custom_field1: program } : {}),
      ...(nama ? { custom_field2: nama } : {}),
    });
    if (!hasil) return serverError("Gagal memulai pembayaran. Coba lagi nanti.");
    return NextResponse.json({ ok: true, token: hasil.token, redirect_url: hasil.redirect_url, order_id: orderId });
  } catch {
    return serverError();
  }
}
