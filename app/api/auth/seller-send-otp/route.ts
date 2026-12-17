// POST /api/auth/seller-send-otp { no_wa } — OTP disimpan server (hash,
// 5 menit), dikirim via Fonnte. Tanpa FONNTE_API_KEY: ditolak, OTP tidak
// pernah dikembalikan ke browser.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, rateLimitedIdentitas, tooMany, readJson } from "@/lib/api-guard";
import { buatOtp, formatWa } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-otp", 5, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const noWa = typeof body?.no_wa === "string" ? body.no_wa : "";
  if (!noWa.replace(/\D/g, "")) {
    return NextResponse.json({ success: false, message: "Nomor WA wajib diisi" }, { status: 400 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  const fonnteKey = process.env.FONNTE_API_KEY;
  if (!fonnteKey) {
    return NextResponse.json(
      { success: false, message: "Login OTP WA sedang tidak tersedia. Gunakan tempel Kartu Warga atau hubungi admin." },
      { status: 503 }
    );
  }
  // Rem per nomor tujuan: rotasi IP tidak bisa men-spam WA penjual
  // atau menginvalidasi OTP sah berulang-ulang.
  if (rateLimitedIdentitas(req, "seller-otp-nomor", noWa.replace(/\D/g, ""), 3, 15 * 60_000, 30))
    return tooMany();
  try {
    const { utama, alt } = formatWa(noWa);
    const db = getSupabaseAdmin();
    const { data: tokoList } = await db.from("toko")
      .select("id, status").or(`no_wa.eq.${utama},no_wa.eq.${alt}`).limit(1);
    const toko = tokoList?.[0];
    if (!toko) {
      return NextResponse.json({ success: false, message: "Nomor WhatsApp belum didaftarkan Admin. Silakan hubungi Admin desa." }, { status: 404 });
    }
    if (toko.status !== "aktif") {
      return NextResponse.json({ success: false, message: "Toko Anda sedang dinonaktifkan." }, { status: 403 });
    }
    const otp = buatOtp(utama);
    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: fonnteKey },
      body: new URLSearchParams({
        target: utama,
        message: `*Ciburial Eco Digital*\n\nLogin Penjual\nKode OTP Anda adalah: *${otp}*\n\nJangan berikan kode ini kepada siapapun.`,
      }),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.status) {
      return NextResponse.json({ success: false, message: "Gagal mengirim pesan WA. Coba lagi nanti." }, { status: 502 });
    }
    return NextResponse.json({ success: true, message: "OTP terkirim via WA!" });
  } catch {
    return NextResponse.json({ success: false, message: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
