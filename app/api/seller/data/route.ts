// GET /api/seller/data — toko + produk + pesanan milik penjual yang
// sedang login (cookie sesi). Pesanan hanya toko sendiri.
// Nama/WA pembeli dibaca dari kolom kanonis nama_pembeli + no_wa
// (guest_name/guest_phone pensiun). total_penjualan dihitung server dari
// pesanan dibayar/diproses/dikirim/selesai (harga barang, tanpa ongkir) — bukan
// kolom saldo toko yang tidak pernah diperbarui siapa pun.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { kolomBelumAdaSeller, tokoDariRequest, waInternasional } from "@/lib/seller-server";
import { parseItems, kolomBelumAda } from "../../pesanan/_pesanan";
import { sinkronPesananPending } from "@/lib/midtrans-sync-server";

// no_resi belum ada di skema live; menyertakannya di kolom dasar
// membuat dashboard penjual 500 (16 Des 2026).
const KOLOM_DASAR =
  "id, order_id, status, created_at, total_harga, ongkos_kirim, total_bayar, items, catatan, nama_pembeli, no_wa, alamat, metode_kirim, metode_bayar";
const KOLOM_LENGKAP = `${KOLOM_DASAR}, desa, kecamatan, kode_pos, kota, provinsi, ekspedisi, estimasi_kirim, berat_total_gram`;
const KOLOM_SEDANG = `${KOLOM_DASAR}, desa, kecamatan, kode_pos`;

export async function GET(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const [{ data: toko }, { data: produk }] = await Promise.all([
      db.from("toko").select("id, nama_toko, deskripsi, foto_toko, status").eq("id", tokoId).maybeSingle(),
      db.from("produk").select("*").eq("toko_id", tokoId).order("created_at", { ascending: false }),
    ]);
    if (!toko) return NextResponse.json({ ok: false, error: "Toko tidak ditemukan." }, { status: 404 });

    // Status password penjual untuk kartu Pengaturan dashboard. Hash-nya
    // sendiri tidak pernah dikirim; cukup tahu sudah terpasang atau belum
    // dan 4 angka terakhir nomor WA toko. Kolom belum ada (SQL
    // supabase/seller-password.sql belum jalan) = belum aktif.
    let passwordTerpasang = false;
    let passwordSqlAktif = false;
    let noWaAkhir = "";
    const pw = await db.from("toko")
      .select("no_wa, password_hash").eq("id", tokoId).maybeSingle();
    if (!pw.error && pw.data) {
      passwordSqlAktif = true;
      passwordTerpasang = Boolean(pw.data.password_hash);
      noWaAkhir = waInternasional(String(pw.data.no_wa ?? "")).slice(-4);
    } else if (pw.error && !kolomBelumAdaSeller(pw.error)) {
      return serverError();
    }

    // Rekonsiliasi pending toko ini ke Midtrans + batas bayar 60
    // menit sebelum ditampilkan (webhook bisa gagal sampai).
    await sinkronPesananPending(db, { tokoId, maks: 20 });
    let pesanan: Record<string, unknown>[] | null = null;
    let kolomEkspedisiAktif = false;
    const lengkap = await db
      .from("orders_marketplace")
      .select(KOLOM_LENGKAP)
      .eq("toko_id", tokoId)
      .order("created_at", { ascending: false })
      .limit(200);
    if (lengkap.error && kolomBelumAda(lengkap.error)) {
      // Kolom ekspedisi/desa belum ada di skema live: turun bertahap.
      const sedang = await db
        .from("orders_marketplace")
        .select(KOLOM_SEDANG)
        .eq("toko_id", tokoId)
        .order("created_at", { ascending: false })
        .limit(200);
      if (!sedang.error) {
        pesanan = sedang.data;
      } else if (kolomBelumAda(sedang.error)) {
        const dasar = await db
          .from("orders_marketplace")
          .select(KOLOM_DASAR)
          .eq("toko_id", tokoId)
          .order("created_at", { ascending: false })
          .limit(200);
        if (dasar.error) return serverError();
        pesanan = dasar.data;
      } else {
        return serverError();
      }
    } else if (lengkap.error) {
      return serverError();
    } else {
      pesanan = lengkap.data;
      kolomEkspedisiAktif = true;
    }
    const tarif = await db.from("tarif_ongkir").select("ekspedisi_id", { head: true, count: "exact" });
    const sqlEkspedisiAktif = kolomEkspedisiAktif && !tarif.error;

    const { data: penjualan, error: penjualanError } = await db
      .from("orders_marketplace")
      .select("total_harga")
      .eq("toko_id", tokoId)
      .in("status", ["dibayar", "diproses", "dikirim", "selesai"])
      .limit(10000);
    if (penjualanError) return serverError();
    const totalPenjualan = (penjualan ?? []).reduce(
      (s, o) => s + (Number(o.total_harga) || 0),
      0
    );

    return NextResponse.json({
      ok: true,
      toko,
      produk: produk ?? [],
      pesanan: (pesanan ?? []).map((o) => ({ no_resi: null, ...o, items: parseItems(o.items) })),
      total_penjualan: totalPenjualan,
      sql_ekspedisi_aktif: sqlEkspedisiAktif,
      password_terpasang: passwordTerpasang,
      password_sql_aktif: passwordSqlAktif,
      no_wa_akhir: noWaAkhir,
    });
  } catch {
    return serverError();
  }
}
