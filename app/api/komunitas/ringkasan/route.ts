// GET /api/komunitas/ringkasan — agregat publik Denyut Nadi Ciburial.
// Hanya hitungan; tidak ada nama, tanggal lahir, atau baris warga yang
// keluar dari server.
//
// Satu sumber angka (A16), sama dengan dashboard admin:
// - jiwa/laki/perempuan dari anggota_kk (gender dinormalisasi lib/angka;
//   yang tidak pasti = belumTercatat, tidak ditebak)
// - sampah dari setor_sampah (bukan saldo turunan KK); grafik tepat
//   6 bulan kalender terakhir, kronologis, bulan kosong = 0
// - gizi dari timbangan TERAKHIR tiap anak di tumbuh_kembang; anak yang
//   belum pernah ditimbang dihitung terpisah, bukan "normal"
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { hitungGender, deretEnamBulan } from "@/lib/angka";

// Cache memori per instance 60 detik (lihat catatan di
// app/api/transparansi/route.ts).
let cache: { waktu: number; isi: unknown } | null = null;

export async function GET(req: NextRequest) {
  if (rateLimited(req, "komunitas", 60)) return tooMany();
  if (cache && Date.now() - cache.waktu < 60_000) {
    return NextResponse.json(cache.isi, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const [kkRes, angRes, anakRes, tkRes, sampahRes, kasRes] = await Promise.all([
      db.from("keluarga").select("id", { count: "exact", head: true }),
      db.from("anggota_kk").select("tgl_lahir, hubungan, jenis_kelamin").limit(10000),
      db.from("anak_posyandu").select("id").limit(10000),
      db.from("tumbuh_kembang").select("anak_id, status_gizi, tanggal")
        .order("tanggal", { ascending: false }).limit(10000),
      db.from("setor_sampah").select("tanggal, berat_kg").limit(10000),
      // Saldo kas: agregat publik yang sama dengan tab Transparansi
      // (masuk - keluar); hanya jumlahnya yang keluar dari server.
      db.from("transaksi").select("tipe, jumlah").limit(10000),
    ]);
    if (kkRes.error || angRes.error || anakRes.error || tkRes.error || sampahRes.error || kasRes.error) {
      return serverError();
    }

    const angs = angRes.data ?? [];
    const now = new Date();
    const umur = (tgl: string | null) => {
      if (!tgl) return -1;
      const d = new Date(tgl);
      if (Number.isNaN(d.getTime())) return -1;
      const a = now.getFullYear() - d.getFullYear();
      return now.getMonth() < d.getMonth() || (now.getMonth() === d.getMonth() && now.getDate() < d.getDate()) ? a - 1 : a;
    };
    const { laki, perempuan, belumTercatat } = hitungGender(angs);
    const balita = angs.filter((a: any) => { const u = umur(a.tgl_lahir); return u >= 0 && u <= 5; }).length;
    const lansia = angs.filter((a: any) => umur(a.tgl_lahir) >= 60).length;

    // Sampah: total semua setoran + deret 6 bulan terakhir dari tabel yang sama.
    const setor = sampahRes.data ?? [];
    const totKg = setor.reduce((s: number, x: any) => s + (Number(x.berat_kg) || 0), 0);
    const deret = deretEnamBulan(setor, (s: any) => s.tanggal, (s: any) => Number(s.berat_kg) || 0, now);
    const sampah6Kg = deret.reduce((s, b) => s + b.total, 0);

    // Gizi: status timbangan terakhir per anak. Nilai lama
    // "risiko"/"stunting" dipetakan ke kurang/buruk; kosong tidak
    // dihitung normal.
    const anakIds = new Set((anakRes.data ?? []).map((a: any) => a.id));
    const terakhir = new Map<string, string>();
    for (const r of tkRes.data ?? []) {
      if (r.anak_id && anakIds.has(r.anak_id) && !terakhir.has(r.anak_id)) {
        terakhir.set(r.anak_id, String(r.status_gizi ?? "").trim().toLowerCase());
      }
    }
    const hitung = (...status: string[]) =>
      Array.from(terakhir.values()).filter((v) => status.includes(v)).length;
    const anakNormal = hitung("normal");
    const anakRisiko = hitung("kurang", "risiko");
    const anakStunting = hitung("buruk", "stunting");
    const anakLebih = hitung("lebih");
    const anakBelumDitimbang = Math.max(0, anakIds.size - terakhir.size);

    const kas = kasRes.data ?? [];
    const saldoKas =
      kas.filter((t: any) => t.tipe === "masuk").reduce((sum: number, t: any) => sum + (Number(t.jumlah) || 0), 0) -
      kas.filter((t: any) => t.tipe === "keluar").reduce((sum: number, t: any) => sum + (Number(t.jumlah) || 0), 0);

    const isi = {
      ok: true,
      saldoKas,
      kk: kkRes.count ?? 0,
      jiwa: angs.length,
      laki,
      perempuan,
      belumTercatat,
      balita,
      lansia,
      totKg,
      sampah6Kg,
      anakTotal: anakIds.size,
      anakNormal,
      anakRisiko,
      anakStunting,
      anakLebih,
      anakBelumDitimbang,
      sampahKg: deret.map((b) => b.total),
      sampahLbl: deret.map((b) => b.label),
    };
    cache = { waktu: Date.now(), isi };
    return NextResponse.json(isi, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  } catch {
    return serverError();
  }
}
