// POST /api/pembeli/verifikasi { no_wa, otp } — cocokkan OTP lalu
// pasang cookie sesi pembeli httpOnly (7 hari). OTP salah/kedaluwarsa
// ditolak; percobaan dibatasi di lib/pembeli-server + rate limit sini.
import { NextRequest, NextResponse } from "next/server";
import { rateLimitedIdentitas, rateLimitedPersisten, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import {
  waKanonis,
  cekOtpPembeli,
  buatTokenPembeli,
  cookiePembeli,
  waTersamar,
} from "@/lib/pembeli-server";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const noWa = waKanonis(body?.no_wa);
  const otp = typeof body?.otp === "string" ? body.otp.replace(/\D/g, "") : "";
  if (!noWa || otp.length !== 6) {
    return badRequest("Masukkan nomor WhatsApp dan kode OTP 6 digit dari pesan WA.");
  }
  if (rateLimitedIdentitas(req, "pembeli-verifikasi", noWa, 10, 5 * 60_000, 40)) {
    return tooMany();
  }
  if (await rateLimitedPersisten(req, "pembeli-verifikasi-nomor", 10, 15 * 60_000, noWa)) {
    return tooMany();
  }
  if (!cekOtpPembeli(noWa, otp)) {
    return NextResponse.json(
      { ok: false, error: "Kode OTP salah atau sudah kedaluwarsa. Minta kode baru lalu coba lagi." },
      { status: 401 }
    );
  }
  const token = buatTokenPembeli(noWa);
  if (!token) return serverError();
  const res = NextResponse.json({ ok: true, no_wa_tersamar: waTersamar(noWa) });
  res.cookies.set(cookiePembeli(token));
  return res;
}
