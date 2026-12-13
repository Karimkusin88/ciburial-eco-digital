// GET /api/voting/dpt — jumlah pemilih terdaftar (angka saja, tanpa data warga)
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";

export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const { count } = await db
      .from("anggota_kk")
      .select("id", { count: "exact", head: true });
    return NextResponse.json({ ok: true, total_dpt: count ?? 0 });
  } catch {
    return serverError();
  }
}
