-- Pembagian Zakat jalur tanpa penerima KK (Ubay 17 Des 2026 01:30
-- WIB): setoran beras ke desa dan catatan sendiri cukup judul +
-- alasan, tidak wajib pilih nama penerima KK. Jalankan sekali di
-- Supabase SQL Editor proyek ciburial-eco-digital. Stok/saldo tetap
-- dijaga server, semua masuk audit zakat, RLS tetap aktif.

alter table public.pengambilan_zakat
  alter column kk_id drop not null;

alter table public.pengambilan_zakat enable row level security;
