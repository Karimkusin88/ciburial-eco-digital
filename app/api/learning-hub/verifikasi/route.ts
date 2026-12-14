// POST /api/learning-hub/verifikasi { nfc_id }
// Login warga Learning Hub via kartu, diverifikasi di server.
// Balas id/nama/kk_id/saldo poin untuk sesi kiosk; tanpa NIK/no WA/tgl lahir.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimitedKartu, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc } from "@/lib/warga-server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "learning-verifikasi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("Kartu tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga || warga.sumber !== "anggota") return notFound("Kartu tidak terdaftar di sistem desa.");
    return NextResponse.json({
      ok: true,
      user: { id: warga.id, nama: warga.nama, kk_id: warga.kk_id, saldo_poin: warga.saldo_poin, tipe: "warga" },
    });
  } catch {
    return serverError();
  }
}
