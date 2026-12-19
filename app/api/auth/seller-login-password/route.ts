// POST /api/auth/seller-login-password { no_wa, password }
// Login penjual dengan nomor WA terdaftar + password yang diatur sendiri
// dari dashboard. Nomor yang belum didaftarkan admin ditolak sama seperti
// password salah (pesan umum), tidak ada jalan masuk bermodal nomor acak.
import { NextRequest, NextResponse } from "next/server";
import { isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimitedIdentitas, rateLimitedPersisten, tooMany, readJson } from "@/lib/api-guard";
import { cekPasswordPenjual } from "@/lib/password-penjual";
import {
  buatTokenSeller, cookieSeller, kolomBelumAdaSeller, tokenVersiToko, tokoAktifDariWa, waInternasional,
} from "@/lib/seller-server";

const GAGAL = "Nomor WhatsApp atau password salah. Pastikan nomornya yang terdaftar di toko, atau masuk dengan kode OTP.";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const noWa = typeof body?.no_wa === "string" ? body.no_wa : "";
  const password = typeof body?.password === "string" ? body.password : "";
  if (rateLimitedIdentitas(req, "seller-login-password", noWa.replace(/\D/g, "") || "-", 10, 5 * 60_000)) {
    return tooMany();
  }
  if (await rateLimitedPersisten(req, "seller-login-password-nomor", 10, 15 * 60_000, waInternasional(noWa) || "-")) return tooMany();
  if (!noWa.replace(/\D/g, "") || !password || password.length > 200) {
    return NextResponse.json({ success: false, message: GAGAL }, { status: 401 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  try {
    let toko: Record<string, unknown> | null;
    try {
      toko = await tokoAktifDariWa(noWa, "id, nama_toko, status, password_hash");
    } catch (e) {
      if (kolomBelumAdaSeller(e)) {
        return NextResponse.json(
          { success: false, message: "Login password belum diaktifkan. Masuk dengan kode OTP dulu." },
          { status: 503 }
        );
      }
      throw e;
    }
    // cekPasswordPenjual tetap dijalankan walau toko tidak ditemukan /
    // belum punya password, supaya jawabannya tidak membocorkan bedanya.
    const cocok = cekPasswordPenjual(password, toko?.password_hash);
    if (!toko || !cocok) {
      return NextResponse.json({ success: false, message: GAGAL }, { status: 401 });
    }
    const token = buatTokenSeller(String(toko.id), await tokenVersiToko(String(toko.id)));
    if (!token) {
      return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
    }
    const res = NextResponse.json({
      success: true,
      toko: { id: toko.id, nama_toko: toko.nama_toko },
    });
    res.cookies.set(cookieSeller(token));
    return res;
  } catch {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
