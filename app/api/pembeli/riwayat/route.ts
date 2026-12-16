// GET /api/pembeli/riwayat — riwayat pesanan pemilik sesi (cookie
// httpOnly hasil verifikasi OTP). Disaring persis ke nomor WA sesi;
// tanpa sesi ditolak 401. Balasan tanpa alamat lengkap pembeli.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { pembeliDariRequest, varianWaKanonis, waTersamar } from "@/lib/pembeli-server";
import { parseItems, kolomBelumAda } from "../../pesanan/_pesanan";

const KOLOM =
  "order_id, status, created_at, items, total_harga, ongkos_kirim, total_bayar, no_resi, metode_kirim, metode_bayar, nama_pembeli";
const KOLOM_LENGKAP = `${KOLOM}, ekspedisi, estimasi_kirim`;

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
    let hasil: any = await ambil(KOLOM_LENGKAP);
    if (hasil.error && kolomBelumAda(hasil.error)) hasil = await ambil(KOLOM);
    const { data, error } = hasil;
    if (error) return serverError();
    const pesanan = (data ?? []).map((o: any) => ({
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
