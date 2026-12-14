// GET /api/zakat/ringkasan — total transparansi zakat tahun berjalan
// (WIB), angka saja tanpa data keluarga.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { tahunIniWib } from "@/lib/zakat-server";

export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const tahun = tahunIniWib();
    const [{ data: zakat, error: errZakat }, { data: ambil, error: errAmbil }] = await Promise.all([
      db.from("zakat_fitrah").select("jenis, nominal_kg, nominal_uang, infaq_uang").eq("tahun", tahun),
      db.from("pengambilan_zakat").select("tipe, jumlah").eq("tahun", tahun),
    ]);
    if (errZakat || errAmbil) return serverError();

    const jumlah = (rows: any[] | null, saring: (r: any) => boolean, kolom: string) =>
      (rows ?? []).filter(saring).reduce((s, r) => s + (Number(r[kolom]) || 0), 0);

    return NextResponse.json({
      ok: true,
      tahun,
      totalTerkumpulBeras: jumlah(zakat, (z) => z.jenis === "beras", "nominal_kg"),
      totalDisalurkanBeras: jumlah(ambil, (p) => p.tipe === "zakat_beras", "jumlah"),
      // Uang zakat hanya dari setoran jenis uang; nominal_uang setoran
      // beras adalah nilai setara, bukan uang diterima.
      totalUangZakat: jumlah(zakat, (z) => z.jenis === "uang", "nominal_uang"),
      totalInfaq: jumlah(zakat, () => true, "infaq_uang"),
      totalSantunanDisalurkan: jumlah(ambil, (p) => p.tipe === "santunan_uang", "jumlah"),
    });
  } catch {
    return serverError();
  }
}
