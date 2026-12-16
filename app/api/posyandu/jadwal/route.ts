// GET /api/posyandu/jadwal — jadwal Posyandu terdekat (publik,
// dari kalender kegiatan; tanpa data warga).
import { NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { jadwalPosyanduTerdekat } from "@/lib/posyandu-server";

export async function GET() {
  if (!isServiceRoleReady()) return NextResponse.json({ ok: true, jadwal: [] });
  try {
    return NextResponse.json({ ok: true, jadwal: await jadwalPosyanduTerdekat(getSupabaseAdmin()) });
  } catch {
    return NextResponse.json({ ok: true, jadwal: [] });
  }
}
