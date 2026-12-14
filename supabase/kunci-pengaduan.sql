-- KUNCI PENGADUAN + CABUT INSERT ANON (reviews/orders/suara_voting)
-- Jalankan di Supabase Dashboard > SQL Editor.
--
-- URUTAN DEPLOY (penting, jangan dibalik):
--   1. Deploy dulu kode yang memindahkan pengaduan ke API server
--      (app/api/pengaduan/route.ts + halaman /pengaduan yang memanggilnya).
--      Pesanan, ulasan, dan suara voting juga sudah lewat API server
--      (/api/pesanan/buat, /api/pesanan/review, /api/voting/suara),
--      semuanya memakai service role yang melewati RLS.
--   2. Pastikan halaman /pengaduan live bisa kirim + baca daftar,
--      dan pesanan/ulasan/voting tetap jalan.
--   3. Baru jalankan file ini. Setelah ini, browser dengan kunci anon
--      tidak bisa lagi membaca/mengirim pengaduan langsung, dan tidak
--      bisa menyisipkan ulasan/pesanan/suara voting palsu langsung.
--   Kalau file ini dijalankan sebelum langkah 1 live, halaman
--   pengaduan lama (yang masih menyentuh tabel langsung) akan gagal
--   kirim dan gagal memuat daftar sampai deploy selesai.
--
-- Kode lacak laporan (CBR-XXXXXXXX) diturunkan server dari id laporan,
-- jadi tidak perlu kolom baru. Kolom tanggapan dipastikan ada di sini.

-- 0. Kolom tanggapan admin (aman dijalankan berulang).
alter table if exists pengaduan add column if not exists tanggapan text;

-- 1. Pengaduan: anon/authenticated nol akses. Semua policy lama dicabut,
--    apa pun namanya; akses hanya service role (API server + panel admin).
alter table if exists pengaduan enable row level security;
do $$
declare p record;
begin
  if to_regclass('public.pengaduan') is not null then
    for p in
      select policyname from pg_policies
      where schemaname = 'public' and tablename = 'pengaduan'
    loop
      execute format('drop policy if exists %I on public.pengaduan', p.policyname);
    end loop;
  end if;
end $$;
revoke all on table pengaduan from anon, authenticated;

-- 2. Cabut insert anon/public pada reviews, orders_marketplace,
--    suara_voting (bila tabel/policy-nya ada). Policy BACA publik
--    (mis. ulasan produk) tidak disentuh. Insert yang sah sudah lewat
--    API server dengan service role dan pemeriksaan bukti beli /
--    Kartu Warga, jadi tidak ada jalur warga yang putus.
do $$
declare
  t text;
  p record;
begin
  foreach t in array array['reviews', 'orders_marketplace', 'suara_voting']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      for p in
        select policyname from pg_policies
        where schemaname = 'public'
          and tablename = t
          and cmd in ('INSERT', 'ALL')
          and (roles && array['anon', 'public']::name[])
      loop
        execute format('drop policy if exists %I on public.%I', p.policyname, t);
      end loop;
      execute format('revoke insert on table public.%I from anon', t);
    end if;
  end loop;

  -- Ulasan produk memang dibaca publik. Bila baca publiknya selama ini
  -- menumpang RLS mati / policy ALL yang baru dicabut di atas, pasang
  -- policy SELECT eksplisit supaya ulasan tidak ikut hilang.
  if to_regclass('public.reviews') is not null and not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'reviews'
      and cmd = 'SELECT'
      and (roles && array['anon', 'public']::name[])
  ) then
    execute 'create policy publik_baca_reviews on public.reviews
             for select to anon using (true)';
  end if;
end $$;

-- Catatan: policy ALL untuk anon pada tabel di atas ikut dicabut karena
-- ALL mencakup insert. Khusus reviews, policy baca publik dipasang
-- ulang otomatis di atas bila belum ada. orders_marketplace dan
-- suara_voting memang tidak untuk dibaca anon.

-- 3. Verifikasi setelah jalan (hasilnya: pengaduan tanpa policy sama
--    sekali; reviews/orders_marketplace/suara_voting tanpa policy
--    INSERT/ALL untuk anon/public):
--    select tablename, policyname, cmd, roles from pg_policies
--    where schemaname = 'public'
--      and tablename in ('pengaduan','reviews','orders_marketplace','suara_voting')
--    order by tablename, cmd;
