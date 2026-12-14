// POST /api/voting/hapus-agenda { voting_id } — sesi admin wajib.
// Hapus agenda beserta anak-anaknya (pilihan, penanda pemilih, dan
// suara_voting bila tabelnya ada) aman FK. Jalur utama RPC
// hapus_agenda_voting (supabase/voting-atomik.sql, satu transaksi);
// fallback berurutan memeriksa error tiap langkah dan berhenti sebelum
// agenda dihapus bila ada langkah yang gagal.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
} from "@/lib/admin-auth";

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
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const votingId = parseUuid(body?.voting_id);
  if (!votingId) return balas({ ok: false, error: "Agenda tidak valid." }, 400);

  try {
    const db = getSupabaseAdmin();
    const { data: agenda } = await db.from("voting").select("id").eq("id", votingId).maybeSingle();
    if (!agenda) return balas({ ok: false, error: "Agenda tidak ditemukan." }, 404);

    const rpc = await db.rpc("hapus_agenda_voting", { p_voting_id: votingId });
    if (!rpc.error) return balas({ ok: true, msg: "Agenda beserta pilihan dan riwayat pemilihnya dihapus." });
    const rpcBelumAda = rpc.error.code === "PGRST202" || rpc.error.code === "42883" ||
      /hapus_agenda_voting/.test(rpc.error.message ?? "");
    if (!rpcBelumAda) return balas({ ok: false, error: "Gagal menghapus agenda. Coba lagi." }, 503);

    // Fallback: anak dulu, agenda terakhir; berhenti di kegagalan pertama.
    for (const tabel of ["vote_record", "pilihan_voting"] as const) {
      const { error } = await db.from(tabel).delete().eq("voting_id", votingId);
      if (error) {
        return balas({ ok: false, error: `Gagal menghapus data terkait (${tabel}); agenda belum dihapus.` }, 503);
      }
    }
    // suara_voting mungkin tidak ada / tidak punya voting_id: abaikan
    // hanya bila tabel/kolomnya memang tidak ada.
    const suara = await db.from("suara_voting").delete().eq("voting_id", votingId);
    if (suara.error && !["42P01", "42703", "PGRST204", "PGRST205"].includes(suara.error.code ?? "")) {
      return balas({ ok: false, error: "Gagal menghapus data suara terkait; agenda belum dihapus." }, 503);
    }
    const { error: errAgenda } = await db.from("voting").delete().eq("id", votingId);
    if (errAgenda) {
      return balas({ ok: false, error: "Data terkait terhapus, tetapi agenda gagal dihapus. Coba hapus lagi." }, 503);
    }
    return balas({ ok: true, msg: "Agenda beserta pilihan dan riwayat pemilihnya dihapus." });
  } catch {
    return balas({ ok: false, error: "Gagal menghapus agenda. Coba lagi." }, 503);
  }
}
