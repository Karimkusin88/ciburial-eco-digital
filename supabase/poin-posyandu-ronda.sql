-- POIN POSYANDU & RONDA — penerima poin disimpan di catatan asal.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor. Kode API toleran
-- sebelum kolom ini ada (insert tanpa kolom penerima), tetapi selama
-- belum dijalankan, hapus timbangan/absensi lama mengandalkan pencocokan
-- riwayat_poin dan baris baru tidak menyimpan penerima aslinya.
--
-- poin_diberi SENGAJA tanpa default: baris lama = NULL (tidak diketahui,
-- dicocokkan ke riwayat), baris baru selalu ditulis eksplisit 0 atau
-- jumlah poin yang benar-benar diberikan.

alter table if exists tumbuh_kembang
  add column if not exists anggota_id uuid references anggota_kk(id) on delete set null;
alter table if exists tumbuh_kembang
  add column if not exists poin_diberi integer;

alter table if exists absensi_ronda
  add column if not exists anggota_id uuid references anggota_kk(id) on delete set null;
alter table if exists absensi_ronda
  add column if not exists poin_diberi integer;

-- Dedupe poin harian membaca riwayat per orang + kelompok sumber + hari.
create index if not exists riwayat_poin_dedupe_harian
  on riwayat_poin (anggota_id, sumber, created_at);
