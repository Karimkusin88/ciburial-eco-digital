/* Kamus Inggris teks antarmuka beranda (app/page.tsx + komponen
   home/ui/widget terkait). Kunci = teks Indonesia persis tampil
   di DOM (fragmen JSX, placeholder, aria-label, title); nilai =
   terjemahan Inggris natural. Data warga (keterangan transaksi,
   nama kegiatan/orang) tidak dimasukkan. Teks yang sudah punya
   versi Inggris lewat t() tetap dicantumkan kunci Indonesianya. */

export const KAMUS_BERANDA: Record<string, string> = {
  /* ── app/page.tsx ── */
  "Sebagian data gagal dimuat. Yang tampil hanya data yang berhasil diambil; coba muat ulang halaman.":
    "Some data failed to load. Only successfully loaded data is shown; please reload the page.",

  /* ── components/home/TentangTab.tsx (hero + diagram) ── */
  "Ada yang membantu": "Someone helps",
  "Uangnya dicatat di buku kas": "The money is recorded in the cash book",
  "Catatannya bisa dibuka siapa saja": "Anyone can open the record",
  "Jalan kampung jadi terang: PJU": "The kampung road lights up: PJU",
  "Saluran air diperbaiki: drainase": "The water channel is repaired: drainage",
  "Sampah ditimbang di bank sampah": "Waste is weighed at the waste bank",
  "Alur bantuan kampung: ada yang membantu, uangnya dicatat di buku kas, jalan kampung jadi terang, saluran air diperbaiki, sampah ditimbang di bank sampah, catatannya bisa dibuka siapa saja":
    "Kampung support flow: someone helps, the money is recorded in the cash book, the kampung road lights up, the water channel is repaired, waste is weighed at the waste bank, and anyone can open the record",
  "Transparan. Terukur. Berdampak.": "Transparent. Measurable. Impactful.",
  "Website Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut. Di sini warga mencatat uang kampung, menjual hasil warga, dan mengurus layanan kampung.":
    "The website of Kampung Ciburial RW 08, Hanjuang Village, Bungbulang, Garut. Here residents record the kampung money, sell residents' goods, and manage kampung services.",
  "Jelajahi": "Explore",

  /* ── components/home/TentangBawah.tsx (Smart Hub) ── */
  "Pusat kendali dan layanan warga berbasis digital.":
    "A digital control center and service hub for residents.",
  "Musyawarah digital & aman": "Safe digital deliberation",
  "MUSYAWARAH": "DELIBERATION",
  "Posyandu": "Posyandu (Community Health Post)",
  "Tracking gizi & kesehatan balita": "Tracking toddler nutrition & health",
  "KESEHATAN": "HEALTH",
  "Ronda": "Night Patrol",
  "Jadwal regu, kehadiran & laporan patroli": "Patrol roster, attendance & incident reports",
  "KEAMANAN": "SECURITY",
  "Zakat": "Zakat",
  "Cek kewajiban & hak Zakat": "Check your Zakat obligations & entitlements",
  "DKM / SOSIAL": "MOSQUE BOARD / SOCIAL",
  "Layanan Aduan": "Complaint Service",
  "Lapor masalah fasilitas publik": "Report problems with public facilities",
  "RESPONS CEPAT": "FAST RESPONSE",
  "Tukar Poin": "Redeem Points",
  "Mini ATM & Poin Warga untuk semua layanan": "Mini ATM & Resident Points for all services",
  "Bank Sampah": "Waste Bank",
  "Setor sampah terpilah, jadi poin warga": "Deposit sorted waste, earn resident points",
  "LINGKUNGAN": "ENVIRONMENT",
  "Buku, video, dan dokumen warga": "Books, videos, and resident documents",
  "PENDIDIKAN": "EDUCATION",
  "BUKA": "OPEN",

  /* ── TentangBawah (donasi) ── */
  "Dukung Ciburial": "Support Ciburial",
  "Dukungan dipakai untuk program kampung, tahap ini PJU. Setiap dukungan yang masuk tercatat di buku kas Transparansi.":
    "Support is used for kampung programs, at this stage street lighting (PJU). Every contribution that comes in is recorded in the Transparency cash book.",
  "Ruang Belajar dan perpustakaan kampung": "Learning Space and kampung library",
  "Jualan warga dan bank sampah": "Residents' sales and the waste bank",
  "Keagamaan dan dana sosial": "Religious and social funds",
  "Bangunan dan lingkungan kampung": "Kampung buildings and environment",
  "Pertanian dan usaha warga": "Residents' farming and businesses",
  "Website dan publikasi": "Website and publications",
  "Tentang Kampung Ciburial": "About Kampung Ciburial",
  "Dibuat oleh": "Built by",
  "Transfer Bank": "Bank Transfer",
  "ETH, BSC, Polygon, dll": "ETH, BSC, Polygon, etc.",
  "NOMOR REKENING": "ACCOUNT NUMBER",
  "ATAS NAMA": "ACCOUNT NAME",
  "SALIN": "COPY",
  "Lihat Transparansi Dana →": "View Fund Transparency →",
  "Doa untuk Donatur": "A Prayer for Our Donors",
  "\"Ya Tuhan kami, berilah mereka kebaikan di dunia dan di akhirat, serta lindungilah dari siksa neraka.\"":
    "\"Our Lord, give them good in this world and good in the Hereafter, and shield them from the punishment of the Fire.\"",
  "Nomor Rekening (SeaBank)": "Account Number (SeaBank)",
  "Atas Nama": "Account Name",
  "SeaBank (Kode: 901) • Transfer sesama/e-wallet gratis.":
    "SeaBank (Code: 901) • Free transfers between SeaBank accounts/e-wallets.",

  /* ── TentangBawah (lokasi + story) ── */
  "Kampung Ciburial": "Kampung Ciburial",
  "di peta": "on the map",
  "Kampung Ciburial, RW 08 Desa Hanjuang, Bungbulang, Garut. Masjid Al Husain pusat ibadah warga; kegiatan kampung berjalan di Balai Warga.":
    "Kampung Ciburial, RW 08 Hanjuang Village, Bungbulang, Garut. Al Husain Mosque is the center of residents' worship; kampung activities take place at the Balai Warga (community hall).",
  "Peta Lokasi Ciburial Eco Digital": "Map of Ciburial Eco Digital's Location",
  "Cerita awalnya": "How it started",
  "Kenapa website ini dibuat": "Why this website was made",
  "Website ini dibuat untuk Kampung Ciburial RW 08. Uang yang masuk dan keluar dicatat di Transparansi, hasil warga dijual di Marketplace, dan layanan kampung — Posyandu, Ronda, Bank Sampah, Ruang Belajar — diurus dari satu tempat.":
    "This website was made for Kampung Ciburial RW 08. Money in and out is recorded in Transparency, residents' goods are sold in the Marketplace, and kampung services — Posyandu, Night Patrol, Waste Bank, Learning Space — are managed from one place.",
  "Ciburial Eco Digital adalah program digital Karang Taruna Ciburial.": "Ciburial Eco Digital is a digital program of Karang Taruna Ciburial.",
  "Founder & Builder": "Founder & Builder",
  "Saya percaya karya yang baik lahir dari keberanian memulai dan ketekunan menyelesaikannya. Tidak menunggu sempurna, tidak menunggu perintah. Dibangun dengan sabar, diuji tanpa kompromi, diperbaiki sampai layak dipakai.":
    "I believe good work is born from the courage to begin and the perseverance to see it through. Not waiting for perfection, not waiting for orders. Built patiently, tested without compromise, and refined until it is worthy of use.",
  "Maka terlahirlah Ciburial Eco Digital.": "And so, Ciburial Eco Digital was born.",

  /* ── components/home/TransparansiTab.tsx ── */
  "Butuh min. 2 bulan data untuk chart": "At least 2 months of data are needed for the chart",
  "Dana Masuk": "Funds In",
  "Dana Keluar": "Funds Out",
  "Lainnya": "Other",
  "Belum ada pengeluaran": "No expenses",
  "yang tercatat": "recorded yet",
  "total keluar": "total out",
  "jt": "M",
  "Data gagal dimuat": "Data failed to load",
  "Memuat data…": "Loading data…",
  "Transparansi": "Transparency",
  "Dana Kampung": "Village Funds",
  "Data transaksi gagal dimuat dari server, jadi angka di bawah belum bisa dipercaya. Muat ulang halaman ini sebentar lagi.":
    "Transaction data failed to load from the server, so the figures below cannot be trusted yet. Please reload this page in a moment.",
  "Memuat data transaksi dari server…": "Loading transaction data from the server…",
  "Belum ada transaksi yang tercatat di database. Angka nol di bawah adalah keadaan sebenarnya, bukan data contoh.":
    "No transactions are recorded in the database yet. The zeros below reflect the actual state, not sample data.",
  "Total Masuk": "Total In",
  "Total Keluar": "Total Out",
  "Saldo Dana": "Fund Balance",
  "Target RAB": "Budget Target",
  "Target RAB Tahap 1 (20 Titik PJU)": "Phase 1 Budget Target (20 Street Lights)",
  "Terkumpul dari donasi RAB": "Raised from budget donations",
  "dari": "of",
  "Masih butuh": "Still needs",
  "untuk tahap 1": "for phase 1",
  "Performa Aliran Dana (Per Bulan)": "Fund Flow Performance (Monthly)",
  "Distribusi Pengeluaran per Program": "Spending Distribution by Program",
  "Rincian Alokasi Dana Tahap 1": "Phase 1 Fund Allocation Details",
  "sisa": "remaining",
  "Target:": "Target:",
  "Riwayat Transaksi (": "Transaction History (",
  "semua": "all",
  "masuk": "in",
  "keluar": "out",
  "Masuk": "In",
  "Keluar": "Out",
  "↑ Masuk": "↑ In",
  "↓ Keluar": "↓ Out",
  "Memuat transaksi…": "Loading transactions…",
  "Transaksi gagal dimuat. Coba muat ulang halaman.": "Transactions failed to load. Please reload the page.",
  "Belum ada transaksi tercatat.": "No transactions recorded yet.",
  "Tanggal": "Date",
  "Keterangan": "Description",
  "Kategori": "Category",
  "Tipe": "Type",
  "Jumlah": "Amount",
  "Masuk:": "In:",
  "Keluar:": "Out:",
  "Saldo:": "Balance:",
  "Tanya soal keuangan:": "Questions about finances:",
  "Di bagian Dukung Ciburial, halaman utama": "In the Support Ciburial section on the homepage",
  "Di bagian Dukung Ciburial, halaman utama atau Proposal":
    "In the Support Ciburial section on the homepage or in the Proposal",

  /* Label alokasi RAB yang dirender TransparansiTab (dari types.tsx) */
  "Tiang PJU Stainless": "Stainless Street Light Poles",
  "20 Tiang PJU": "20 Street Light Poles",
  "Lampu PJU Cobra 50Watt": "50W Cobra Street Lights",
  "20 pcs Lampu": "20 Lights",
  "Kabel Twisted SR 2x10mm": "2x10mm Twisted SR Cable",
  "Kabel instalasi 500m": "500m installation cable",
  "Semen & Pasir": "Cement & Sand",
  "Material pondasi": "Foundation materials",
  "Cetakan PJU": "Street Light Molds",
  "Cetakan cor": "Casting molds",
  "Cat & Material": "Paint & Materials",
  "Cat & pendukung lainnya": "Paint & other supporting materials",

  /* ── components/home/ProposalTab.tsx ── */
  "Surat Pengantar": "Cover Letter",
  "Nomor: 01/CBM/III/2026  |  Hal: Permohonan Dukungan & Kolaborasi":
    "Number: 01/CBM/III/2026  |  Subject: Request for Support & Collaboration",
  "Lampiran: 1 (Satu) Berkas Proposal": "Attachment: 1 (One) Proposal Document",
  "Kepada Yth,": "To the Honorable,",
  "[Instansi / Perusahaan / Donatur]": "[Agency / Company / Donor]",
  "di Tempat. Dengan hormat,": "in Place. With respect,",
  "Puji syukur ke hadirat Tuhan Yang Maha Esa atas segala limpahan rahmat-Nya. Bersama surat ini, kami dari Karang Taruna Ciburial bermaksud menyampaikan proposal program":
    "Praise and gratitude to Almighty God for all His abundant blessings. With this letter, we at Karang Taruna Ciburial would like to present the program proposal",
  "Ciburial Eco Digital adalah program digital Karang Taruna Ciburial di Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut. Tahap pertama yang sedang kami kerjakan adalah pemasangan 20 titik PJU; rinciannya ada di Bab VI. Pengerjaannya swadaya oleh pemuda kampung, dukungan yang kami mohon adalah untuk belanja materialnya. Setiap dukungan yang masuk tercatat terbuka di halaman Transparansi website kami.":
    "Ciburial Eco Digital is a digital program of Karang Taruna Ciburial in Kampung Ciburial RW 08, Hanjuang Village, Bungbulang, Garut. The first stage we are working on is installing 20 street lights (PJU); the details are in Chapter VI. The work is done by kampung youth themselves; the support we ask for is for buying the materials. Every contribution that comes in is recorded openly on the Transparency page of our website.",
  "Ketua Karang Taruna Ciburial": "Chair of Karang Taruna Ciburial",
  "Tanda Tangan & Stempel": "Signature & Stamp",
  "Ketua DKM Ciburial": "Chair of the Ciburial Mosque Board (DKM)",
  "Mengetahui / Menyetujui": "Acknowledged / Approved",
  "Ketua RW Kp. Ciburial": "Head of the Ciburial Hamlet Community Unit (RW)",
  "Bab I — Latar Belakang": "Chapter I — Background",
  "Kampung Ciburial ada di RW 08 Desa Hanjuang, Bungbulang, Garut. Warga bertani dan beternak, tapi hasil kebun belum terjual langsung dan jalan kampung belum terang semua — itu sebabnya tahap pertama program ini adalah PJU.":
    "Kampung Ciburial is in RW 08, Hanjuang Village, Bungbulang, Garut. Residents farm and raise livestock, but garden produce is not yet sold directly and not all kampung roads are lit — that is why the first stage of this program is street lighting (PJU).",
  "Karang Taruna Ciburial menjalankan Ciburial Eco Digital untuk mengurus itu satu per satu: hasil warga dijual di Marketplace, sampah ditimbang di bank sampah, anak-anak belajar di Ruang Belajar, dan uang program dicatat terbuka di Transparansi.":
    "Karang Taruna Ciburial runs Ciburial Eco Digital to handle these one by one: residents' goods are sold in the Marketplace, waste is weighed at the waste bank, children learn in the Learning Space, and program money is recorded openly in Transparency.",
  "Tujuannya sederhana: warga bisa maju tanpa harus meninggalkan kampung dan nilai yang dijaga bersama.":
    "The goal is simple: residents can get ahead without having to leave the kampung and the values they hold together.",
  "Bab II — Tujuan Program": "Chapter II — Program Objectives",
  "Program warga": "Resident programs",
  "Kegiatan keagamaan dan sosial warga dicatat dan diumumkan lewat website, supaya jadwalnya tidak hanya beredar dari mulut ke mulut.":
    "Residents' religious and social activities are recorded and announced on the website, so schedules do not only spread by word of mouth.",
  "Jalan ke masjid terang": "A lit road to the mosque",
  "Memasang PJU di jalan yang dilalui warga menuju Masjid Al Husain. Tahap 1 sebanyak 20 titik.":
    "Installing street lights (PJU) on the road residents take to Al Husain Mosque. Stage 1 is 20 points.",
  "Anak-anak belajar": "Children learning",
  "Ruang Belajar dan perpustakaan kampung untuk anak dan pemuda: buku, video pelajaran, dan komputer.":
    "A Learning Space and kampung library for children and youth: books, lesson videos, and computers.",
  "Hasil warga terjual": "Residents' goods sold",
  "Hasil kebun dan barang warga dijual di Marketplace Ciburial, diantar kurir kampung atau ekspedisi.":
    "Garden produce and residents' goods are sold in the Ciburial Marketplace, delivered by kampung courier or shipping service.",
  "Bab III — Visi & Misi": "Chapter III — Vision & Mission",
  "Anak dan pemuda Ciburial punya tempat belajar di kampung sendiri.":
    "Ciburial's children and youth have a place to learn in their own kampung.",
  "Hasil kebun, ternak, dan produk warga bisa dijual langsung lewat Marketplace.":
    "Garden produce, livestock, and residents' products can be sold directly through the Marketplace.",
  "Uang program dicatat di buku kas yang bisa dibuka siapa saja di halaman Transparansi.":
    "Program money is recorded in a cash book anyone can open on the Transparency page.",
  "Bab IV — Program yang Dikerjakan": "Chapter IV — Featured Work Programs (5 Programs)",
  "Balai Warga dan Ruang Belajar": "Ciburial Learning Veranda & Community Hall",
  "Balai Warga dipakai untuk pengajian pemuda, perpustakaan kampung, dan kelas teknologi; Masjid Al Husain tetap pusat ibadah.":
    "An eco-friendly interaction space for youth religious study, a kampung library, and a Technology Class.",
  "Pertanian dan Pengelolaan Sampah": "Farming and Waste Management",
  "Sayur dan ternak warga dikelola bersama. Kotoran hewan jadi pupuk kompos, sampah plastik dipilah lewat bank sampah.":
    "Residents' vegetables and livestock are managed together. Animal manure becomes compost fertilizer, and plastic waste is sorted through the waste bank.",
  "PJU dan ronda kampung": "Street Light (PJU) Installation & Digital Patrol Post",
  "PJU dipasang bertahap, mulai 20 titik di RT 01 dan RT 02. Jadwal ronda dan kehadiran regu dicatat di halaman Ronda.":
    "Street lights (PJU) and a CCTV network for the neighborhood security system.",
  "Marketplace Ciburial": "Ciburial Marketplace",
  "Tempat warga menjual produk warga, hasil panen, dan produk ternak, diantar kurir kampung atau ekspedisi.":
    "A place for residents to sell local products, harvests, and livestock products, delivered by village couriers or shipping services.",
  "Dana Dukungan Terbuka": "Open Support Funds",
  "Dukungan warga dicatat terbuka. Bisa lewat QRIS atau transfer, lalu terlihat di laporan Transparansi Dana.":
    "Residents' support is recorded openly. It can come via QRIS or bank transfer, then shows up in the Fund Transparency report.",
  "Bab V — Tata Kelola & Struktur Kepengurusan": "Chapter V — Governance & Management Structure",
  "A. Dewan Pelindung & Penasihat": "A. Board of Patrons & Advisors",
  "Tokoh Agama: [Hasil Voting]": "Religious Figure: [Voting Result]",
  "B. Pengawas Dana": "B. Fund Oversight",
  "C. Tim Pelaksana Program (Karang Taruna Ciburial)": "C. Program Implementation Team (Karang Taruna Ciburial)",
  "Ketua Pelaksana : [Hasil Voting]": "Executive Chair: [Voting Result]",
  "Sekretaris & Administrasi: [Hasil Voting]": "Secretary & Administration: [Voting Result]",
  "Bendahara Program: [Hasil Voting]": "Program Treasurer: [Voting Result]",
  "D. 4 Divisi Operasional": "D. 4 Operational Divisions",
  "Keagamaan dan dana sosial — Keagamaan, Dana Sosial & Kebencanaan":
    "Outreach & Social — Religious Affairs, Social Funds & Disaster Response",
  "Infrastruktur & Lingkungan — Konstruksi Hijau & Maintenance Aset":
    "Infrastructure & Environment — Green Construction & Asset Maintenance",
  "Pertanian dan usaha warga — Pertanian Warga, Bank Sampah & UMKM":
    "Applied Economy — Resident Farming, Waste Bank & MSMEs",
  "Website dan publikasi — IT, Media, & Transparansi Publik":
    "Digital & Public Relations — IT, Media, & Public Transparency",
  "Bab VI — RAB Tahap 1 (Target Rp 12.955.000)": "Chapter VI — Phase 1 Budget (Target Rp 12,955,000)",
  "Tahap 1 memasang 20 titik PJU, mulai dari RT 01 dan RT 02. Kalau tahap ini beres dan dananya cukup, pemasangan dilanjutkan ke titik berikutnya di kampung.":
    "For this Phase 1, we will facilitate the installation of 20 Public Street Lighting (PJU) points. As an initial foothold and pilot project, the work will first focus on the RT 01 and RT 02 areas. Success at these points will become the reference standard before we gradually expand the program across the whole village.",
  "Catatan:": "Note:",
  "Agar pengerjaan efisien, seluruh proses instalasi fisik dan kelistrikan akan dikerjakan langsung secara swadaya oleh pemuda lokal. Kami menggalang dukungan dana murni untuk kebutuhan belanja material.":
    "For efficiency, all physical and electrical installation work will be done directly by local youth on a self-help basis. We are raising funds purely for material purchases.",
  "💡 Rincian Anggaran Material (20 Titik PJU - Tahap 1):":
    "💡 Material Budget Details (20 Street Lights - Phase 1):",
  "20 Tiang PJU Stainless": "20 Stainless Street Light Poles",
  "20 pcs Lampu PJU Cobra 50Watt": "20 pcs 50Watt Cobra Street Lights",
  "Kabel Twisted SR 2x10mm (500 meter)": "2x10mm Twisted SR Cable (500 meters)",
  "Semen & Pasir (untuk pondasi)": "Cement & Sand (for foundations)",
  "Cat & Material Pendukung": "Paint & Supporting Materials",
  "TOTAL KEBUTUHAN TAHAP 1": "TOTAL PHASE 1 NEEDS",
  "Dua Belas Juta Sembilan Ratus Lima Puluh Lima Ribu Rupiah":
    "Twelve Million Nine Hundred Fifty-Five Thousand Rupiah",
  "Bab VII — Penyaluran Dana & Penutup": "Chapter VII — Fund Distribution & Closing",
  "ISI NAMA & NOMINAL US$ DI BAWAH": "ENTER YOUR NAME & US$ AMOUNT BELOW",
  "KLIK UNTUK ISI NAMA & NOMINAL US$": "CLICK TO ENTER YOUR NAME & US$ AMOUNT",
  "ISI NAMA & NOMINAL DI BAWAH": "ENTER YOUR NAME & AMOUNT BELOW",
  "KLIK UNTUK ISI NAMA & NOMINAL": "CLICK TO ENTER YOUR NAME & AMOUNT",
  "Dukungan yang masuk bisa dicek sendiri di halaman Transparansi. Terima kasih sudah membaca proposal ini.":
    "Every contribution is recorded openly on the Fund Transparency page and channelled to Ciburial's programs. Thank you for your trust.",
  "\"Ya Tuhan kami, berilah mereka kebaikan di dunia dan di akhirat, dan lindungilah dari siksa neraka.\"":
    "\"Our Lord, give them good in this world and good in the Hereafter, and shield them from the punishment of the Fire.\"",
  "— QS. Al-Baqarah: 201": "— Quran, Al-Baqarah: 201",
  "Hormat Kami,": "Respectfully,",
  "Dokumen Resmi — No. 01/CBM/III/2026": "Official Document — No. 01/CBM/III/2026",
  "Proposal Program": "Program Proposal",
  "Garut, Jawa Barat 44165": "Garut, West Java 44165",

  /* ── components/home/KegiatanTab.tsx ── */
  "Sembunyikan": "Hide",
  "Lihat selengkapnya": "See more",
  "Galeri": "Gallery",
  "Belum ada foto.": "No photos yet.",
  "Foto kegiatan kampung akan diarsipkan di sini.":
    "Photos of upcoming activities will appear here.",
  /* Label kategori kegiatan yang dirender KegiatanTab (dari types.tsx) */
  "Keagamaan": "Religious",
  "Kemasyarakatan": "Community",
  "Kesehatan": "Health",
  "Pendidikan": "Education",
  "Lingkungan": "Environment",
  "Olahraga": "Sports",

  /* ── components/home/CommunityDashboard.tsx ── */
  "Data kampung": "Village data",
  "473 jiwa warga": "473 residents",
  "kg bank sampah": "kg of waste-bank collections",
  "Saldo kas Rp": "Cash balance Rp",
  "Data kampung belum bisa dimuat — coba muat ulang halaman ini.":
    "Village data could not be loaded yet — please reload this page.",

  /* ── components/home/HidupKampung.tsx ── */
  "jiwa": "residents",
  "bank sampah": "waste bank",
  "saldo kas": "cash balance",
  "Angka kampung": "Village figures",
  "Tempat warga berkumpul dan bermusyawarah.":
    "Where residents gather and deliberate together.",

  /* ── components/home/Navbar.tsx ── */
  "Transparansi Dana": "Fund Transparency",
  "Layanan": "Services",
  "Kalender Kegiatan": "Activity Calendar",
  "Agenda & jadwal kampung": "Village agenda & schedule",
  "Berita": "News",
  "Berita terkini": "Latest news",
  "Tentang": "About",
  "Profil Ciburial Eco Digital": "Ciburial Eco Digital profile",
  "Buka pencarian cepat": "Open quick search",
  "Pencarian cepat": "Quick search",
  "Cari": "Search",
  "Buka menu": "Open menu",
  "Layanan Warga": "Resident Services",
  "Agenda & jadwal": "Agenda & schedule",
  "Profil Ciburial": "Ciburial profile",

  /* ── components/home/Footer.tsx ── */
  "Kp Ciburial": "Ciburial Hamlet",
  "Desa Hanjuang, Kec. Bungbulang": "Hanjuang Village, Bungbulang District",
  "Kab. Garut 44165": "Garut Regency 44165",
  "Navigasi": "Navigation",
  "Kalender": "Calendar",
  "Kontak": "Contact",

  /* ── components/ui/BottomNav.tsx ── */
  "Beranda": "Home",
  "Produk": "Products",
  "Navigasi bawah": "Bottom navigation",
  "Buka daftar layanan warga": "Open the resident services list",

  /* ── components/ui/CommandPalette.tsx ── */
  "Halaman": "Pages",
  "Landing & visi desa": "Landing & village vision",
  "Foto kegiatan warga": "Photos of resident activities",
  "Dokumen resmi & RAB": "Official document & budget",
  "Keuangan real-time": "Real-time finances",
  "Produk warga": "Resident products",
  "Musyawarah digital": "Digital deliberation",
  "Tracking gizi balita": "Tracking toddler nutrition",
  "Keamanan NFC": "NFC security",
  "Kewajiban & hak": "Obligations & entitlements",
  "Lapor fasilitas publik": "Report public facilities",
  "Poin Warga": "Resident Points",
  "Setor sampah jadi poin": "Deposit waste, earn points",
  "Info Warga": "Resident Info",
  "Agenda kampung": "Village agenda",
  "Tentang Ciburial": "About Ciburial",
  "Profil desa": "Village profile",
  "Pesanan": "Orders",
  "Cek Pesanan": "Track Order",
  "Status pesanan marketplace": "Marketplace order status",
  "Riwayat Pembelian": "Purchase History",
  "Semua pesananmu, masuk pakai nomor WA + OTP":
    "All your orders, sign in with your WhatsApp number + OTP",
  "Asisten cerdas desa": "The village's smart assistant",
  "Cari halaman, layanan, atau aksi...": "Search pages, services, or actions...",
  "Tidak ada hasil untuk": "No results for",
  "navigasi": "navigate",
  "pilih": "select",

  /* ── components/CuacaSholatWidget.tsx ── */
  "Cerah": "Clear",
  "Cerah Berawan": "Partly Cloudy",
  "Berawan": "Cloudy",
  "Mendung": "Overcast",
  "Berkabut": "Foggy",
  "Berkabut Tebal": "Dense Fog",
  "Gerimis": "Drizzle",
  "Gerimis Lebat": "Heavy Drizzle",
  "Hujan Ringan": "Light Rain",
  "Hujan": "Rain",
  "Hujan Lebat": "Heavy Rain",
  "Bersalju": "Snow",
  "Hujan Lokal": "Local Rain",
  "Badai": "Storm",
  "Badai Petir": "Thunderstorm",
  "Badai Besar": "Severe Storm",
  "Kondisi tidak diketahui": "Unknown conditions",
  "Minggu": "Sunday",
  "Senin": "Monday",
  "Selasa": "Tuesday",
  "Rabu": "Wednesday",
  "Kamis": "Thursday",
  "Jumat": "Friday",
  "Sabtu": "Saturday",
  "Januari": "January",
  "Februari": "February",
  "Maret": "March",
  "April": "April",
  "Mei": "May",
  "Juni": "June",
  "Juli": "July",
  "Agustus": "August",
  "September": "September",
  "Oktober": "October",
  "November": "November",
  "Desember": "December",
  "Subuh": "Fajr",
  "Dzuhur": "Dhuhr",
  "Ashar": "Asr",
  "Maghrib": "Maghrib",
  "Isya": "Isha",
  "Memuat cuaca…": "Loading weather…",
  "Cuaca sedang tidak bisa dimuat dari layanan cuaca. Coba lagi nanti; jadwal sholat di samping tetap bisa dipakai.":
    "The weather can't be loaded from the weather service right now. Try again later; the prayer schedule beside it can still be used.",
  "km/j": "km/h",
  "Jadwal Sholat": "Prayer Schedule",
  "(perkiraan hitung)": "(calculated estimate)",
  "Cuaca & Sholat": "Weather & Prayer",

  /* components/FloatingWidgetWrapper.tsx: tidak ada teks antarmuka. */
};
