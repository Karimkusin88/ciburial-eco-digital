// lib/supabase.ts — client publik (anon key) untuk browser.
// HANYA untuk tabel yang memang publik (kegiatan, produk, transaksi,
// voting, pilihan_voting, pengumuman, katalog, galeri, dsb).
// Tabel warga TIDAK boleh diakses dari sini: RLS sudah dikunci dan
// aksesnya lewat API routes server (lib/supabase-server.ts).
//
// Env:
//   NEXT_PUBLIC_SUPABASE_URL
//   NEXT_PUBLIC_SUPABASE_ANON_KEY

import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const isSupabaseReady = () => Boolean(url && key);
export const supabase = isSupabaseReady()
  ? createClient(url, key)
  : createClient("https://placeholder.supabase.co", "placeholder");
