// GET /api/voting/dpt — jumlah pemilih terdaftar (angka saja, tanpa data warga).
// DPT = orang unik berusia 18+ menurut tanggal lahir tercatat:
//  - anggota_kk 18+, didedupe per (KK, nama ternormalisasi, tgl lahir)
//    agar baris anggota ganda tidak menghitung orang yang sama dua kali;
//  - kepala keluarga 18+ yang belum punya baris anggota kepala di KK-nya
//    (kartu KK-nya tetap bisa memilih sebagai dirinya).
// Tanggal lahir kosong tidak dihitung — umurnya tidak bisa diverifikasi.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { serverError } from "@/lib/api-guard";
import { umurOrNull } from "@/lib/warga-server";

async function ambilSemua(db: ReturnType<typeof getSupabaseAdmin>, tabel: string, kolom: string) {
  const semua: any[] = [];
  for (let dari = 0; ; dari += 1000) {
    const { data, error } = await db.from(tabel).select(kolom).range(dari, dari + 999);
    if (error) throw error;
    semua.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return semua;
}

export async function GET() {
  try {
    const db = getSupabaseAdmin();
    const [anggota, keluarga] = await Promise.all([
      ambilSemua(db, "anggota_kk", "id, kk_id, nama, tgl_lahir, hubungan"),
      ambilSemua(db, "keluarga", "id, kepala_keluarga, tgl_lahir_kepala"),
    ]);

    const orang = new Set<string>();
    const kkPunyaKepalaAnggota = new Set<string>();
    for (const a of anggota) {
      if (a.hubungan === "kepala") kkPunyaKepalaAnggota.add(a.kk_id);
      const umur = umurOrNull(a.tgl_lahir);
      if (umur === null || umur < 18) continue;
      const nama = String(a.nama ?? "").trim().toLowerCase().replace(/\s+/g, " ");
      orang.add(`${a.kk_id}|${nama}|${String(a.tgl_lahir).slice(0, 10)}`);
    }
    for (const kk of keluarga) {
      if (kkPunyaKepalaAnggota.has(kk.id)) continue;
      const umur = umurOrNull(kk.tgl_lahir_kepala);
      if (umur === null || umur < 18) continue;
      orang.add(`kk|${kk.id}`);
    }

    return NextResponse.json({ ok: true, total_dpt: orang.size });
  } catch {
    return serverError();
  }
}
