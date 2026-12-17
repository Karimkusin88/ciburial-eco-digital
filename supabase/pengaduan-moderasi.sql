-- Moderasi pengaduan Ciburial (persetujuan Ubay 17 Des 2026).
-- Laporan baru tidak langsung tayang publik: tampil_publik=false sampai
-- admin membaca dan menayangkannya di /admin/pengaduan.
-- Laporan lama yang sudah telanjur tayang dibiarkan tayang (backfill
-- hanya saat kolom pertama kali dibuat, jadi SQL ini aman dijalankan
-- ulang tanpa menayangkan laporan yang sedang tertahan moderasi).
-- Jalankan sekali di SQL Editor Supabase proyek ciburial-eco-digital.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'pengaduan'
      and column_name = 'tampil_publik'
  ) then
    alter table public.pengaduan
      add column tampil_publik boolean not null default false;
    update public.pengaduan set tampil_publik = true;
  end if;
end $$;

alter table public.pengaduan enable row level security;

-- Verifikasi: kolom ada, RLS aktif, hitungan tayang vs tertahan.
-- select column_name, data_type, column_default
--   from information_schema.columns
--  where table_schema='public' and table_name='pengaduan'
--    and column_name='tampil_publik';
-- select tampil_publik, count(*) from public.pengaduan group by 1;
