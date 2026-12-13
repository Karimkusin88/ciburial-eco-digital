-- KUNCI RLS CIBURIAL — jalankan di Supabase Dashboard > SQL Editor
-- Prinsip: publik hanya boleh BACA tabel yang memang publik.
-- Semua tulis dan semua data warga hanya lewat server (service role)
-- atau pengguna terautentikasi. PIN admin di tampilan BUKAN keamanan.

-- 1. Aktifkan RLS di semua tabel sensitif
alter table if exists keluarga enable row level security;
alter table if exists anggota_kk enable row level security;
alter table if exists anak_posyandu enable row level security;
alter table if exists tumbuh_kembang enable row level security;
alter table if exists imunisasi enable row level security;
alter table if exists pengaduan enable row level security;
alter table if exists zakat_fitrah enable row level security;
alter table if exists pengambilan_zakat enable row level security;
alter table if exists user_learning enable row level security;
alter table if exists pembeli enable row level security;
alter table if exists orders_marketplace enable row level security;
alter table if exists riwayat_poin enable row level security;
alter table if exists saldo_poin enable row level security;
alter table if exists penukaran_poin enable row level security;
alter table if exists absensi_ronda enable row level security;
alter table if exists jadwal_ronda enable row level security;
alter table if exists setor_sampah enable row level security;
alter table if exists voting enable row level security;
alter table if exists pilihan_voting enable row level security;
alter table if exists vote_record enable row level security;
alter table if exists transaksi enable row level security;
alter table if exists kegiatan enable row level security;
alter table if exists produk enable row level security;
alter table if exists toko enable row level security;

-- 2. Cabut policy terbuka lama (sesuaikan nama bila berbeda di dashboard;
--    cek dulu: select tablename, policyname, cmd, qual from pg_policies
--    where schemaname = 'public';)
drop policy if exists anon_write_kegiatan on kegiatan;
drop policy if exists anon_write_produk on produk;
drop policy if exists anon_write_transaksi on transaksi;
drop policy if exists anon_write_voting on voting;
drop policy if exists anon_write_pilihan on pilihan_voting;
drop policy if exists anon_write_vote_record on vote_record;

-- 3. Publik hanya baca tabel yang memang untuk umum
drop policy if exists publik_baca_kegiatan on kegiatan;
create policy publik_baca_kegiatan on kegiatan for select to anon using (true);
drop policy if exists publik_baca_produk on produk;
create policy publik_baca_produk on produk for select to anon using (true);
drop policy if exists publik_baca_toko on toko;
create policy publik_baca_toko on toko for select to anon using (true);
drop policy if exists publik_baca_pilihan on pilihan_voting;
create policy publik_baca_pilihan on pilihan_voting for select to anon using (true);
drop policy if exists publik_baca_transaksi on transaksi;
create policy publik_baca_transaksi on transaksi for select to anon using (true);

-- 4. Pengaduan: publik boleh KIRIM, tidak boleh baca daftar
drop policy if exists publik_kirim_pengaduan on pengaduan;
create policy publik_kirim_pengaduan on pengaduan for insert to anon with check (true);

-- 5. Tabel warga/posyandu/zakat/user_learning/pembeli/vote_record:
--    TIDAK ada policy anon sama sekali = anon tidak bisa apa-apa.
--    Akses hanya service role (server) yang melewati RLS.
--    CATATAN: halaman voting/posyandu/ronda/zakat/admin yang sekarang
--    membaca tabel ini dari browser akan berhenti menampilkan data
--    sampai dipindahkan ke API route server. Itu disengaja:
--    lebih baik kosong daripada bocor.

-- 6. Verifikasi setelah jalan:
--    select tablename, policyname, cmd, roles from pg_policies
--    where schemaname = 'public' order by tablename;
