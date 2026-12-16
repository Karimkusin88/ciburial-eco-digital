-- Menu Infaq sendiri di admin Zakat (17 Des 2026, arahan Ubay):
-- pencatatan dan penyaluran infaq terpisah tegas dari zakat.
-- Jalankan sekali di Supabase SQL Editor proyek ciburial-eco-digital.
-- RLS aktif tanpa policy publik: hanya server (service role).

create table if not exists public.infaq (
  id uuid primary key default gen_random_uuid(),
  tahun int not null,
  arah text not null check (arah in ('masuk', 'keluar')),
  kk_id uuid references public.keluarga(id) on delete set null,
  nama text not null default 'Hamba Allah',
  nominal bigint not null check (nominal > 0),
  metode text not null default 'tunai',
  peruntukan text,
  penyalur text,
  catatan text,
  status text not null default 'aktif'
    check (status in ('aktif', 'dibatalkan')),
  dicatat_oleh text,
  tgl date not null default current_date,
  created_at timestamptz not null default now()
);
create index if not exists infaq_tahun_idx on public.infaq (tahun, created_at desc);

alter table public.infaq enable row level security;
