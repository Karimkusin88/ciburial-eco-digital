// POST /api/auth/seller-verify-otp { no_wa, otp } atau
// { tantangan_nfc, otp } — OTP 6 digit diperiksa ke simpanan server
// persisten; sukses = cookie sesi penjual httpOnly.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, rateLimitedPersisten, tooMany, readJson } from "@/lib/api-guard";
import {
  buatTokenSeller, cekOtpPersisten, cookieSeller, formatWa,
  tokenVersiToko, tokoDariTantanganNfcSeller, waInternasional,
} from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-otp-verify", 10, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const noWa = typeof body?.no_wa === "string" ? body.no_wa : "";
  const otp = typeof body?.otp === "string" ? body.otp.replace(/\D/g, "") : "";
  const tokoIdTantangan = tokoDariTantanganNfcSeller(body?.tantangan_nfc);
  if ((!noWa && !tokoIdTantangan) || !/^\d{6}$/.test(otp)) {
    return NextResponse.json({ success: false, message: "OTP tidak valid" }, { status: 400 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  try {
    const db = getSupabaseAdmin();
    let toko: { id: string; nama_toko?: string; status?: string; no_wa?: string } | null = null;
    if (tokoIdTantangan) {
      const { data } = await db.from("toko")
        .select("id, nama_toko, status, no_wa").eq("id", tokoIdTantangan).maybeSingle();
      toko = data;
    } else {
      const { utama, alt } = formatWa(noWa);
      const { data: tokoList } = await db.from("toko")
        .select("id, nama_toko, status, no_wa").or(`no_wa.eq.${utama},no_wa.eq.${alt}`).limit(1);
      toko = tokoList?.[0] ?? null;
    }
    const tujuan = waInternasional(String(toko?.no_wa ?? noWa));
    if (await rateLimitedPersisten(req, "seller-otp-verify-nomor", 10, 15 * 60_000, tujuan || tokoIdTantangan || noWa))
      return tooMany();
    if (!toko || toko.status !== "aktif" || !(await cekOtpPersisten(tujuan, otp))) {
      return NextResponse.json({ success: false, message: "OTP tidak valid atau sudah kedaluwarsa." }, { status: 401 });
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
