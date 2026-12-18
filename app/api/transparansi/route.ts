// GET /api/transparansi — buku kas publik lewat server (service role).
// Tabel transaksi tidak lagi bisa dibaca anon (RLS audit 16 Des 2026);
// halaman Transparansi/beranda mengambilnya dari sini. Hanya kolom
// yang memang tampil di buku kas publik yang dikirim.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";
import { keteranganPublik } from "@/lib/donasi";

// Cache memori per instance 60 detik: Supabase sedang lambat
// (TTFB API 1,8-3,5 dtk) dan header s-maxage saja tidak cukup
// menahan hit berulang ke database.
let cache: { waktu: number; isi: unknown } | null = null;

export async function GET(req: NextRequest) {
  if (rateLimited(req, "transparansi", 120)) return tooMany();
  if (cache && Date.now() - cache.waktu < 60_000) {
    return NextResponse.json(cache.isi, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" },
    });
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("transaksi")
      .select("id, tanggal, keterangan, kategori, tipe, jumlah")
      .order("tanggal", { ascending: false })
      .order("id", { ascending: false })
      .limit(1000);
    if (error) return serverError();
    // Agregat seluruh ledger di server: saldo tidak terpotong
    // jendela 1.000 baris riwayat. saldoAwal = saldo sebelum
    // jendela riwayat, untuk saldo berjalan yang benar.
    const { data: semua, error: errSemua } = await db
      .from("transaksi")
      .select("tipe, jumlah")
      .order("tanggal", { ascending: false })
      .order("id", { ascending: false })
      .limit(100000);
    if (errSemua) return serverError();
    let totalMasuk = 0, totalKeluar = 0, saldoAwal = 0;
    (semua ?? []).forEach((t, i) => {
      const j = Number(t.jumlah) || 0;
      if (t.tipe === "masuk") totalMasuk += j; else totalKeluar += j;
      if (i >= 1000) saldoAwal += t.tipe === "masuk" ? j : -j;
    });
    // ID order di keterangan hanya untuk dedupe webhook di database;
    // publik melihat nama donatur, bukan ID panjang.
    const transaksi = (data ?? []).map((t) => {
      let keterangan = keteranganPublik(t.keterangan);
      // Donatur transaksi ini meminta nama tampil publiknya diganti
      // menjadi Ethan. Catatan database dan ID pembayaran internal
      // tidak diubah; hanya nama pada respons publik yang disamarkan.
      if (
        t.id === 48 &&
        t.tanggal === "2026-12-19" &&
        t.kategori === "Donasi Online" &&
        t.tipe === "masuk" &&
        Number(t.jumlah) === 12157
      ) {
        keterangan = keterangan.replace(
          /^Donasi PayPal dari .+? sebesar US\$1\.00 \(bersih US\$0\.66 sesudah fee PayPal\)/,
          "Donasi PayPal dari Ethan sebesar US$1.00 (bersih US$0.66 sesudah fee PayPal)"
        );
      }
      return { ...t, keterangan };
    });
    const isi = { ok: true, transaksi, totalMasuk, totalKeluar, saldoAwal };
    cache = { waktu: Date.now(), isi };
    return NextResponse.json(
      isi,
      { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } }
    );
  } catch {
    return serverError();
  }
}
