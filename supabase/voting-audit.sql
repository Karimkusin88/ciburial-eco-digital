-- Log audit E-Voting terpisah dari agenda.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor.
-- Kode situs tetap jalan sebelum file ini dijalankan: audit sementara
-- menempel di metadata agenda. Sesudah tabel ini ada, audit baru masuk
-- ke sini dan tidak ikut terhapus bersama agenda.
create table if not exists public.voting_audit_log (
  id uuid primary key default gen_random_uuid(),
  voting_id uuid not null,
  aksi text not null,
  aktor text not null,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists voting_audit_log_agenda
  on public.voting_audit_log (voting_id, created_at);
alter table public.voting_audit_log enable row level security;
-- Tanpa policy publik: hanya service role (server) yang bisa baca/tulis.
