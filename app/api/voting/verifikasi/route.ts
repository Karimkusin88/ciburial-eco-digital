// POST /api/voting/verifikasi { nfc_id, voting_id }
// Balas hanya nama + RT + status hak pilih. Tanpa NIK/no KK/no WA/tgl lahir.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimitedKartu, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc } from "@/lib/warga-server";
import { agendaTerbuka, hakPilih, sudahMemilih } from "../pemilih";
import { sinkronTutupOtomatis } from "../_server";

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "voting-verifikasi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const votingId = parseUuid(body?.voting_id);
  if (!nfcId || !votingId) return badRequest("Kartu atau agenda tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const { data: voting } = await db
      .from("voting").select("id, judul, deskripsi, status, tgl_mulai, tgl_selesai").eq("id", votingId).maybeSingle();
    const agenda = voting ? await sinkronTutupOtomatis(db, voting as never) : null;
    const terbuka = agendaTerbuka(agenda);
    if (!terbuka.ok) return NextResponse.json({ ok: false, error: terbuka.error }, { status: terbuka.status });

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");
    const hak = await hakPilih(db, warga);
    if (!hak.ok) return NextResponse.json({ ok: false, error: hak.error }, { status: hak.status });

    return NextResponse.json({
      ok: true,
      nama: warga.nama,
      rt: warga.rt,
      sudah_memilih: await sudahMemilih(db, votingId, hak.pemilihId, warga.id),
    });
  } catch {
    return serverError();
  }
}
