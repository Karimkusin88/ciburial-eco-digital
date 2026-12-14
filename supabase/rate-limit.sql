-- RATE LIMIT PERSISTEN (OPSIONAL) — tabel rate_limit_hit
-- Jalankan di Supabase Dashboard > SQL Editor bila ingin batas
-- percobaan yang bertahan antar-instance serverless (mis. kirim
-- pengaduan, verifikasi Kartu Warga). Tanpa tabel ini kode tetap
-- jalan dengan batas in-memory per instance (lib/api-guard.ts:
-- rateLimitedPersisten toleran bila tabel belum ada).
--
-- Isi tabel hanya hash berkunci (bukan IP/UID mentah) + waktu.
-- Tidak ada policy anon/authenticated: hanya service role server.

create table if not exists rate_limit_hit (
  id bigint generated always as identity primary key,
  bucket text not null,
  kunci_hash text not null,
  dibuat_pada timestamptz not null default now()
);

create index if not exists rate_limit_hit_bucket_kunci_waktu
  on rate_limit_hit (bucket, kunci_hash, dibuat_pada desc);

alter table rate_limit_hit enable row level security;
revoke all on table rate_limit_hit from anon, authenticated;

-- Bersih-bersih berkala (jalankan manual sesekali, atau jadwalkan
-- pg_cron bila tersedia): baris lebih tua dari sehari tidak dipakai
-- lagi oleh jendela rate limit mana pun.
--   delete from rate_limit_hit where dibuat_pada < now() - interval '1 day';
