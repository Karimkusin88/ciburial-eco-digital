// POST /api/voting/hapus-agenda { voting_id } — sesi admin wajib.
// Agenda yang sudah punya suara atau sudah tutup TIDAK bisa dihapus
// atau dikosongkan. Agenda belum bersuara dihapus lunak (soft-delete)
// agar jejak auditnya tetap tersimpan. Aturan sama dengan
// /api/voting/admin aksi "hapus".
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { encodeDeskripsiVoting, parseDeskripsiVoting } from "@/lib/voting-meta";
import { KOLOM_AGENDA, catatAudit, sinkronTutupOtomatis, totalSuaraAgenda, type AgendaRow } from "../_server";

export async function POST(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  const balas = (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const votingId = parseUuid(body?.voting_id);
  if (!votingId) return balas({ ok: false, error: "Agenda tidak valid." }, 400);

  try {
    const db = getSupabaseAdmin();
    const { data } = await db.from("voting").select(KOLOM_AGENDA).eq("id", votingId).maybeSingle();
    if (!data) return balas({ ok: false, error: "Agenda tidak ditemukan." }, 404);
    const agenda = await sinkronTutupOtomatis(db, data as AgendaRow);
    const { teks, meta } = parseDeskripsiVoting(agenda.deskripsi);
    if (meta.terhapus) return balas({ ok: false, error: "Agenda tidak ditemukan." }, 404);
    const total = await totalSuaraAgenda(db, votingId);
    if (total.partisipasi > 0 || total.hitungan > 0) {
      return balas({ ok: false, error: "Agenda terkunci: sudah ada suara masuk, agenda tidak bisa dihapus atau dikosongkan." }, 409);
    }
    if (agenda.status === "tutup") {
      return balas({ ok: false, error: "Agenda yang sudah tutup tidak bisa dihapus, hasil dan jejaknya disimpan." }, 409);
    }
    const metaBaru = { ...meta, terhapus: true };
    const deskripsiAudit = await catatAudit(db,
      { ...agenda, deskripsi: encodeDeskripsiVoting(teks, metaBaru) },
      {
        pada: new Date().toISOString(), aktor: sesi.email, aksi: "hapus-agenda",
        detail: "Agenda belum bersuara dihapus (jejak audit disimpan).",
      });
    const { error } = await db.from("voting").update({
      status: "draft",
      deskripsi: deskripsiAudit ?? encodeDeskripsiVoting(teks, metaBaru),
    }).eq("id", votingId);
    if (error) return balas({ ok: false, error: "Gagal menghapus agenda." }, 503);
    return balas({ ok: true, msg: "Agenda dihapus." });
  } catch {
    return balas({ ok: false, error: "Gagal menghapus agenda." }, 503);
  }
}
