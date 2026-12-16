// GET /api/voting/dpt — jumlah pemilih terdaftar (angka saja, tanpa data warga),
// total dan per RT untuk penyebut partisipasi. DPT = orang unik 18+
// menurut tanggal lahir tercatat (dedupe sama seperti kesiapan admin).
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { kesiapanDptPerRt } from "../_server";

export async function GET() {
  try {
    const perRt = await kesiapanDptPerRt(getSupabaseAdmin());
    return NextResponse.json({
      ok: true,
      total_dpt: perRt.reduce((s, r) => s + r.dpt, 0),
      per_rt: perRt.map((r) => ({ rt: r.rt, dpt: r.dpt })),
    });
  } catch {
    return serverError();
  }
}
