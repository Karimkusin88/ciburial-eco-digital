// GET /api/zakat/ringkasan — transparansi zakat agregat saja:
// stok, uang masuk/keluar/sisa, target pro-rata, asnaf agregat,
// pengaturan tahunan. Tanpa nama keluarga/mustahiq.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { ringkasanZakat } from "@/lib/zakat-server";

export async function GET() {
  try {
    const r = await ringkasanZakat(getSupabaseAdmin());
    return NextResponse.json({
      ok: true,
      tahun: r.tahun,
      musim: r.pengaturan.musim,
      pengaturan: r.pengaturan,
      totalTerkumpulBeras: r.berasMasukKg,
      totalDisalurkanBeras: r.berasKeluarKg,
      stokBeras: r.stokBerasKg,
      targetJatahBeras: r.targetJatahKg,
      faktorProRata: r.faktorProRata,
      jatahAktualPerJiwa: r.jatahAktualPerJiwa,
      totalUangZakat: r.uangFitrah,
      totalZakatMal: r.uangMal,
      totalInfaq: r.infaq,
      infaqTerkumpul: r.infaqMasuk,
      infaqTersalurkan: r.infaqKeluar,
      saldoInfaq: r.saldoInfaq,
      totalUangMasuk: r.uangMasuk,
      totalUangKeluar: r.uangKeluar,
      sisaUang: r.sisaUang,
      totalSantunanDisalurkan: r.santunanKeluar,
      kkMustahiq: r.kkMustahiq,
      jiwaMustahiq: r.jiwaMustahiq,
      perAsnaf: r.perAsnaf,
    });
  } catch {
    return serverError();
  }
}
