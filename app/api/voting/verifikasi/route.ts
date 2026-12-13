// POST /api/voting/verifikasi { nfc_id, voting_id }
// Balas hanya nama + RT + status hak pilih. Tanpa NIK/no KK/no WA/tgl lahir.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, hitungUmur } from "@/lib/warga-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "voting-verifikasi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const votingId = parseUuid(body?.voting_id);
  if (!nfcId || !votingId) return badRequest("Kartu atau agenda tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const { data: voting } = await db
      .from("voting").select("id, status").eq("id", votingId).maybeSingle();
    if (!voting || voting.status !== "aktif") return notFound("Agenda pemilihan tidak aktif.");

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");
    if (hitungUmur(warga.tgl_lahir) < 18) {
      return NextResponse.json({ ok: false, error: "Usia pemilih belum 18 tahun." }, { status: 403 });
    }

    const { data: sudah } = await db
      .from("vote_record").select("id")
      .eq("voting_id", votingId).eq("ip_address", warga.id).limit(1);

    return NextResponse.json({
      ok: true,
      nama: warga.nama,
      rt: warga.rt,
      sudah_memilih: Boolean(sudah && sudah.length > 0),
    });
  } catch {
    return serverError();
  }
}
