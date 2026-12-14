-- TOKEN VERSI PENJUAL — pencabutan sesi toko.
-- Jalankan di Supabase Dashboard > SQL Editor.
--
-- Token sesi penjual (lib/seller-server.ts) menandatangani token_versi
-- toko. Admin menonaktifkan toko menaikkan token_versi, sehingga token
-- lama langsung tidak berlaku walau belum kedaluwarsa (7 hari).
-- Sebelum file ini dijalankan kode tetap jalan: kolom belum ada dibaca
-- sebagai versi 1 di jalur buat token maupun verifikasi.

alter table toko add column if not exists token_versi int default 1;

-- Baris lama yang NULL (bila kolom pernah dibuat tanpa default) = versi 1.
update toko set token_versi = 1 where token_versi is null;
