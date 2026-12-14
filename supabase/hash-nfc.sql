-- HASH ID KARTU NFC — jalankan SEKALI di Supabase Dashboard > SQL Editor.
-- BELUM dijalankan. Aman dijalankan kapan saja: kode API sudah toleran
-- sebelum kolom ini ada (fallback ke nfc_id polos), dan kartu fisik yang
-- beredar tidak berubah — yang di-hash hanya salinan UID di database.
--
-- Urutan transisi:
--   1. Jalankan file ini (kolom + backfill hash dari UID lama).
--   2. Deploy kode yang mencari lewat hash lebih dulu, fallback polos,
--      dan mengisi hash saat fallback berhasil (sudah termasuk tahap ini).
--   3. Pantau beberapa minggu: pastikan tidak ada lagi kartu yang hanya
--      ketemu lewat fallback (cek: baris nfc_id terisi tapi nfc_id_hash
--      kosong harus nol setelah backfill; kartu baru wajib diisi hash-nya
--      oleh admin saat pendaftaran).
--   4. BARU setelah itu kolom polos boleh dikosongkan manual:
--        update anggota_kk set nfc_id = null where nfc_id_hash is not null;
--        update keluarga   set nfc_id = null where nfc_id_hash is not null;
--        update toko       set nfc_uid = null where nfc_uid_hash is not null;
--      Jangan jalankan langkah 4 sebelum langkah 1-3 terverifikasi,
--      dan jangan hapus kolomnya dulu (rollback masih mungkin).

create extension if not exists pgcrypto;

alter table if exists anggota_kk add column if not exists nfc_id_hash text;
alter table if exists keluarga   add column if not exists nfc_id_hash text;
alter table if exists toko       add column if not exists nfc_uid_hash text;

-- Backfill: SHA-256 hex dari UID ternormalisasi (buang non-heksadesimal,
-- huruf besar) — persis sama dengan hashNfcId() di lib/nfc-hash.ts.
update anggota_kk
set nfc_id_hash = encode(digest(upper(regexp_replace(nfc_id, '[^0-9a-fA-F]', '', 'g')), 'sha256'), 'hex')
where nfc_id is not null and nfc_id <> '' and nfc_id_hash is null;

update keluarga
set nfc_id_hash = encode(digest(upper(regexp_replace(nfc_id, '[^0-9a-fA-F]', '', 'g')), 'sha256'), 'hex')
where nfc_id is not null and nfc_id <> '' and nfc_id_hash is null;

update toko
set nfc_uid_hash = encode(digest(upper(regexp_replace(nfc_uid, '[^0-9a-fA-F]', '', 'g')), 'sha256'), 'hex')
where nfc_uid is not null and nfc_uid <> '' and nfc_uid_hash is null;

create unique index if not exists anggota_kk_nfc_id_hash_key
  on anggota_kk (nfc_id_hash) where nfc_id_hash is not null;
create unique index if not exists keluarga_nfc_id_hash_key
  on keluarga (nfc_id_hash) where nfc_id_hash is not null;
create unique index if not exists toko_nfc_uid_hash_key
  on toko (nfc_uid_hash) where nfc_uid_hash is not null;

-- Verifikasi setelah jalan (semua harus 0):
-- select count(*) from anggota_kk where nfc_id is not null and nfc_id_hash is null;
-- select count(*) from keluarga   where nfc_id is not null and nfc_id_hash is null;
-- select count(*) from toko       where nfc_uid is not null and nfc_uid_hash is null;
