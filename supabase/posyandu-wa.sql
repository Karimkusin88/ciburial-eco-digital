-- Posyandu lengkap + fondasi WA warga + siaran darurat.
-- Jalankan sekali di Supabase SQL Editor. Semua tabel RLS aktif
-- tanpa policy publik: hanya server (service role) yang membaca.
-- Nomor WA lengkap TIDAK disimpan di log, cukup 4 digit terakhir.

create table if not exists public.wa_pengingat_log (
  id uuid primary key default gen_random_uuid(),
  kunci text not null unique,
  layanan text not null,
  anggota_id uuid,
  kk_id uuid,
  tujuan_akhir4 text,
  status text not null default 'mengirim',
  pesan_ringkas text,
  dikirim_oleh text,
  created_at timestamptz not null default now()
);

create table if not exists public.siaran_darurat_log (
  id uuid primary key default gen_random_uuid(),
  kejadian text not null,
  lokasi text,
  pesan text not null,
  dikirim_oleh text not null,
  jumlah_tujuan int not null default 0,
  jumlah_terkirim int not null default 0,
  jumlah_gagal int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.layanan_posyandu (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  jenis text not null,
  anak_id uuid references public.anak_posyandu(id) on delete set null,
  anggota_id uuid,
  kk_id uuid,
  catatan text,
  data jsonb not null default '{}'::jsonb,
  dibuat_oleh text,
  created_at timestamptz not null default now()
);
create index if not exists layanan_posyandu_tanggal_idx
  on public.layanan_posyandu (tanggal desc);
create index if not exists layanan_posyandu_anak_idx
  on public.layanan_posyandu (anak_id, tanggal desc);

create table if not exists public.rujukan_posyandu (
  id uuid primary key default gen_random_uuid(),
  anak_id uuid not null references public.anak_posyandu(id) on delete cascade,
  tanggal date not null default current_date,
  alasan text not null,
  tujuan text not null default 'Bidan / Puskesmas',
  status text not null default 'dirujuk',
  catatan text,
  tindak_lanjut text,
  dibuat_oleh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists rujukan_posyandu_anak_idx
  on public.rujukan_posyandu (anak_id, tanggal desc);

alter table public.wa_pengingat_log enable row level security;
alter table public.siaran_darurat_log enable row level security;
alter table public.layanan_posyandu enable row level security;
alter table public.rujukan_posyandu enable row level security;
