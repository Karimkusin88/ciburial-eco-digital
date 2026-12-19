// POST /api/auth/seller-send-otp { no_wa } — OTP 6 digit disimpan
// server sebagai hash persisten (5 menit), dikirim via Fonnte hanya
// bila nomor terdaftar sebagai toko aktif. Balasan selalu sama agar
// nomor penjual terdaftar tidak bisa dipetakan dari luar.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, rateLimitedPersisten, tooMany, readJson } from "@/lib/api-guard";
import { buatOtpPersisten, formatWa, waInternasional } from "@/lib/seller-server";

const PESAN_UMUM =
  "Bila nomor ini terdaftar sebagai penjual aktif, kode OTP dikirim ke WhatsApp nomor tersebut.";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-otp", 5, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const noWa = typeof body?.no_wa === "string" ? body.no_wa : "";
  const tujuan = waInternasional(noWa);
  if (!tujuan || tujuan.length < 10 || tujuan.length > 15) {
    return NextResponse.json({ success: false, message: "Nomor WA wajib diisi" }, { status: 400 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  const fonnteKey = process.env.FONNTE_API_KEY;
  if (!fonnteKey) {
    return NextResponse.json(
      { success: false, message: "Login OTP WA sedang tidak tersedia. Gunakan password atau hubungi admin." },
      { status: 503 }
    );
  }
  // Batas global per nomor (persisten, tanpa IP): rotasi IP tidak bisa
  // men-spam WA penjual atau menginvalidasi OTP sah berulang-ulang.
  if (await rateLimitedPersisten(req, "seller-otp-nomor", 3, 15 * 60_000, tujuan))
    return tooMany();
  try {
    const { utama, alt } = formatWa(noWa);
    const db = getSupabaseAdmin();
    const { data: tokoList } = await db.from("toko")
      .select("id, status").or(`no_wa.eq.${utama},no_wa.eq.${alt}`).limit(1);
    const toko = tokoList?.[0];
    if (toko?.status === "aktif") {
      const otp = await buatOtpPersisten(tujuan);
      await fetch("https://api.fonnte.com/send", {
        method: "POST",
        headers: { Authorization: fonnteKey },
        body: new URLSearchParams({
          target: tujuan,
          message: `*Karang Taruna Ciburial*\n\nLogin Penjual\nKode OTP Anda adalah: *${otp}*\n\nKode berlaku 5 menit. Jangan berikan kode ini kepada siapapun.`,
        }),
        signal: AbortSignal.timeout(10000),
      }).catch(() => null);
    }
    return NextResponse.json({ success: true, message: PESAN_UMUM });
  } catch {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
