-- Kolom nomor resi pesanan marketplace. Kode situs jalan tanpa kolom
-- ini (fallback), tetapi resi baru bisa disimpan/ditampilkan sesudah
-- SQL ini dijalankan di Supabase SQL Editor.
alter table public.orders_marketplace
  add column if not exists no_resi text;
