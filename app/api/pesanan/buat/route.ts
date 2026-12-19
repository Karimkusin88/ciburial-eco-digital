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
import { randomBytes } from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, serverError, readJson, parseUuid } from "@/lib/api-guard";
import { ONGKIR, METODE_BAYAR, TOTAL_BAYAR_MINIMUM, teks, normalisasiWa, kolomBelumAda, pesanStokPesanan, lepasStokPesanan } from "../_pesanan";
import { BERAT_DEFAULT_GRAM, labelEkspedisi } from "@/lib/ongkir";
import { pilihanOngkirServer } from "@/lib/ongkir-server";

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
  const kota = teks(body.kota, 100);
  const provinsi = teks(body.provinsi, 100);
  const ekspedisiId = teks(body.ekspedisi, 40);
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
    // Batas reservasi stok: maks 2 pesanan pending per nomor WA dalam
    // jendela bayar 60 menit, agar stok terbatas tidak dikunci massal.
    const { count: pendingWa, error: errPending } = await db
      .from("orders_marketplace")
      .select("id", { count: "exact", head: true })
      .eq("status", "pending")
      .eq("no_wa", noWa)
      .gte("created_at", new Date(Date.now() - 60 * 60_000).toISOString());
    if (!errPending && (pendingWa ?? 0) >= 2) {
      return badRequest("Nomor WhatsApp ini masih punya 2 pesanan menunggu pembayaran. Selesaikan atau tunggu batas bayarnya lewat sebelum memesan lagi.");
    }
    // Berat produk untuk ongkir ekspedisi. Kolom berat_gram bisa belum
    // ada di skema live (SQL marketplace-ekspedisi.sql); bila belum ada,
    // pakai berat bawaan per produk.
    let produkQuery: any = await db
      .from("produk")
      .select("id, nama, harga, toko_id, aktif, berat_gram, stok")
      .in("id", Array.from(pilihan.keys()));
    if (produkQuery.error && kolomBelumAda(produkQuery.error)) {
      produkQuery = await db
        .from("produk")
        .select("id, nama, harga, toko_id, aktif")
        .in("id", Array.from(pilihan.keys()));
    }
    const produk = produkQuery.data as
      | { id: string; nama: string; harga: number; toko_id: string | null; aktif: boolean | null; berat_gram?: number | null; stok?: number | null }[]
      | null;
    const produkError = produkQuery.error;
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
      const berat = Number((p as Record<string, unknown>).berat_gram);
      return {
        id: p.id as string,
        nama: teks(p.nama, 120) || "Produk",
        harga,
        qty: pilih.qty,
        berat_gram:
          Number.isFinite(berat) && berat > 0 ? Math.round(berat) : BERAT_DEFAULT_GRAM,
        ...(pilih.catatan ? { catatan: pilih.catatan } : {}),
        aktif: p.aktif,
        // Stok null = selalu tersedia; angka = terbatas dan wajib
        // dipesan (dikurangi) saat pesanan dibuat, dilepas bila batal.
        stok: p.stok === null || p.stok === undefined ? null : Number(p.stok),
        stok_dipesan: !(p.stok === null || p.stok === undefined),
      };
    });
    if (items.some((it) => it.aktif === false)) {
      return badRequest("Ada produk yang sedang tidak dijual. Muat ulang halaman lalu coba lagi.");
    }
    // Stok habis/kurang ditolak di server, apa pun kata browser:
    // pesanan tidak dibuat, jadi pembayaran tidak bisa diminta.
    const stokKurang = items.find(
      (it) => it.stok !== null && (!Number.isFinite(it.stok) || it.qty > it.stok)
    );
    if (stokKurang) {
      return badRequest(
        stokKurang.stok !== null && Number.isFinite(stokKurang.stok) && stokKurang.stok > 0
          ? `Stok ${stokKurang.nama} tersisa ${stokKurang.stok}, tidak cukup untuk ${stokKurang.qty} barang. Kurangi jumlahnya lalu coba lagi.`
          : `Stok ${stokKurang.nama} habis. Hapus dari keranjang atau pilih produk lain.`
      );
    }
    if (items.some((it) => !(it.harga > 0))) return serverError();

    const totalHarga = items.reduce((s, it) => s + it.harga * it.qty, 0);
    const beratTotalGram = items.reduce((s, it) => s + it.berat_gram * it.qty, 0);
    // Ongkir ekspedisi dihitung server dari berat + kode pos memakai
    // tabel tarif kampung (lib/ongkir.ts + override admin). Harga yang
    // dikirim klien tidak pernah dipakai.
    let ongkosKirim = ONGKIR[metodeKirim];
    let pilihanEkspedisi = null as Awaited<ReturnType<typeof pilihanOngkirServer>>[number] | null;
    if (metodeKirim === "ekspedisi") {
      const semua = await pilihanOngkirServer(kodePos, beratTotalGram);
      pilihanEkspedisi = semua.find((x) => x.id === ekspedisiId) ?? null;
      if (!pilihanEkspedisi) {
        return badRequest(
          semua.length === 0
            ? "Kode pos tujuan belum terjangkau pilihan ekspedisi kami. Periksa lagi kode posnya."
            : "Pilih ekspedisi pengiriman dulu."
        );
      }
      ongkosKirim = pilihanEkspedisi.harga;
    }
    const totalBayar = totalHarga + ongkosKirim;
    if (totalBayar <= 0 || totalBayar > MAKS_TOTAL) return badRequest("Total pesanan tidak wajar.");
    if (totalBayar < TOTAL_BAYAR_MINIMUM) {
      return badRequest(
        `Total pesanan Rp${totalBayar.toLocaleString("id-ID")} di bawah minimum pembayaran online Rp${TOTAL_BAYAR_MINIMUM.toLocaleString("id-ID")}. Tambah barang atau pilih pengiriman berbayar.`
      );
    }

    const itemsSimpan = items.map(({ aktif: _aktif, stok: _stok, ...it }) => it);
    const dasar: Record<string, unknown> = {
      nama_pembeli: nama,
      no_wa: noWa,
      pembeli_id: null, // tidak pernah percaya UUID pembeli dari klien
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
    const lengkap = {
      ...dasar,
      desa,
      kecamatan,
      kode_pos: kodePos,
      kota,
      provinsi,
      ekspedisi: pilihanEkspedisi ? labelEkspedisi(pilihanEkspedisi.id) : "",
      estimasi_kirim: pilihanEkspedisi?.estimasi ?? "",
      berat_total_gram: beratTotalGram,
    };

    // Pesan stoknya dulu secara kondisional (anti-balapan unit
    // terakhir). Gagal = stok baru saja habis diambil pembeli lain;
    // pesanan tidak dibuat dan pembayaran tidak bisa diminta.
    if (!(await pesanStokPesanan(db, itemsSimpan))) {
      return badRequest(
        "Stok salah satu produk baru saja habis. Muat ulang halaman, periksa keranjangmu, lalu coba lagi."
      );
    }

    // Nomor pesanan dibuat server; ulangi bila bentrok unik.
    for (let coba = 0; coba < 3; coba++) {
      const orderId = `MKT-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`;
      let { error } = await db.from("orders_marketplace").insert({ ...lengkap, order_id: orderId });
      if (error && kolomBelumAda(error)) {
        // Kolom desa/kecamatan/kode_pos belum ada di skema live: jangan
        // sampai alamat hilang — gabungkan ke kolom alamat (kebutuhan
        // SQL-nya dilaporkan di paket A5).
        const alamatPenuh = [
          alamat,
          desa && `Desa ${desa}`,
          kecamatan && `Kec. ${kecamatan}`,
          kota,
          provinsi,
          kodePos,
        ]
          .filter(Boolean)
          .join(", ");
        // Kolom ekspedisi belum ada: info kirimnya jangan hilang,
        // titipkan di awal catatan supaya penjual tetap tahu.
        const infoKirim = pilihanEkspedisi
          ? `[Kirim: ${labelEkspedisi(pilihanEkspedisi.id)} · estimasi ${pilihanEkspedisi.estimasi} · ${pilihanEkspedisi.beratKg} kg] `
          : "";
        ({ error } = await db
          .from("orders_marketplace")
          .insert({
            ...dasar,
            alamat: alamatPenuh.slice(0, 500),
            catatan: (infoKirim + catatan).slice(0, 500),
            order_id: orderId,
          }));
      }
      if (!error) {
        return NextResponse.json({
          ok: true,
          order_id: orderId,
          status: "pending",
          total_harga: totalHarga,
          ongkos_kirim: ongkosKirim,
          total_bayar: totalBayar,
          ekspedisi: pilihanEkspedisi ? labelEkspedisi(pilihanEkspedisi.id) : null,
          estimasi_kirim: pilihanEkspedisi?.estimasi ?? null,
          berat_total_gram: beratTotalGram,
          items: itemsSimpan,
        });
      }
      if (error.code !== "23505") {
        // Pesanan gagal disimpan: stok yang dipesan dilepas kembali.
        await lepasStokPesanan(db, itemsSimpan);
        return serverError();
      }
    }
    await lepasStokPesanan(db, itemsSimpan);
    return serverError();
  } catch {
    return serverError();
  }
}
