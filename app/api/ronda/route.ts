// GET /api/ronda — jadwal ronda mendatang (tanpa data warga)
// GET /api/ronda?jadwal_id=... — daftar hadir jadwal itu (nama + waktu,
// memang ditampilkan di layar kiosk pos ronda)
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { parseUuid, serverError } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  try {
    const db = getSupabaseAdmin();
    const jadwalId = parseUuid(req.nextUrl.searchParams.get("jadwal_id"));

    if (jadwalId) {
      const { data } = await db
        .from("absensi_ronda")
        .select("id, nama, metode, waktu_tap")
        .eq("jadwal_id", jadwalId)
        .order("waktu_tap", { ascending: false });
      return NextResponse.json({ ok: true, hadir: data ?? [] });
    }

    const hariIni = new Date().toISOString().split("T")[0];
    const { data } = await db
      .from("jadwal_ronda")
      .select("id, tanggal, rt, jam_mulai, jam_selesai")
      .gte("tanggal", hariIni)
      .order("tanggal", { ascending: true })
      .limit(5);
    return NextResponse.json({ ok: true, jadwal: data ?? [] });
  } catch {
    return serverError();
  }
}
