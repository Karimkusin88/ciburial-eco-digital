// Route migrasi SEMENTARA: sesuaikan harga poin enam hadiah Tukar Poin
// ke konversi 1 poin = Rp500 (keputusan Ubay 19 Des 2026).
// Paket Sembako 200 poin, tetap tampil, isi tidak dikarang.
// Stok dan saldo tidak disentuh.
// Route ini dihapus segera setelah migrasi terverifikasi.
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";

const TOKEN = "vlz637W6688pq54yqZ3YmlPOW6tKcCO";

const HARGA_BARU: Record<string, number> = {
  "Pulsa Rp10.000": 22,
  "Beras 1kg": 30,
  "Gula 1kg": 40,
  "Minyak Goreng 1L": 40,
  "Tarik Tunai Rp 20.000": 40,
  "Pulsa Rp25.000": 52,
  "Paket Sembako": 200,
};

export async function POST(req: Request) {
  if (req.headers.get("x-migrasi-token") !== TOKEN) {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const db = getSupabaseAdmin();
  const hasil: unknown[] = [];
  for (const [nama, poin] of Object.entries(HARGA_BARU)) {
    const { data, error } = await db
      .from("katalog_hadiah")
      .update({ poin_dibutuhkan: poin })
      .eq("nama", nama)
      .select("nama, kategori, poin_dibutuhkan, stok, aktif");
    if (error) {
      return NextResponse.json(
        { ok: false, nama, error: error.message, hasil },
        { status: 500 },
      );
    }
    hasil.push(...(data ?? []));
  }
  const { data: semua } = await db
    .from("katalog_hadiah")
    .select("nama, kategori, poin_dibutuhkan, stok, aktif")
    .order("poin_dibutuhkan");
  return NextResponse.json({ ok: true, diperbarui: hasil, katalog: semua });
}
