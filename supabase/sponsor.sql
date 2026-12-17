-- Sponsor dashboard utama Ciburial (17 Des 2026, arahan Ubay):
-- strip kecil "Didukung oleh", sponsor pertama IYS Works.
-- Jalankan sekali di Supabase SQL Editor proyek ciburial-eco-digital.
-- RLS aktif tanpa policy publik: hanya server (service role).

create table if not exists public.sponsor (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  perusahaan text not null default '',
  logo_url text not null,
  tautan text not null default '',
  urutan int not null default 1,
  aktif boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists sponsor_urutan_idx
  on public.sponsor (aktif, urutan, created_at);

alter table public.sponsor enable row level security;

insert into public.sponsor (nama, perusahaan, logo_url, tautan, urutan, aktif)
select 'IYS Works', 'PT Intikarya Yasa Sejahtera',
       '/sponsor-iys-works.png', 'https://www.iys.works', 1, true
where not exists (
  select 1 from public.sponsor where nama = 'IYS Works'
);
