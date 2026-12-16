-- Marketplace ala Tokopedia: berat produk, info ekspedisi di pesanan,
-- dan tabel tarif ongkir yang bisa diubah admin.
-- Kode situs tetap jalan sebelum SQL ini dijalankan (ada fallback);
-- jalankan di Supabase SQL Editor supaya berat & tarif bisa diatur.

alter table public.produk
  add column if not exists berat_gram integer,
  add column if not exists stok integer;

alter table public.orders_marketplace
  add column if not exists desa text,
  add column if not exists kecamatan text,
  add column if not exists kode_pos text,
  add column if not exists kota text,
  add column if not exists provinsi text,
  add column if not exists ekspedisi text,
  add column if not exists estimasi_kirim text,
  add column if not exists berat_total_gram integer,
  add column if not exists no_resi text;

-- Tarif ongkir per ekspedisi per zona. Baris di sini menimpa tabel
-- bawaan lib/ongkir.ts. Zona: garut, jabar, jabodetabek, jawa,
-- sumatera, bali_nusa, kalimantan, sulawesi, papua_maluku.
-- ekspedisi_id: jne-reg, jnt-ez, sicepat-reg, anteraja-reg, pos-kilat.
create table if not exists public.tarif_ongkir (
  ekspedisi_id text not null,
  zona text not null,
  harga_kg_pertama integer not null,
  harga_kg_berikut integer not null,
  estimasi text,
  aktif boolean not null default true,
  primary key (ekspedisi_id, zona)
);
alter table public.tarif_ongkir enable row level security;
-- Tanpa policy publik: hanya service role (server situs) yang membaca,
-- admin mengubah lewat Supabase Table Editor.
