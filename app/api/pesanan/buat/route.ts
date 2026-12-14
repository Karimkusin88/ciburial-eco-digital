// POST /api/pesanan/buat — checkout marketplace server-side.
// Klien hanya mengirim pilihan produk (id + qty) dan data pembeli.
// Harga, ongkir, total, toko, nomor pesanan, dan status awal ("pending")
// ditentukan server dari tabel produk; klien tidak bisa menetapkan harga
// atau status "dibayar" (itu hanya webhook Midtrans terverifikasi).
// Satu checkout = satu toko; campuran antar-toko ditolak di sini juga.
//
// Kolom nama/WA pembeli kanonis: nama_pembeli + no_wa (dibaca admin,
// tracking, dan API seller). guest_name/guest_phone tidak dipakai lagi.
import { NextRequest, NextResponse } from "next/server";
import { randomInt } from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";
import { ONGKIR, METODE_BAYAR, teks, normalisasiWa, kolomBelumAda } from "../_pesanan";

const MAKS_JENIS = 50;
const MAKS_QTY = 100;
const MAKS_TOTAL = 1_000_000_000;

export async function POST(req: NextRequest) {
  if (rateLimited(req, "pesanan-buat", 10)) return tooMany();
  const body = await readJson(req);
  if (!body) return badRequest("Data pesanan tidak valid.");

  const nama = teks(body.nama_pembeli, 120);
  const noWa = normalisasiWa(body.no_wa);
  const metodeKirim = teks(body.metode_kirim, 40);
  const metodeBayar = teks(body.metode_bayar, 40);
  const alamat = teks(body.alamat, 500);
  const desa = teks(body.desa, 100);
  const kecamatan = teks(body.kecamatan, 100);
  const kodePos = teks(body.kode_pos, 10).replace(/\D/g, "");
  const catatan = teks(body.catatan, 500);

  if (!nama) return badRequest("Nama pembeli wajib diisi.");
  if (noWa.length < 10 || noWa.length > 15) return badRequest("Nomor WhatsApp tidak valid.");
  if (!(metodeKirim in ONGKIR)) return badRequest("Metode pengiriman tidak dikenal.");
  if (!(metodeBayar in METODE_BAYAR)) return badRequest("Metode pembayaran tidak dikenal.");
  if (metodeKirim !== "ambil_sendiri") {
    if (!alamat || !desa || !kecamatan) {
      return badRequest("Alamat, desa, dan kecamatan wajib diisi untuk pengiriman.");
    }
    if (kodePos.length !== 5) return badRequest("Kode pos harus 5 digit.");
  }

  // Pilihan produk dari klien: hanya id + qty (+ catatan per item).
  const mentah = Array.isArray(body.items) ? body.items : [];
  const pilihan = new Map<string, { qty: number; catatan: string }>();
  for (const it of mentah) {
    const o = (it ?? {}) as Record<string, unknown>;
    const id = parseUuid(o.id);
    const qty = Math.floor(Number(o.qty));
    if (!id || !Number.isFinite(qty) || qty < 1 || qty > MAKS_QTY) {
      return badRequest("Daftar produk tidak valid.");
    }
    const ada = pilihan.get(id);
    pilihan.set(id, {
      qty: Math.min(MAKS_QTY, (ada?.qty ?? 0) + qty),
      catatan: teks(o.catatan, 300) || ada?.catatan || "",
    });
  }
  if (pilihan.size === 0) return badRequest("Pesanan kosong: pilih minimal satu produk.");
  if (pilihan.size > MAKS_JENIS) return badRequest("Terlalu banyak jenis produk dalam satu pesanan.");

  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: produk, error: produkError } = await db
      .from("produk")
      .select("id, nama, harga, toko_id, aktif")
      .in("id", Array.from(pilihan.keys()));
    if (produkError) return serverError();
    if (!produk || produk.length !== pilihan.size) {
      return badRequest("Ada produk yang sudah tidak tersedia. Muat ulang halaman lalu coba lagi.");
    }

    // Satu checkout satu toko (produk tanpa toko = toko kampung).
    const tokoIds = new Set(produk.map((p) => (p.toko_id as string | null) ?? null));
    if (tokoIds.size > 1) {
      return badRequest(
        "Satu pesanan hanya bisa untuk satu toko. Pisahkan produk dari toko lain ke pesanan tersendiri."
      );
    }
    const tokoId = Array.from(tokoIds)[0];

    const items = produk.map((p) => {
      const harga = Math.round(Number(p.harga));
      const pilih = pilihan.get(p.id as string)!;
      return {
        id: p.id as string,
        nama: teks(p.nama, 120) || "Produk",
        harga,
        qty: pilih.qty,
        ...(pilih.catatan ? { catatan: pilih.catatan } : {}),
        aktif: p.aktif,
      };
    });
    if (items.some((it) => it.aktif === false)) {
      return badRequest("Ada produk yang sedang tidak dijual. Muat ulang halaman lalu coba lagi.");
    }
    if (items.some((it) => !(it.harga > 0))) return serverError();

    const totalHarga = items.reduce((s, it) => s + it.harga * it.qty, 0);
    const ongkosKirim = ONGKIR[metodeKirim];
    const totalBayar = totalHarga + ongkosKirim;
    if (totalBayar <= 0 || totalBayar > MAKS_TOTAL) return badRequest("Total pesanan tidak wajar.");

    const itemsSimpan = items.map(({ aktif: _aktif, ...it }) => it);
    const dasar: Record<string, unknown> = {
      nama_pembeli: nama,
      no_wa: noWa,
      pembeli_id: parseUuid(body.pembeli_id),
      toko_id: tokoId,
      alamat,
      catatan,
      metode_kirim: metodeKirim,
      metode_bayar: metodeBayar,
      total_harga: totalHarga,
      ongkos_kirim: ongkosKirim,
      total_bayar: totalBayar,
      // JSON string: aman untuk kolom items text maupun jsonb;
      // semua pembaca (parseItems/admin) menerima kedua bentuk.
      items: JSON.stringify(itemsSimpan),
      status: "pending",
    };
    const lengkap = { ...dasar, desa, kecamatan, kode_pos: kodePos };

    // Nomor pesanan dibuat server; ulangi bila bentrok unik.
    for (let coba = 0; coba < 3; coba++) {
      const orderId = `MKT-${Date.now()}-${randomInt(1000, 10000)}`;
      let { error } = await db.from("orders_marketplace").insert({ ...lengkap, order_id: orderId });
      if (error && kolomBelumAda(error)) {
        // Kolom desa/kecamatan/kode_pos belum ada di skema live: jangan
        // sampai alamat hilang — gabungkan ke kolom alamat (kebutuhan
        // SQL-nya dilaporkan di paket A5).
        const alamatPenuh = [alamat, desa && `Desa ${desa}`, kecamatan && `Kec. ${kecamatan}`, kodePos]
          .filter(Boolean)
          .join(", ");
        ({ error } = await db
          .from("orders_marketplace")
          .insert({ ...dasar, alamat: alamatPenuh.slice(0, 500), order_id: orderId }));
      }
      if (!error) {
        return NextResponse.json({
          ok: true,
          order_id: orderId,
          status: "pending",
          total_harga: totalHarga,
          ongkos_kirim: ongkosKirim,
          total_bayar: totalBayar,
          items: itemsSimpan,
        });
      }
      if (error.code !== "23505") return serverError();
    }
    return serverError();
  } catch {
    return serverError();
  }
}
