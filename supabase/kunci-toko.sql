-- KUNCI TOKO — jalankan di Supabase Dashboard > SQL Editor.
-- Masalah: policy baca anon pada tabel toko membuat siapa pun (anon key
-- publik) bisa membaca SEMUA kolom toko, termasuk nfc_uid, nfc_uid_hash,
-- no_wa penjual, dan saldo. RLS PostgreSQL tidak bisa membatasi per kolom,
-- jadi jalur publik dipindah ke view toko_publik berisi kolom aman saja
-- dan hanya toko berstatus aktif.
--
-- URUTAN WAJIB:
--   1. Deploy dulu kode yang membaca toko_publik (app/page.tsx +
--      app/toko/[id]/page.tsx; kode itu toleran sebelum view ada).
--   2. BARU jalankan file ini. Bila SQL jalan sebelum deploy, kode lama
--      yang masih select * / embed toko(*) akan gagal membaca toko.
--
-- Yang TIDAK berubah: login penjual (NFC/OTP) dan panel admin berjalan
-- lewat server service role yang melewati RLS, jadi tidak terpengaruh.
-- File ini idempoten: aman dijalankan ulang.

begin;

alter table public.toko enable row level security;

-- 1. View publik: kolom aman saja, hanya toko aktif (toko nonaktif tidak
--    bisa dibuka lewat tautan langsung maupun daftar marketplace).
--    security_barrier mencegah fungsi buatan pengguna menyelinap membaca
--    baris di luar filter status. View sengaja BUKAN security_invoker:
--    ia berjalan dengan hak pemilik view sehingga anon bisa membaca view
--    tanpa policy apa pun pada tabel toko di bawahnya.
create or replace view public.toko_publik
  with (security_barrier = true) as
  select id, nama_toko, deskripsi, foto_toko, status
  from public.toko
  where status = 'aktif';

revoke all on table public.toko_publik from public;
grant select on table public.toko_publik to anon, authenticated;

-- 2. Cabut policy lama yang memberi anon/public/authenticated akses baca
--    (atau semua operasi) ke tabel toko. Nama policy lama tidak semuanya
--    diketahui dari kode (publik_baca_toko dari kunci-rls.sql,
--    admin_all_toko sudah dicabut kunci-rls-final.sql), jadi dicabut
--    dinamis dari pg_policies. Policy khusus service_role tidak disentuh
--    (service role memang melewati RLS).
do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'toko'
      and cmd in ('SELECT', 'ALL')
      and roles && array['anon', 'public', 'authenticated']::name[]
  loop
    execute format('drop policy if exists %I on public.toko', p.policyname);
  end loop;
end $$;

-- Policy tulis anon (insert/update/delete) juga tidak boleh tersisa:
-- semua tulis toko lewat server (admin/seller, service role).
do $$
declare
  p record;
begin
  for p in
    select policyname
    from pg_policies
    where schemaname = 'public'
      and tablename = 'toko'
      and roles && array['anon', 'public']::name[]
  loop
    execute format('drop policy if exists %I on public.toko', p.policyname);
  end loop;
end $$;

-- 3. Sabuk kedua: cabut hak tabel langsung dari anon/authenticated.
--    Tanpa grant ini, policy yang kelak tak sengaja dibuat pun tidak
--    langsung membuka tabel. (Grant bawaan Supabase memberi hak penuh ke
--    anon/authenticated dan selama ini hanya RLS yang menahan.)
revoke all on table public.toko from anon, authenticated;

commit;

-- Minta PostgREST memuat ulang skema agar view baru langsung terbaca REST API.
notify pgrst, 'reload schema';

-- Verifikasi setelah jalan:
--   select * from public.toko_publik limit 5;               -- toko aktif saja
--   select policyname, cmd, roles from pg_policies
--     where schemaname = 'public' and tablename = 'toko';   -- harus kosong
--   -- Dari luar (anon key): GET /rest/v1/toko?select=*        -> 401/403
--   --                        GET /rest/v1/toko_publik?select=* -> 200, kolom aman
