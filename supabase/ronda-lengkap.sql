-- Ronda lengkap: regu bergilir, petugas terjadwal per malam, status
-- izin/sakit/tukar/kontribusi, laporan kejadian patroli.
-- Jalankan sekali di Supabase SQL Editor. Semua tabel RLS aktif tanpa
-- policy publik: hanya server (service role) yang membaca/menulis.
-- Kode toleran sebelum SQL ini jalan (fitur regu menampilkan pemberitahuan),
-- tetapi tap khusus petugas terjadwal baru menegak setelah tabel ini ada
-- dan admin mengisi regu.

create table if not exists public.regu_ronda (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  urutan int not null default 0,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.anggota_regu_ronda (
  id uuid primary key default gen_random_uuid(),
  regu_id uuid not null references public.regu_ronda(id) on delete cascade,
  anggota_id uuid not null references public.anggota_kk(id) on delete cascade,
  kk_id uuid,
  nama text not null,
  ketua boolean not null default false,
  created_at timestamptz not null default now(),
  unique (regu_id, anggota_id)
);
create index if not exists anggota_regu_ronda_regu_idx
  on public.anggota_regu_ronda (regu_id);

-- Petugas satu malam: snapshot anggota regu saat jadwal dibuat/diterapkan,
-- supaya perubahan regu sesudahnya tidak mengubah sejarah malam itu.
-- status: terjadwal | hadir | izin | sakit | tukar | kontribusi | alpa
create table if not exists public.petugas_ronda (
  id uuid primary key default gen_random_uuid(),
  jadwal_id uuid not null references public.jadwal_ronda(id) on delete cascade,
  anggota_id uuid references public.anggota_kk(id) on delete set null,
  kk_id uuid,
  nama text not null,
  regu_nama text,
  status text not null default 'terjadwal',
  catatan text,
  pengganti_anggota_id uuid,
  pengganti_nama text,
  kontribusi_rp int,
  dicatat_oleh text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (jadwal_id, anggota_id)
);
create index if not exists petugas_ronda_jadwal_idx
  on public.petugas_ronda (jadwal_id);
create index if not exists petugas_ronda_anggota_idx
  on public.petugas_ronda (anggota_id, created_at desc);

create table if not exists public.laporan_ronda (
  id uuid primary key default gen_random_uuid(),
  jadwal_id uuid not null references public.jadwal_ronda(id) on delete cascade,
  anggota_id uuid,
  kk_id uuid,
  nama text,
  jenis text not null default 'lainnya',
  isi text not null,
  lokasi text,
  status text not null default 'baru',
  dicatat_oleh text,
  created_at timestamptz not null default now()
);
create index if not exists laporan_ronda_jadwal_idx
  on public.laporan_ronda (jadwal_id, created_at desc);

alter table public.jadwal_ronda
  add column if not exists regu_id uuid references public.regu_ronda(id) on delete set null;
alter table public.jadwal_ronda
  add column if not exists regu_nama text;

alter table public.absensi_ronda
  add column if not exists petugas_id uuid;
alter table public.absensi_ronda
  add column if not exists telat boolean not null default false;
alter table public.absensi_ronda
  add column if not exists catatan text;

alter table public.regu_ronda enable row level security;
alter table public.anggota_regu_ronda enable row level security;
alter table public.petugas_ronda enable row level security;
alter table public.laporan_ronda enable row level security;

-- Siaran keamanan menjelang malam (keputusan Ubay 16 Des 2026): pengingat
-- keamanan rumah sendiri untuk semua warga, DIKENDALIKAN admin (aktif/mati,
-- hari kirim, isi pesan) agar tidak mengganggu tiap hari tanpa kendali.
-- Terpisah dari WA pribadi petugas terjadwal dan dari siaran darurat.
create table if not exists public.pengaturan_ronda (
  id int primary key check (id = 1),
  siaran_keamanan_aktif boolean not null default false,
  -- Hari kirim format JS getDay: 0=Minggu ... 6=Sabtu, pisah koma.
  siaran_keamanan_hari text not null default '1,2,3,4,5,6,0',
  siaran_keamanan_pesan text,
  diubah_oleh text,
  updated_at timestamptz not null default now()
);
insert into public.pengaturan_ronda (id) values (1) on conflict (id) do nothing;

create table if not exists public.siaran_keamanan_log (
  id uuid primary key default gen_random_uuid(),
  tanggal date not null default current_date,
  sumber text not null default 'jadwal',
  pesan text not null,
  dikirim_oleh text not null,
  jumlah_tujuan int not null default 0,
  jumlah_terkirim int not null default 0,
  jumlah_gagal int not null default 0,
  created_at timestamptz not null default now()
);
-- Siaran terjadwal maksimal sekali sehari, apa pun yang terjadi.
create unique index if not exists siaran_keamanan_jadwal_harian
  on public.siaran_keamanan_log (tanggal) where sumber = 'jadwal';

alter table public.pengaturan_ronda enable row level security;
alter table public.siaran_keamanan_log enable row level security;
