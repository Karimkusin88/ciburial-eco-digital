// POST /api/pembeli/otp { no_wa } — kirim OTP riwayat pembelian ke
// nomor WA yang dipakai checkout (Fonnte). OTP hanya dikirim bila
// nomor itu memang punya pesanan: nomor acak tidak bisa dispam dan
// keberadaan pesanan tidak dibocorkan — balasannya selalu sama.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimitedIdentitas, rateLimitedPersisten, tooMany, badRequest, serverError, readJson } from "@/lib/api-guard";
import { waKanonis, varianWaKanonis, buatOtpPembeli } from "@/lib/pembeli-server";
import { kirimWa, waSiap } from "@/lib/wa-server";

const PESAN_UMUM =
  "Bila nomor ini pernah dipakai memesan, kode OTP dikirim ke WhatsApp nomor tersebut. Periksa pesan masukmu.";

export async function POST(req: NextRequest) {
  const body = await readJson(req);
  const noWa = waKanonis(body?.no_wa);
  if (!noWa) return badRequest("Nomor WhatsApp tidak valid. Contoh: 0812-3456-7890.");
  // Rem per nomor + IP: maks 3 kirim per 5 menit untuk nomor yang sama.
  if (rateLimitedIdentitas(req, "pembeli-otp", noWa, 3, 5 * 60_000, 15)) return tooMany();
  if (await rateLimitedPersisten(req, "pembeli-otp-nomor", 3, 15 * 60_000, noWa)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  if (!waSiap()) {
    return serverError("Pengiriman OTP WhatsApp sedang tidak tersedia. Coba lagi nanti.");
  }
  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("orders_marketplace")
      .select("order_id")
      .in("no_wa", varianWaKanonis(noWa))
      .limit(1);
    if (error) return serverError();
    if (data && data.length > 0) {
      const otp = buatOtpPembeli(noWa);
      const terkirim = await kirimWa(
        noWa,
        `*Karang Taruna Ciburial*\n\nRiwayat Pembelian\nKode OTP Anda adalah: *${otp}*\n\nKode berlaku 5 menit. Jangan berikan kode ini kepada siapapun.`
      );
      if (!terkirim) {
        return serverError("Gagal mengirim pesan WA. Coba lagi nanti.");
      }
    }
    return NextResponse.json({ ok: true, pesan: PESAN_UMUM });
  } catch {
    return serverError();
  }
}
