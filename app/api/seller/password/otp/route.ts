// POST /api/seller/password/otp — kirim OTP atur/reset password ke nomor
// WA yang terdaftar di toko penjual yang sedang login (cookie sesi).
// Nomor tujuan tidak pernah diterima dari browser.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany } from "@/lib/api-guard";
import { buatOtpPersisten, kunciOtpPassword, tokoDariRequest, waInternasional } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-password-otp", 5, 5 * 60_000)) return tooMany();
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  if (!isServiceRoleReady()) {
    return NextResponse.json({ ok: false, error: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  const fonnteKey = process.env.FONNTE_API_KEY;
  if (!fonnteKey) {
    return NextResponse.json(
      { ok: false, error: "Kirim OTP WA sedang tidak tersedia. Hubungi admin kampung." },
      { status: 503 }
    );
  }
  try {
    const { data: toko } = await getSupabaseAdmin().from("toko")
      .select("no_wa, status").eq("id", tokoId).maybeSingle();
    const tujuan = waInternasional(String(toko?.no_wa ?? ""));
    if (!toko || toko.status !== "aktif" || !tujuan) {
      return NextResponse.json(
        { ok: false, error: "Nomor WhatsApp toko belum terdaftar. Hubungi admin kampung." },
        { status: 400 }
      );
    }
    const otp = await buatOtpPersisten(kunciOtpPassword(tujuan));
    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: fonnteKey },
      body: new URLSearchParams({
        target: tujuan,
        message: `*Karang Taruna Ciburial*\n\nAtur Password Penjual\nKode OTP Anda adalah: *${otp}*\n\nJangan berikan kode ini kepada siapapun.`,
      }),
      signal: AbortSignal.timeout(10000),
    });
    const data = await res.json().catch(() => ({}));
    if (!data.status) {
      return NextResponse.json({ ok: false, error: "Gagal mengirim pesan WA. Coba lagi nanti." }, { status: 502 });
    }
    return NextResponse.json({
      ok: true,
      message: `OTP terkirim ke WhatsApp toko (…${tujuan.slice(-4)}).`,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
