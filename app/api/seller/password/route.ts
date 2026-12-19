// POST /api/seller/password { password_baru, otp?, password_lama? }
// Penjual yang sedang login mengatur/mereset password-nya sendiri.
// Verifikasi wajib salah satu:
//   - OTP yang dikirim ke nomor WA terdaftar di toko (reset/lupa), atau
//   - password lama yang benar (ganti password biasa).
// Password disimpan ter-hash scrypt (lib/password-penjual.ts), tidak
// pernah dikembalikan ke browser.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, readJson } from "@/lib/api-guard";
import { cekPasswordPenjual, hashPasswordPenjual, passwordSah } from "@/lib/password-penjual";
import { buatTokenSeller, cekOtpPersisten, cookieSeller, kolomBelumAdaSeller, kunciOtpPassword, tokenVersiToko, tokoDariRequest } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "seller-password", 10, 5 * 60_000)) return tooMany();
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const passwordBaru = typeof body?.password_baru === "string" ? body.password_baru : "";
  const passwordLama = typeof body?.password_lama === "string" ? body.password_lama : "";
  const otp = typeof body?.otp === "string" ? body.otp : "";
  if (!passwordSah(passwordBaru)) {
    return NextResponse.json(
      { ok: false, error: "Password baru minimal 8 karakter, maksimal 200." },
      { status: 400 }
    );
  }
  if (!otp && !passwordLama) {
    return NextResponse.json(
      { ok: false, error: "Isi kode OTP dari WhatsApp toko, atau password lama, untuk verifikasi." },
      { status: 400 }
    );
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ ok: false, error: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  try {
    const db = getSupabaseAdmin();
    const baca = await db.from("toko")
      .select("no_wa, status, password_hash").eq("id", tokoId).maybeSingle();
    if (baca.error) {
      if (kolomBelumAdaSeller(baca.error)) {
        return NextResponse.json(
          { ok: false, error: "Password penjual belum diaktifkan di database. Hubungi admin kampung." },
          { status: 503 }
        );
      }
      throw baca.error;
    }
    const toko = baca.data;
    if (!toko || toko.status !== "aktif") {
      return NextResponse.json({ ok: false, error: "Toko tidak ditemukan atau sedang dinonaktifkan." }, { status: 403 });
    }

    let terverifikasi = false;
    if (otp) {
      terverifikasi = /^\d{6}$/.test(otp) && await cekOtpPersisten(kunciOtpPassword(String(toko.no_wa ?? "")), otp);
      if (!terverifikasi) {
        return NextResponse.json(
          { ok: false, error: "Kode OTP tidak valid atau sudah kedaluwarsa. Minta kirim ulang." },
          { status: 401 }
        );
      }
    } else {
      terverifikasi = cekPasswordPenjual(passwordLama, toko.password_hash);
      if (!terverifikasi) {
        return NextResponse.json(
          { ok: false, error: "Password lama salah. Atau reset pakai kode OTP WhatsApp." },
          { status: 401 }
        );
      }
    }

    // Naikkan token_versi: sesi seller lain (termasuk cookie curian)
    // langsung tidak berlaku; sesi ini diterbitkan ulang di bawah.
    const versiBaru = (await tokenVersiToko(tokoId)) + 1;
    let { error } = await db.from("toko")
      .update({ password_hash: hashPasswordPenjual(passwordBaru), token_versi: versiBaru })
      .eq("id", tokoId);
    if (error && kolomBelumAdaSeller(error)) {
      ({ error } = await db.from("toko")
        .update({ password_hash: hashPasswordPenjual(passwordBaru) })
        .eq("id", tokoId));
    }
    if (error) {
      if (kolomBelumAdaSeller(error)) {
        return NextResponse.json(
          { ok: false, error: "Password penjual belum diaktifkan di database. Hubungi admin kampung." },
          { status: 503 }
        );
      }
      throw error;
    }
    const res = NextResponse.json({
      ok: true,
      message: "Password penjual tersimpan. Sesi lain dikeluarkan. Berikutnya bisa masuk pakai nomor WhatsApp + password ini.",
    });
    const tokenBaru = buatTokenSeller(tokoId, versiBaru);
    if (tokenBaru) res.cookies.set(cookieSeller(tokenBaru));
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
}
