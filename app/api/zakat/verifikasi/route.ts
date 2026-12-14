// POST /api/zakat/verifikasi { nfc_id }
// Balas status zakat keluarga pemilik kartu saja, tanpa id KK/NIK/no WA.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimitedKartu, readJson, serverError, tooMany } from "@/lib/api-guard";
import { statusZakatByNfc } from "@/lib/zakat-server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "zakat-verifikasi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("Kartu tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const status = await statusZakatByNfc(db, nfcId);
    if (!status) return notFound("Kartu tidak terdata.");
    const { kk_id: _kkId, ...publik } = status;
    return NextResponse.json({ ok: true, ...publik });
  } catch {
    return serverError();
  }
}
