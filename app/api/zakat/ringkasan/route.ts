// GET /api/zakat/ringkasan — total transparansi zakat (angka saja)
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";

const TAHUN_INI = 2026;

export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const [{ data: zakat }, { data: ambil }] = await Promise.all([
      db.from("zakat_fitrah").select("jenis, nominal_kg, infaq_uang").eq("tahun", TAHUN_INI),
      db.from("pengambilan_zakat").select("tipe, jumlah").eq("tahun", TAHUN_INI),
    ]);
    const totalTerkumpulBeras = (zakat ?? [])
      .filter((z) => z.jenis === "beras")
      .reduce((s, z) => s + Number(z.nominal_kg ?? 0), 0);
    const totalDisalurkanBeras = (ambil ?? [])
      .filter((p) => p.tipe === "zakat_beras")
      .reduce((s, p) => s + Number(p.jumlah ?? 0), 0);
    const totalInfaq = (zakat ?? []).reduce((s, z) => s + Number(z.infaq_uang ?? 0), 0);
    return NextResponse.json({ ok: true, totalTerkumpulBeras, totalDisalurkanBeras, totalInfaq });
  } catch {
    return serverError();
  }
}
