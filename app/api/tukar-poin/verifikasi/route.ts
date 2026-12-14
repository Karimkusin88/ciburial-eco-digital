// POST /api/tukar-poin/verifikasi { nfc_id }
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimitedKartu, tooMany, badRequest, notFound, serverError, parseNfcId, readJson } from "@/lib/api-guard";
import { dataTukarPoin } from "@/lib/tukar-poin-server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "tukar-poin")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("ID kartu tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const hasil = await dataTukarPoin(getSupabaseAdmin(), nfcId);
    if (!hasil) return notFound("Kartu tidak terdaftar.");
    return NextResponse.json({ ok: true, ...hasil.publik });
  } catch {
    return serverError();
  }
}
