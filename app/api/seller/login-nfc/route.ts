// POST /api/seller/login-nfc { nfc_id } — kartu penjual adalah faktor
// pertama saja. UID yang terbaca tidak lagi langsung menjadi sesi:
// server mengirim OTP ke WA terdaftar toko dan mengembalikan token
// tantangan 5 menit; sesi hanya terbit sesudah OTP benar di
// /api/auth/seller-verify-otp. Ini menutup login jarak jauh bermodal
// UID bocor tanpa kartu fisik + HP penjual.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  rateLimitedKartu, rateLimitedPersisten, tooMany, badRequest,
  serverError, parseNfcId, readJson,
} from "@/lib/api-guard";
import { hashNfcId, varianNfcLama } from "@/lib/nfc-hash";
import { buatOtpPersisten, buatTantanganNfcSeller, waInternasional } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "seller-nfc", 10)) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("ID kartu tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  const fonnteKey = process.env.FONNTE_API_KEY;
  if (!fonnteKey) {
    return NextResponse.json(
      { ok: false, error: "Verifikasi WhatsApp sedang tidak tersedia. Masuk dengan nomor WhatsApp + password, atau hubungi admin." },
      { status: 503 }
    );
  }
  try {
    const db = getSupabaseAdmin();
    const hash = hashNfcId(nfcId);
    let toko: { id: string; nama_toko?: string; status?: string; no_wa?: string } | null = null;
    const viaHash = await db.from("toko").select("id, nama_toko, status, no_wa")
      .eq("nfc_uid_hash", hash).limit(1).maybeSingle();
    if (!viaHash.error && viaHash.data) toko = viaHash.data;
    if (!toko) {
      for (const varian of varianNfcLama(nfcId)) {
        const { data } = await db.from("toko").select("id, nama_toko, status, no_wa")
          .eq("nfc_uid", varian).limit(1).maybeSingle();
        if (data) {
          toko = data;
          await db.from("toko").update({ nfc_uid_hash: hash }).eq("id", data.id).is("nfc_uid_hash", null);
          break;
        }
      }
    }
    if (!toko || toko.status !== "aktif") {
      return NextResponse.json(
        { ok: false, error: "Kartu ini tidak bisa dipakai masuk sebagai penjual. Hubungi admin kampung." },
        { status: 401 }
      );
    }
    const tujuan = waInternasional(String(toko.no_wa ?? ""));
    if (!tujuan) {
      return NextResponse.json(
        { ok: false, error: "Nomor WhatsApp toko belum terdaftar. Hubungi admin kampung." },
        { status: 400 }
      );
    }
    if (await rateLimitedPersisten(req, "seller-nfc-otp", 3, 15 * 60_000, toko.id))
      return tooMany();
    const otp = await buatOtpPersisten(tujuan);
    const resWa = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: fonnteKey },
      body: new URLSearchParams({
        target: tujuan,
        message: `*Karang Taruna Ciburial*\n\nLogin Penjual dengan e-KTP\nKode OTP Anda adalah: *${otp}*\n\nKode berlaku 5 menit. Jangan berikan kode ini kepada siapapun.`,
      }),
    }).catch(() => null);
    const dataWa = await resWa?.json().catch(() => null);
    if (!dataWa?.status) {
      return NextResponse.json(
        { ok: false, error: "Kode verifikasi gagal dikirim ke WhatsApp toko. Coba lagi sebentar lagi." },
        { status: 502 }
      );
    }
    const tantangan = buatTantanganNfcSeller(toko.id);
    if (!tantangan) return serverError();
    return NextResponse.json({
      ok: true,
      perlu_otp: true,
      tantangan_nfc: tantangan,
      no_wa_akhir: tujuan.slice(-4),
      toko: { nama_toko: toko.nama_toko },
    });
  } catch {
    return serverError();
  }
}
