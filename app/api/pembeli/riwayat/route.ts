// GET /api/pembeli/riwayat — riwayat pesanan pemilik sesi (cookie
// httpOnly hasil verifikasi OTP). Disaring persis ke nomor WA sesi;
// tanpa sesi ditolak 401. Balasan tanpa alamat lengkap pembeli.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { pembeliDariRequest, varianWaKanonis, waTersamar } from "@/lib/pembeli-server";
import { parseItems, kolomBelumAda } from "../../pesanan/_pesanan";
import { sinkronPesanan } from "@/lib/midtrans-sync-server";

// Kolom no_resi belum ada di skema live (supabase/pesanan-no-resi.sql
// belum dijalankan): jangan disertakan, fallback lama ikut
// menyertakannya sehingga riwayat selalu 500 (16 Des 2026).
const KOLOM =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, metode_kirim, metode_bayar, nama_pembeli, ekspedisi, estimasi_kirim";
const KOLOM_DASAR =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, metode_kirim, metode_bayar, nama_pembeli";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "pembeli-riwayat", 30)) return tooMany();
  const noWa = pembeliDariRequest(req);
  if (!noWa) {
    return NextResponse.json(
      { ok: false, error: "Masuk dulu pakai nomor WhatsApp dan kode OTP." },
      { status: 401 }
    );
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const ambil = (kolom: string) =>
      db
        .from("orders_marketplace")
        .select(kolom)
        .in("no_wa", varianWaKanonis(noWa))
        .order("created_at", { ascending: false })
        .limit(50);
    let hasil: any = await ambil(KOLOM);
    if (hasil.error && kolomBelumAda(hasil.error)) hasil = await ambil(KOLOM_DASAR);
    if (!hasil.error && hasil.data?.some((o: any) => o.status === "pending")) {
      // Rekonsiliasi ke Midtrans + batas bayar: pesanan terbayar yang
      // webhook-nya gagal tampil dibayar, yang lewat 60 menit batal.
      await Promise.all(
        hasil.data.filter((o: any) => o.status === "pending")
          .slice(0, 10)
          .map((o: any) => sinkronPesanan(db, o.order_id).catch(() => null))
      );
      hasil = await ambil(KOLOM);
      if (hasil.error && kolomBelumAda(hasil.error)) hasil = await ambil(KOLOM_DASAR);
    }
    const { data, error } = hasil;
    if (error) return serverError();
    const pesanan = (data ?? []).map((o: any) => ({
      no_resi: null,
      ...o,
      items: parseItems(o.items).map(({ stok_dipesan: _s, ...it }) => it),
    }));
    return NextResponse.json({
      ok: true,
      no_wa_tersamar: waTersamar(noWa),
      pesanan,
    });
  } catch {
    return serverError();
  }
}
