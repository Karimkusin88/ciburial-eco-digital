-- Pembagian Zakat dobel/tripel per KK (setuju Ubay 17 Des 2026).
-- Jalankan sekali di Supabase SQL Editor proyek ciburial-eco-digital.
-- Jatah atas nama KK, tiap jalur tercatat sendiri dengan alasan
-- (miskin, rajin bantu masjid, panitia, setoran beras ke desa),
-- termasuk catatan kosong berjudul bebas yang admin beri judul
-- sendiri. Indeks unik lama (satu penyerahan per KK per tipe per
-- tahun) dicabut; anti kepencet dobel dijaga server per jalur +
-- judul + alasan yang persis sama. Stok dan saldo tetap dijaga
-- server, semua masuk audit zakat.

alter table public.pengambilan_zakat
  add column if not exists jalur text not null default 'utama';
alter table public.pengambilan_zakat
  add column if not exists judul text;
alter table public.pengambilan_zakat
  add column if not exists alasan text;

update public.pengambilan_zakat
  set jalur = 'utama'
  where jalur is null or jalur = '';

drop index if exists public.pengambilan_zakat_aktif_unik;

create index if not exists pengambilan_zakat_kk_tahun_tipe_idx
  on public.pengambilan_zakat (kk_id, tahun, tipe);

alter table public.pengambilan_zakat enable row level security;
