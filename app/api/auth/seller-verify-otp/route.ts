// POST /api/auth/seller-verify-otp { no_wa, otp } — OTP benar-benar
// diperiksa ke simpanan server; sukses = cookie sesi penjual httpOnly.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, readJson } from "@/lib/api-guard";
import { buatTokenSeller, cekOtp, cookieSeller, formatWa, tokenVersiToko } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-otp-verify", 10, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const noWa = typeof body?.no_wa === "string" ? body.no_wa : "";
  const otp = typeof body?.otp === "string" ? body.otp : "";
  if (!noWa || !/^\d{4}$/.test(otp)) {
    return NextResponse.json({ success: false, message: "OTP tidak valid" }, { status: 400 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  const { utama, alt } = formatWa(noWa);
  if (!cekOtp(utama, otp)) {
    return NextResponse.json({ success: false, message: "OTP tidak valid atau sudah kedaluwarsa." }, { status: 401 });
  }
  try {
    const db = getSupabaseAdmin();
    const { data: tokoList } = await db.from("toko")
      .select("id, nama_toko, status").or(`no_wa.eq.${utama},no_wa.eq.${alt}`).limit(1);
    const toko = tokoList?.[0];
    if (!toko || toko.status !== "aktif") {
      return NextResponse.json({ success: false, message: "Toko tidak ditemukan atau sedang dinonaktifkan." }, { status: 403 });
    }
    const token = buatTokenSeller(toko.id, await tokenVersiToko(toko.id));
    if (!token) return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
    const res = NextResponse.json({ success: true, toko: { id: toko.id, nama_toko: toko.nama_toko } });
    res.cookies.set(cookieSeller(token));
    return res;
  } catch {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
