// POST /api/posyandu/laporan-wa { anak_id?, kk_id?, kunci, tanggal }
// Dipanggil admin kader sesudah mencatat imunisasi / layanan /
// rujukan dari halaman admin (timbangan kiosk + admin memanggil
// lib-nya langsung di server). Isi pesan dan nomor tujuan selalu
// disusun server dari database — klien hanya menyebut peristiwa apa
// yang baru dicatat. Dedupe per kunci peristiwa di wa_pengingat_log.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import { adminSessionFromRequest, sesiBoleh } from "@/lib/admin-auth";
import { kirimLaporanPosyanduWa } from "@/lib/posyandu-laporan-wa-server";

export async function POST(req: NextRequest) {
  const sesi = await adminSessionFromRequest(req);
  if (!sesi) return NextResponse.json({ ok: false, error: "Sesi admin tidak valid." }, { status: 401 });
  if (!sesiBoleh(sesi, ["layanan"]))
    return NextResponse.json({ ok: false, error: "Laporan Posyandu adalah tugas Layanan Warga." }, { status: 403 });
  const email = sesi.email;
  if (!isServiceRoleReady()) {
    return NextResponse.json({ ok: false, error: "Layanan sedang tidak tersedia." }, { status: 503 });
  }
  const body = await readJson(req);
  const anakId = body?.anak_id ? parseUuid(body.anak_id) : null;
  const kkId = body?.kk_id ? parseUuid(body.kk_id) : null;
  const kunci = typeof body?.kunci === "string" ? body.kunci.trim() : "";
  const tanggal = typeof body?.tanggal === "string" ? body.tanggal.slice(0, 10) : "";
  if ((!anakId && !kkId) || !/^(timbangan|imunisasi|layanan|rujukan):[A-Za-z0-9:._-]{1,120}$/.test(kunci) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    return NextResponse.json({ ok: false, error: "Data laporan tidak valid." }, { status: 400 });
  }
  const hasil = await kirimLaporanPosyanduWa(getSupabaseAdmin(), {
    anakId, kkId, kunciPeristiwa: kunci, tanggal, dikirimOleh: email,
  });
  return NextResponse.json({ ok: true, ...hasil });
}
