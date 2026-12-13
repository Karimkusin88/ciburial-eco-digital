// POST /api/voting/suara { nfc_id, voting_id, pilihan_id }
// Suara dicatat server-side dengan pemisahan ketat:
//  - vote_record = penanda "sudah memilih" (siapa), TANPA kolom pilihan.
//  - pilihan_voting.jumlah_vote = hitungan suara (apa), TANPA identitas.
// Keduanya tidak bisa dikaitkan satu sama lain dari data yang tersimpan.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, hitungUmur } from "@/lib/warga-server";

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
      .from("voting").select("id, status, tgl_mulai, tgl_selesai").eq("id", votingId).maybeSingle();
    if (!voting || voting.status !== "aktif") return notFound("Agenda pemilihan tidak aktif.");
    // Tanggal selesai ditegakkan server: suara ditolak setelah akhir hari
    // tgl_selesai (WIB), walau status masih "aktif" (admin lupa menutup).
    const hariIniWib = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
    if (voting.tgl_selesai && hariIniWib > String(voting.tgl_selesai).slice(0, 10)) {
      return NextResponse.json({ ok: false, error: "Agenda pemilihan sudah melewati tanggal selesai." }, { status: 403 });
    }
    if (voting.tgl_mulai && hariIniWib < String(voting.tgl_mulai).slice(0, 10)) {
      return NextResponse.json({ ok: false, error: "Agenda pemilihan belum dimulai." }, { status: 403 });
    }

    const { data: pilihan } = await db
      .from("pilihan_voting").select("id, voting_id, jumlah_vote").eq("id", pilihanId).maybeSingle();
    if (!pilihan || pilihan.voting_id !== votingId) return badRequest("Pilihan tidak termasuk agenda ini.");

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");
    if (hitungUmur(warga.tgl_lahir) < 18) {
      return NextResponse.json({ ok: false, error: "Usia pemilih belum 18 tahun." }, { status: 403 });
    }

    // Satu orang satu suara: cek penanda dulu, baru catat.
    // Pagar kerasnya adalah unique index (voting_id, ip_address) —
    // lihat supabase/tahap2-voting.sql, perlu dijalankan sekali di dashboard.
    const { data: sudah } = await db
      .from("vote_record").select("id")
      .eq("voting_id", votingId).eq("ip_address", warga.id).limit(1);
    if (sudah && sudah.length > 0) {
      return NextResponse.json({ ok: false, error: "Hak suara sudah digunakan." }, { status: 409 });
    }

    const { error: errPenanda } = await db.from("vote_record").insert({
      voting_id: votingId,
      kk_id: warga.kk_id,
      ip_address: warga.id,
    });
    if (errPenanda) {
      // Unique violation = suara ganda yang lolos cek di atas (balapan).
      if (errPenanda.code === "23505") {
        return NextResponse.json({ ok: false, error: "Hak suara sudah digunakan." }, { status: 409 });
      }
      return serverError("Gagal menyimpan suara. Coba lagi.");
    }

    const { error: errHitung } = await db
      .from("pilihan_voting")
      .update({ jumlah_vote: (pilihan.jumlah_vote ?? 0) + 1 })
      .eq("id", pilihanId);
    if (errHitung) {
      // Penanda sudah tercatat tapi hitungan gagal: laporkan jujur,
      // jangan biarkan pemilih mencoba lagi (akan ditolak ganda).
      return serverError("Suara tercatat sebagai sudah memilih, tetapi hitungan gagal diperbarui. Hubungi panitia.");
    }

    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}
