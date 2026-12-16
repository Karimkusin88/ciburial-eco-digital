// POST /api/voting/suara { nfc_id, voting_id, pilihan_id }
// Suara dicatat server-side dengan pemisahan ketat:
//  - vote_record = penanda "sudah memilih" (siapa), TANPA kolom pilihan.
//  - pilihan_voting.jumlah_vote = hitungan suara (apa), TANPA identitas.
// Keduanya tidak bisa dikaitkan satu sama lain dari data yang tersimpan.
//
// Jalur utama: RPC tambah_suara_voting (supabase/voting-atomik.sql) —
// penanda + increment dalam satu transaksi, increment atomik di SQL.
// Bila RPC belum dijalankan, fallback kondisional: insert penanda
// (pagar unique index), lalu update jumlah_vote hanya bila nilainya
// masih sama dengan yang dibaca (retry saat balapan); bila increment
// tetap gagal, penanda ditarik lagi agar pemilih bisa mencoba ulang.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc } from "@/lib/warga-server";
import { agendaTerbuka, hakPilih, sudahMemilih } from "../pemilih";
import { sinkronTutupOtomatis } from "../_server";

type Db = ReturnType<typeof getSupabaseAdmin>;

function rpcBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "PGRST202" || error.code === "42883" ||
    /tambah_suara_voting/.test(error.message ?? "");
}

async function catatFallback(
  db: Db, votingId: string, pilihanId: string, pemilihId: string, kkId: string
): Promise<"ok" | "sudah" | "gagal"> {
  const { error: errPenanda } = await db.from("vote_record").insert({
    voting_id: votingId,
    kk_id: kkId,
    ip_address: pemilihId,
  });
  if (errPenanda) return errPenanda.code === "23505" ? "sudah" : "gagal";

  for (let coba = 0; coba < 6; coba++) {
    const { data: pilihan } = await db
      .from("pilihan_voting").select("jumlah_vote").eq("id", pilihanId).maybeSingle();
    if (!pilihan) break;
    const lama = Number(pilihan.jumlah_vote) || 0;
    let q = db.from("pilihan_voting").update({ jumlah_vote: lama + 1 }).eq("id", pilihanId);
    q = pilihan.jumlah_vote == null ? q.is("jumlah_vote", null) : q.eq("jumlah_vote", pilihan.jumlah_vote);
    const { data: terupdate, error } = await q.select("id").maybeSingle();
    if (!error && terupdate) return "ok";
    if (error) break;
  }
  // Increment gagal: tarik penanda agar suara tidak hilang diam-diam.
  await db.from("vote_record").delete()
    .eq("voting_id", votingId).eq("ip_address", pemilihId);
  return "gagal";
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "voting-suara")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const votingId = parseUuid(body?.voting_id);
  const pilihanId = parseUuid(body?.pilihan_id);
  if (!nfcId || !votingId || !pilihanId) return badRequest("Data suara tidak valid.");

  try {
    const db = getSupabaseAdmin();

    const { data: voting } = await db
      .from("voting").select("id, judul, deskripsi, status, tgl_mulai, tgl_selesai").eq("id", votingId).maybeSingle();
    const agenda = voting ? await sinkronTutupOtomatis(db, voting as never) : null;
    const terbuka = agendaTerbuka(agenda);
    if (!terbuka.ok) return NextResponse.json({ ok: false, error: terbuka.error }, { status: terbuka.status });

    const { data: pilihan } = await db
      .from("pilihan_voting").select("id, voting_id").eq("id", pilihanId).maybeSingle();
    if (!pilihan || pilihan.voting_id !== votingId) return badRequest("Pilihan tidak termasuk agenda ini.");

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");
    const hak = await hakPilih(db, warga);
    if (!hak.ok) return NextResponse.json({ ok: false, error: hak.error }, { status: hak.status });

    if (await sudahMemilih(db, votingId, hak.pemilihId, warga.id)) {
      return NextResponse.json({ ok: false, error: "Hak suara sudah digunakan." }, { status: 409 });
    }

    const rpc = await db.rpc("tambah_suara_voting", {
      p_voting_id: votingId,
      p_pilihan_id: pilihanId,
      p_pemilih_id: hak.pemilihId,
      p_kk_id: warga.kk_id,
    });
    if (!rpc.error) {
      const hasil = String(rpc.data ?? "");
      if (hasil === "ok") return NextResponse.json({ ok: true });
      if (hasil === "sudah") {
        return NextResponse.json({ ok: false, error: "Hak suara sudah digunakan." }, { status: 409 });
      }
      if (hasil === "agenda_tidak_aktif") {
        return NextResponse.json({ ok: false, error: "Agenda pemilihan tidak aktif." }, { status: 404 });
      }
      if (hasil === "pilihan_salah") return badRequest("Pilihan tidak termasuk agenda ini.");
      return serverError("Gagal menyimpan suara. Coba lagi.");
    }
    if (!rpcBelumAda(rpc.error)) return serverError("Gagal menyimpan suara. Coba lagi.");

    const hasil = await catatFallback(db, votingId, pilihanId, hak.pemilihId, warga.kk_id);
    if (hasil === "ok") return NextResponse.json({ ok: true });
    if (hasil === "sudah") {
      return NextResponse.json({ ok: false, error: "Hak suara sudah digunakan." }, { status: 409 });
    }
    return serverError("Gagal menyimpan suara. Silakan coba lagi.");
  } catch {
    return serverError();
  }
}
