-- Zakat lengkap Ciburial (17 Des 2026).
-- Jalankan sekali di Supabase SQL Editor proyek ciburial-eco-digital.
-- Semua tabel baru RLS aktif tanpa policy publik: hanya server
-- (service role) yang membaca/menulis. Data mustahiq dan nomor WA
-- pembayaran online tidak pernah tampil ke publik.
-- Dana zakat terpisah tegas dari Dukung Ciburial (tabel transaksi).

create table if not exists public.pengaturan_zakat (
  tahun int primary key,
  musim text not null default '',
  kewajiban_kg_per_jiwa numeric not null default 2.5 check (kewajiban_kg_per_jiwa >= 0),
  kewajiban_uang_per_jiwa bigint not null default 40000 check (kewajiban_uang_per_jiwa >= 0),
  jatah_kg_per_jiwa numeric not null default 2.0 check (jatah_kg_per_jiwa >= 0),
  santunan_per_yatim bigint not null default 50000 check (santunan_per_yatim >= 0),
  harga_emas_per_gram bigint not null default 2483000 check (harga_emas_per_gram >= 0),
  nisab_emas_gram numeric not null default 85 check (nisab_emas_gram > 0),
  persen_amil numeric not null default 12.5 check (persen_amil between 0 and 100),
  bobot_asnaf jsonb not null default '{"fakir":1.5,"miskin":1.25,"amil":1,"muallaf":1,"riqab":1,"gharimin":1,"fisabilillah":1,"ibnu_sabil":1}'::jsonb,
  penerimaan_mulai date,
  penerimaan_selesai date,
  pembagian_tanggal date,
  diubah_oleh text,
  updated_at timestamptz not null default now()
);

create table if not exists public.zakat_mal (
  id uuid primary key default gen_random_uuid(),
  kk_id uuid references public.keluarga(id) on delete set null,
  nama text not null default 'Hamba Allah',
  tahun int not null,
  jenis text not null default 'mal'
    check (jenis in ('mal','profesi','perdagangan','fidyah','kafarat','infaq')),
  nominal bigint not null check (nominal > 0),
  metode text not null default 'tunai',
  order_id text unique,
  status text not null default 'aktif'
    check (status in ('aktif','dibatalkan','refund','chargeback')),
  catatan text,
  dicatat_oleh text,
  tgl_bayar date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists zakat_mal_tahun_idx on public.zakat_mal (tahun, created_at desc);

create table if not exists public.pembayaran_zakat_online (
  order_id text primary key,
  kk_id uuid references public.keluarga(id) on delete set null,
  nama text not null default 'Hamba Allah',
  no_wa text,
  tahun int not null,
  jenis text not null check (jenis in ('fitrah','mal','profesi','perdagangan','fidyah','kafarat','infaq')),
  nominal bigint not null check (nominal > 0),
  jumlah_jiwa int not null default 1 check (jumlah_jiwa > 0),
  status text not null default 'pending'
    check (status in ('pending','dibayar','gagal','kedaluwarsa','refund','chargeback')),
  metode_bayar text,
  dibayar_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists pembayaran_zakat_online_tahun_idx
  on public.pembayaran_zakat_online (tahun, created_at desc);

create table if not exists public.zakat_audit (
  id uuid primary key default gen_random_uuid(),
  tahun int not null,
  aksi text not null,
  oleh text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists zakat_audit_tahun_idx on public.zakat_audit (tahun, created_at desc);

-- Setoran fitrah: sumber, penanda online anti dobel, status, pencatat.
alter table public.zakat_fitrah add column if not exists sumber text not null default 'manual';
alter table public.zakat_fitrah add column if not exists order_id text;
alter table public.zakat_fitrah add column if not exists status text not null default 'aktif';
alter table public.zakat_fitrah add column if not exists dicatat_oleh text;
create unique index if not exists zakat_fitrah_order_id_unik
  on public.zakat_fitrah (order_id) where order_id is not null;

-- Penyerahan: amil tercatat, kategori asnaf, jatah ideal vs pro-rata,
-- dan pembatalan berjejak (baris tidak dihapus).
alter table public.pengambilan_zakat add column if not exists status text not null default 'aktif';
alter table public.pengambilan_zakat add column if not exists amil_nama text;
alter table public.pengambilan_zakat add column if not exists amil_email text;
alter table public.pengambilan_zakat add column if not exists kategori_asnaf text;
alter table public.pengambilan_zakat add column if not exists jatah_ideal numeric;
alter table public.pengambilan_zakat add column if not exists faktor_pro_rata numeric;
alter table public.pengambilan_zakat add column if not exists dibatalkan_oleh text;
alter table public.pengambilan_zakat add column if not exists dibatalkan_at timestamptz;
alter table public.pengambilan_zakat add column if not exists alasan_batal text;
-- Satu penyerahan aktif per KK per tipe per tahun (anti dobel di DB).
create unique index if not exists pengambilan_zakat_aktif_unik
  on public.pengambilan_zakat (kk_id, tahun, tipe) where status = 'aktif';

alter table public.pengaturan_zakat enable row level security;
alter table public.zakat_mal enable row level security;
alter table public.pembayaran_zakat_online enable row level security;
alter table public.zakat_audit enable row level security;
alter table public.zakat_fitrah enable row level security;
alter table public.pengambilan_zakat enable row level security;

insert into public.pengaturan_zakat (tahun, musim)
values (extract(year from now() at time zone 'Asia/Jakarta')::int,
        'Ramadhan ' || extract(year from now() at time zone 'Asia/Jakarta')::int)
on conflict (tahun) do nothing;

-- Revisi harga emas (Antam 16 Des 2026) untuk baris bawaan lama.
update public.pengaturan_zakat set harga_emas_per_gram = 2483000 where harga_emas_per_gram = 1400000;
