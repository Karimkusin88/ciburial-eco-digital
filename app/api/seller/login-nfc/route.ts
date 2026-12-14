// POST /api/seller/login-nfc { nfc_id } — kartu penjual dicari lewat
// hash nfc_uid_hash lebih dulu, fallback nfc_uid polos + isi hash.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimitedKartu, tooMany, badRequest, serverError, parseNfcId, readJson } from "@/lib/api-guard";
import { hashNfcId, varianNfcLama } from "@/lib/nfc-hash";
import { buatTokenSeller, cookieSeller, tokenVersiToko } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "seller-nfc", 10)) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("ID kartu tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const hash = hashNfcId(nfcId);
    let toko: any = null;
    const viaHash = await db.from("toko").select("id, nama_toko, status")
      .eq("nfc_uid_hash", hash).limit(1).maybeSingle();
    if (!viaHash.error && viaHash.data) toko = viaHash.data;
    if (!toko) {
      for (const varian of varianNfcLama(nfcId)) {
        const { data } = await db.from("toko").select("id, nama_toko, status")
          .eq("nfc_uid", varian).limit(1).maybeSingle();
        if (data) {
          toko = data;
          await db.from("toko").update({ nfc_uid_hash: hash }).eq("id", data.id).is("nfc_uid_hash", null);
          break;
        }
      }
    }
    if (!toko) {
      return NextResponse.json({ ok: false, error: "Kartu Warga tidak terdaftar sebagai penjual. Hubungi admin." }, { status: 404 });
    }
    if (toko.status !== "aktif") {
      return NextResponse.json({ ok: false, error: "Toko Anda sedang dinonaktifkan." }, { status: 403 });
    }
    const token = buatTokenSeller(toko.id, await tokenVersiToko(toko.id));
    if (!token) return serverError();
    const res = NextResponse.json({ ok: true, toko: { id: toko.id, nama_toko: toko.nama_toko } });
    res.cookies.set(cookieSeller(token));
    return res;
  } catch {
    return serverError();
  }
}
