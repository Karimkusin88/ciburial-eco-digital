// GET /api/komunitas/ringkasan — agregat publik Denyut Nadi Ciburial.
// Hanya hitungan; tidak ada nama, tanggal lahir, atau baris warga yang
// keluar dari server.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "komunitas", 60)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const sejak = new Date(Date.now() - 180 * 864e5).toISOString().split("T")[0];
    const [kkRes, angRes, spRes, anakRes, sampahRes] = await Promise.all([
      db.from("keluarga").select("id", { count: "exact", head: true }),
      db.from("anggota_kk").select("tgl_lahir, hubungan, jenis_kelamin"),
      db.from("saldo_poin").select("total_setor_kg"),
      db.from("anak_posyandu").select("status_gizi"),
      db.from("setor_sampah").select("tanggal, berat_kg").gte("tanggal", sejak),
    ]);
    if (kkRes.error || angRes.error) return serverError();

    const angs = angRes.data ?? [];
    const now = new Date();
    const umur = (tgl: string | null) => {
      if (!tgl) return -1;
      const d = new Date(tgl);
      if (Number.isNaN(d.getTime())) return -1;
      const a = now.getFullYear() - d.getFullYear();
      return now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate()) ? a - 1 : a;
    };
    const isP = (a: any) =>
      a.jenis_kelamin
        ? ["perempuan", "P", "p"].includes(a.jenis_kelamin)
        : ["istri", "mertua", "nenek"].includes(a.hubungan);
    const perempuan = angs.filter(isP).length;
    const balita = angs.filter((a: any) => { const u = umur(a.tgl_lahir); return u >= 0 && u <= 5; }).length;
    const lansia = angs.filter((a: any) => umur(a.tgl_lahir) >= 60).length;
    const totKg = (spRes.data ?? []).reduce((s: number, x: any) => s + Number(x.total_setor_kg ?? 0), 0);

    const anakRows = anakRes.data ?? [];
    const anakNormal = anakRows.filter((a: any) => !a.status_gizi || a.status_gizi === "normal").length;
    const anakRisiko = anakRows.filter((a: any) => a.status_gizi === "risiko").length;
    const anakStunting = anakRows.filter((a: any) => a.status_gizi === "stunting").length;

    const byBulan = new Map<string, number>();
    for (const s of sampahRes.data ?? []) {
      const b = new Date((s as any).tanggal).toLocaleDateString("id-ID", { month: "short" });
      byBulan.set(b, (byBulan.get(b) ?? 0) + Number((s as any).berat_kg ?? 0));
    }
    const entries = Array.from(byBulan.entries()).slice(-6);

    return NextResponse.json({
      ok: true,
      kk: kkRes.count ?? 0,
      jiwa: angs.length,
      laki: angs.length - perempuan,
      perempuan,
      balita,
      lansia,
      totKg,
      anakNormal,
      anakRisiko,
      anakStunting,
      sampahKg: entries.length ? entries.map(([, v]) => v) : [0, 0, 0, 0, 0, 0],
      sampahLbl: entries.length ? entries.map(([b]) => b) : ["", "", "", "", "", ""],
    });
  } catch {
    return serverError();
  }
}
