-- PASSWORD PENJUAL — jalankan di Supabase Dashboard > SQL Editor.
-- Penjual mengatur/mereset password-nya sendiri dari dashboard
-- (verifikasi OTP ke nomor WA terdaftar, atau password lama).
-- Yang disimpan hanya hash scrypt (lib/password-penjual.ts), tidak
-- pernah password polos. Login: /api/auth/seller-login-password.
--
-- Sebelum file ini dijalankan kode tetap jalan: login password dan
-- atur password menjawab "belum diaktifkan", login OTP/NFC tidak
-- terpengaruh. Tabel toko sudah terkunci dari anon/authenticated oleh
-- supabase/kunci-toko.sql, jadi kolom ini hanya terbaca service role.
-- File ini idempoten: aman dijalankan ulang.

alter table public.toko add column if not exists password_hash text;

comment on column public.toko.password_hash is
  'Hash scrypt password penjual (diatur sendiri dari dashboard). Jangan pernah diisi password polos.';

notify pgrst, 'reload schema';

-- Verifikasi setelah jalan:
--   select column_name from information_schema.columns
--     where table_schema = 'public' and table_name = 'toko'
--       and column_name = 'password_hash';   -- 1 baris
