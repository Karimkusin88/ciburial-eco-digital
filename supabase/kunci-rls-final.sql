-- KUNCI RLS FINAL berdasarkan policy yang benar-benar hidup (83 policy, 14 Des 2026)
-- Semua policy ALL/DELETE untuk public dicabut. Baca publik hanya tabel umum.
-- Tabel warga/posyandu/zakat/voting/pengaduan/user_learning/pembeli: anon nol akses.

drop policy if exists admin_all_absensi on absensi_ronda;
drop policy if exists admin_all_posyandu on anak_posyandu;
drop policy if exists admin_all_anggota on anggota_kk;
drop policy if exists admin_all_buku on buku_perpustakaan;
drop policy if exists admin_all_dok on dokumen_hub;
drop policy if exists admin_all_dokumen on dokumen_hub;
drop policy if exists admin_all_galeri on galeri_hub;
drop policy if exists admin_all_imunisasi on imunisasi;
drop policy if exists public_read_imunisasi on imunisasi;
drop policy if exists admin_all_lab on inventaris_lab;
drop policy if exists admin_all_ronda on jadwal_ronda;
drop policy if exists admin_all_katalog on katalog_buku;
drop policy if exists allow_all_kegiatan on kegiatan;
drop policy if exists admin_all_keluarga on keluarga;
drop policy if exists admin_all_lab on lab_komputer;
drop policy if exists admin_all_notif on notifikasi_log;
drop policy if exists admin_all_orders on orders_marketplace;
drop policy if exists public_read_own_orders on orders_marketplace;
drop policy if exists admin_all_pembeli on pembeli;
drop policy if exists public_read_pembeli on pembeli;
drop policy if exists admin_all_pengaduan on pengaduan;
drop policy if exists "Izinkan publik baca pengambilan" on pengambilan_zakat;
drop policy if exists "Izinkan publik insert pengambilan" on pengambilan_zakat;
drop policy if exists admin_all_tukar on penukaran_poin;
drop policy if exists pub_w_pv on pilihan_voting;
drop policy if exists allow_all_produk on produk;
drop policy if exists admin_all_reviews on reviews;
drop policy if exists public_all_pinjam on riwayat_pinjam_buku;
drop policy if exists admin_all_riwayat_poin on riwayat_poin;
drop policy if exists public_read_riwayat_poin on riwayat_poin;
drop policy if exists admin_all_saldo on saldo_poin;
drop policy if exists public_all_sesi on sesi_komputer;
drop policy if exists admin_all_sesi on sesi_learning;
drop policy if exists public_read_sesi on sesi_learning;
drop policy if exists admin_all_sampah on setor_sampah;
drop policy if exists public_read_suara on suara_voting;
drop policy if exists "Kasih Akses Hapus" on testimoni;
drop policy if exists admin_all_toko on toko;
drop policy if exists allow_all_transaksi on transaksi;
drop policy if exists admin_all_tumbuh on tumbuh_kembang;
drop policy if exists admin_all_ul on user_learning;
drop policy if exists public_read_ul on user_learning;
drop policy if exists admin_all_video on video_pembelajaran;
drop policy if exists pub_r_vr on vote_record;
drop policy if exists pub_w_vr on vote_record;
drop policy if exists admin_all_voting_mgmt on voting;
drop policy if exists pub_w_v on voting;
drop policy if exists admin_all_zakat on zakat_fitrah;

-- Yang tersisa untuk publik: baca kegiatan, produk, toko, pilihan_voting,
-- transaksi, pengumuman, katalog, galeri, dokumen, buku, video, testimoni,
-- donasi, program_donasi, reviews, jenis_sampah, katalog_hadiah;
-- kirim pengaduan, donasi, orders, reviews, suara_voting (insert saja).
-- Catatan: insert suara_voting/orders tetap publik sampai dipindah ke server;
-- itu risiko sisa yang diterima sementara, bukan kebocoran data warga.
