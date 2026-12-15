// GET /api/bank-sampah/ringkasan — agregat publik Bank Sampah.
// Hanya total kg, jumlah setoran, deret 6 bulan, dan daftar jenis
// sampah aktif (nama, kategori, poin/kg). Tidak ada nama warga/KK.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { deretEnamBulan } from "@/lib/angka";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "bank-sampah", 60)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const [setorRes, jenisRes] = await Promise.all([
      db.from("setor_sampah").select("tanggal, berat_kg").limit(10000),
      db.from("jenis_sampah").select("nama, kategori, poin_per_kg, aktif").order("nama"),
    ]);
    if (setorRes.error || jenisRes.error) return serverError();
    const setor = setorRes.data ?? [];
    const totKg = setor.reduce((s: number, x: any) => s + (Number(x.berat_kg) || 0), 0);
    const deret = deretEnamBulan(setor, (s: any) => s.tanggal, (s: any) => Number(s.berat_kg) || 0, new Date());
    const jenis = (jenisRes.data ?? [])
      .filter((j: any) => j.aktif !== false)
      .map((j: any) => ({ nama: j.nama, kategori: j.kategori, poinPerKg: Number(j.poin_per_kg) || 0 }));
    return NextResponse.json({
      ok: true,
      totKg,
      jumlahSetoran: setor.length,
      sampahKg: deret.map((b) => b.total),
      sampahLbl: deret.map((b) => b.label),
      jenis,
    });
  } catch {
    return serverError();
  }
}
