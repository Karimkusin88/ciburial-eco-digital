// GET /api/transparansi — buku kas publik lewat server (service role).
// Tabel transaksi tidak lagi bisa dibaca anon (RLS audit 16 Des 2026);
// halaman Transparansi/beranda mengambilnya dari sini. Hanya kolom
// yang memang tampil di buku kas publik yang dikirim.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "transparansi", 120)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("transaksi")
      .select("id, tanggal, keterangan, kategori, tipe, jumlah")
      .order("tanggal", { ascending: false })
      .limit(1000);
    if (error) return serverError();
    return NextResponse.json({ ok: true, transaksi: data ?? [] });
  } catch {
    return serverError();
  }
}
