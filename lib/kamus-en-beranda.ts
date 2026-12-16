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
  "Donatur Berkontribusi": "Donors Contribute",
  "Pengelolaan transparan dan terukur": "Transparent, measurable management",
  "Laporan terbuka": "Open reports",
  "Masyarakat merasakan manfaatnya: PJU": "The community benefits: street lighting",
  "Masyarakat merasakan manfaatnya: drainase": "The community benefits: drainage",
  "Masyarakat merasakan manfaatnya: pengolahan sampah": "The community benefits: waste processing",
  "Alur bantuan kampung: Donatur Berkontribusi, Pengelolaan transparan dan terukur, Masyarakat merasakan manfaatnya berupa PJU, drainase, dan pengolahan sampah, Laporan terbuka":
    "Village support flow: Donors Contribute, Transparent measurable management, The community benefits through street lighting, drainage, and waste processing, Open reports",
  "Transparan. Terukur. Berdampak.": "Transparent. Measurable. Impactful.",
  "Teknologi, lingkungan, dan kolaborasi dalam satu sistem terpadu. Dirancang dengan standar, dijalankan dengan integritas.":
    "Technology, environment, and collaboration in one integrated system. Designed with standards, run with integrity.",
  "Jelajahi": "Explore",

  /* ── components/home/TentangBawah.tsx (Smart Hub) ── */
  "Pusat kendali dan layanan warga berbasis teknologi.":
    "A technology-based control center and service hub for residents.",
  "Musyawarah digital & aman": "Safe digital deliberation",
  "MUSYAWARAH": "DELIBERATION",
  "Posyandu Pintar": "Smart Posyandu (Community Health Post)",
  "Tracking gizi & kesehatan balita": "Tracking toddler nutrition & health",
  "KESEHATAN": "HEALTH",
  "Monitoring Ronda": "Night Patrol Monitoring",
  "Keamanan real-time berbasis E-KTP": "Real-time security based on the national ID card (E-KTP)",
  "KEAMANAN": "SECURITY",
  "Zakat Digital": "Digital Zakat",
  "Cek kewajiban & hak Zakat": "Check your Zakat obligations & entitlements",
  "DKM / SOSIAL": "MOSQUE BOARD / SOCIAL",
  "Layanan Aduan": "Complaint Service",
  "Lapor masalah fasilitas publik": "Report problems with public facilities",
  "RESPONS CEPAT": "FAST RESPONSE",
  "Tukar Poin": "Redeem Points",
  "Mini ATM & dompet reward untuk semua layanan": "Mini ATM & reward wallet for all services",
  "Bank Sampah": "Waste Bank",
  "Setor sampah terpilah, jadi poin warga": "Deposit sorted waste, earn resident points",
  "LINGKUNGAN": "ENVIRONMENT",
  "E-Perpus, Lab Komputer & video pelatihan digital": "E-Library, Computer Lab & digital training videos",
  "PENDIDIKAN": "EDUCATION",
  "BUKA": "OPEN",

  /* ── TentangBawah (donasi) ── */
  "Donasi Kemakmuran": "Donations for the Prosperity of",
  "Kampung Ciburial": "Ciburial Village",
  "Dukung inisiatif Balai Warga, Smart Farming, Learning Hub, Smart PJU, dan Internet Desa untuk masa depan Ciburial.":
    "Support the Community Hall, Smart Farming, Learning Hub, Smart Street Lighting, and Village Internet initiatives for Ciburial's future.",
  "Donasi Instan via Midtrans": "Instant Donation via Midtrans",
  "Transfer Bank": "Bank Transfer",
  "Rekening Titipan Gotong Royong": "Mutual Cooperation Custodial Account",
  "Donasi via Jaringan Blockchain": "Donate via Blockchain Network",
  "ETH, BSC, Polygon, dll": "ETH, BSC, Polygon, etc.",
  "Donasi Internasional via PayPal Checkout": "International Donation via PayPal Checkout",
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
  "Lokasi": "Location",
  "Kampung Kami": "Our Village",
  "Kunjungi kami di Ciburial Eco Digital dan lihat langsung perkembangan inovasi digital dan lingkungan yang sedang kami bangun secara gotong royong.":
    "Visit us at Ciburial Eco Digital and see firsthand the digital and environmental innovations we are building together through mutual cooperation.",
  "Peta Lokasi Ciburial Eco Digital": "Map of Ciburial Eco Digital's Location",
  "Dari Pelosok Garut Menuju Masa Depan": "From a Remote Corner of Garut Toward the Future",
  "Semua berawal dari satu pertanyaan sederhana: kenapa potensi lokal yang begitu besar justru tertinggal oleh perkembangan zaman?":
    "It all began with one simple question: why is such great local potential being left behind by the changing times?",
  "Kami tidak menunggu jawaban. Kami mulai membangun.":
    "We didn't wait for an answer. We started building.",
  "hadir sebagai jembatan antara kearifan lokal dan teknologi modern — membawa sistem yang transparan, terstruktur, dan berdampak nyata bagi masyarakat.":
    "stands as a bridge between local wisdom and modern technology — bringing a system that is transparent, structured, and truly impactful for the community.",
  "Kami percaya masa depan tidak hanya milik kota besar. Masa depan bisa dibangun dari desa — oleh mereka yang berani memulai.":
    "We believe the future does not belong only to big cities. The future can be built from a village — by those who dare to begin.",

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
  "Pertanyaan terkait keuangan:": "Questions about finances:",
  "Metode Donasi & Penerima": "Donation Methods & Recipients",
  "Donasi instan melalui Midtrans (dukungan semua e-wallet populer)":
    "Instant donation through Midtrans (supports all popular e-wallets)",
  "Klik tombol 'Donasi' di halaman utama": "Click the 'Donate' button on the homepage",
  "Rekening resmi untuk donasi melalui perbankan": "Official account for donations via banking",
  "Donasi via jaringan blockchain (Ethereum, BSC, Polygon, dll)":
    "Donate via blockchain networks (Ethereum, BSC, Polygon, etc.)",
  "Donasi internasional via PayPal Checkout, tercatat otomatis di buku kas (rupiah perkiraan, saldo tetap dolar)":
    "International donation via PayPal Checkout, recorded automatically in the cash book (rupiah amount is an estimate; the balance stays in dollars)",
  "Klik PayPal di bagian donasi halaman utama atau Proposal":
    "Click PayPal in the donation section on the homepage or in the Proposal",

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
  "Puji syukur ke hadirat Tuhan Yang Maha Esa atas segala limpahan rahmat-Nya. Bersama surat ini, kami dari Irmas Al Husain Ciburial bermaksud menyampaikan proposal program":
    "Praise and gratitude to Almighty God for all His abundant blessings. With this letter, we at Irmas Al Husain Ciburial would like to present the program proposal",
  "Program ini adalah inisiatif swadaya masyarakat akar rumput untuk membangun ekosistem desa yang mandiri, cerdas, dan ramah lingkungan. Mengawinkan kekayaan alam organik dengan literasi teknologi digital untuk menciptakan ketahanan pangan, keamanan lingkungan, dan peningkatan SDM generasi muda.":
    "This program is a grassroots, community self-help initiative to build a village ecosystem that is self-reliant, smart, and environmentally friendly. It combines organic natural wealth with digital technology literacy to create food security, environmental safety, and better human resources for the younger generation.",
  "Mengingat besarnya skala pergerakan ini, kami membuka ruang kolaborasi dan memohon dukungan dari Bapak/Ibu/Saudara guna merealisasikan cetak biru kemakmuran desa ini.":
    "Given the scale of this movement, we open the door to collaboration and respectfully request your support to realize this blueprint for village prosperity.",
  "Ketua Irmas Al Husain Ciburial": "Chair of Irmas Al Husain Ciburial",
  "Tanda Tangan & Stempel": "Signature & Stamp",
  "Ketua DKM Ciburial": "Chair of the Ciburial Mosque Board (DKM)",
  "Mengetahui / Menyetujui": "Acknowledged / Approved",
  "Ketua RW Kp. Ciburial": "Head of the Ciburial Hamlet Community Unit (RW)",
  "Bab I — Latar Belakang": "Chapter I — Background",
  "Dunia bergerak sangat cepat menuju era digital, namun masyarakat desa seringkali hanya menjadi penonton. Di Kampung Ciburial, kami menolak tertinggal. Kami memiliki kekayaan alam yang melimpah — pertanian organik, peternakan komunal — namun potensinya kerap tidak maksimal akibat minimnya infrastruktur dan panjangnya rantai distribusi.":
    "The world is moving very fast toward the digital era, yet village communities often remain mere spectators. In Ciburial Village, we refuse to be left behind. We have abundant natural wealth — organic farming, communal livestock — but its potential often goes unrealized due to minimal infrastructure and long distribution chains.",
  "Oleh karena itu, melalui semangat gotong royong pemuda dan IRMAS Al Husain, lahir sebuah inisiatif bernama":
    "Therefore, through the mutual-cooperation spirit of the youth and IRMAS Al Husain, an initiative was born called",
  ". Ini bukan sekadar program fisik seperti pemasangan lampu jalan atau internet. Ini adalah langkah nyata untuk mengawinkan kearifan lokal desa dengan teknologi tepat guna.":
    ". This is not merely a physical program such as installing street lights or internet. It is a concrete step to combine the village's local wisdom with appropriate technology.",
  "Hasil bumi warga ingin dijual lebih langsung, sampah dikelola jadi tabungan dan pupuk, dan anak-anak punya ruang belajar yang layak di kampung sendiri. Tujuannya sederhana: warga bisa maju tanpa harus meninggalkan kampung dan nilai yang dijaga bersama.":
    "Residents' produce should be sold more directly, waste managed into savings and fertilizer, and children given a proper learning space in their own village. The goal is simple: residents can progress without having to leave the village and the values they uphold together.",
  "Bab II — Tujuan Program": "Chapter II — Program Objectives",
  "Kemakmuran Masjid & Warga": "Prosperity of the Mosque & Residents",
  "Mendukung operasional DKM Al Husain dan menginisiasi program sosial keagamaan yang modern, mandiri, dan transparan.":
    "Supporting the operations of the Al Husain Mosque Board (DKM) and initiating modern, self-reliant, and transparent religious social programs.",
  "Keamanan & Kenyamanan Lingkungan": "Neighborhood Safety & Comfort",
  "Menerangi akses jalan warga menuju masjid dengan Smart PJU serta mewujudkan lingkungan yang aman lewat pantauan CCTV.":
    "Lighting residents' road access to the mosque with Smart Street Lights and creating a safe neighborhood through CCTV monitoring.",
  "Peningkatan SDM Generasi Muda": "Developing the Younger Generation's Human Resources",
  "Menyediakan fasilitas belajar interaktif untuk mencetak generasi penerus yang kompeten dan melek teknologi.":
    "Providing interactive learning facilities to produce a competent, tech-literate next generation.",
  "Kemandirian Ekonomi & Ketahanan Pangan": "Economic Self-Reliance & Food Security",
  "Sistem perdagangan sirkular dari warga untuk warga, memadukan pertanian dan peternakan modern dengan pemesanan digital.":
    "A circular trading system from residents for residents, combining modern farming and livestock with digital ordering.",
  "Bab III — Visi & Misi": "Chapter III — Vision & Mission",
  "Syiar Digital & Kemakmuran Masjid": "Digital Outreach & Mosque Prosperity",
  "Menjadikan Masjid Al Husain sebagai pusat ibadah, sosial, dan pergerakan pemuda yang berdaya guna melalui sentuhan teknologi tepat guna.":
    "Making Al Husain Mosque a center of worship, social activity, and youth movement, empowered through appropriate technology.",
  "SDM Unggul": "Excellent Human Resources",
  "Lab Komputer & Perpustakaan sebagai inkubator pemuda Ciburial.":
    "A Computer Lab & Library as an incubator for Ciburial's youth.",
  "Ekonomi Sirkular & Smart Farming": "Circular Economy & Smart Farming",
  "Marketplace lokal untuk bambu, sayuran organik, peternakan, dan produk daur ulang.":
    "A local marketplace for bamboo, organic vegetables, livestock products, and recycled goods.",
  "Tata Kelola Transparan": "Transparent Governance",
  "Aliran dana umat dan kas swadaya yang terbuka secara real-time melalui dasbor digital desa terintegrasi.":
    "Community funds and self-help cash flow open in real time through an integrated village digital dashboard.",
  "Bab IV — Program Kerja Unggulan (5 Program)": "Chapter IV — Featured Work Programs (5 Programs)",
  "Serambi Belajar Ciburial & Balai Warga": "Ciburial Learning Veranda & Community Hall",
  "Ruang interaksi ramah lingkungan untuk pengajian pemuda, perpustakaan desa, dan inkubator melek teknologi.":
    "An eco-friendly interaction space for youth religious study, a village library, and a tech-literacy incubator.",
  "Pertanian dan Pengelolaan Sampah": "Farming and Waste Management",
  "Sayur dan ternak warga dikelola bersama. Kotoran hewan jadi pupuk kompos, sampah plastik dipilah lewat bank sampah.":
    "Residents' vegetables and livestock are managed together. Animal manure becomes compost fertilizer, and plastic waste is sorted through the waste bank.",
  "Instalasi Smart PJU & Pos Ronda Digital": "Smart Street Light Installation & Digital Patrol Post",
  "Lampu jalan cerdas bertenaga surya dan jaringan CCTV untuk sistem keamanan lingkungan.":
    "Solar-powered smart street lights and a CCTV network for the neighborhood security system.",
  "Marketplace Ciburial": "Ciburial Marketplace",
  "Tempat warga menjual karya bambu, hasil panen, dan produk ternak, diantar kurir kampung atau ekspedisi.":
    "A place for residents to sell bamboo crafts, harvests, and livestock products, delivered by village couriers or shipping services.",
  "Kas Masjid dan Donasi Terbuka": "Mosque Cash and Open Donations",
  "Kas dan donasi warga dicatat terbuka. Dukungan bisa lewat QRIS atau transfer, lalu terlihat di laporan kas.":
    "Residents' cash and donations are recorded openly. Support can come via QRIS or bank transfer, then shows up in the cash report.",
  "Bab V — Tata Kelola & Struktur Kepengurusan": "Chapter V — Governance & Management Structure",
  "A. Dewan Pelindung & Penasihat": "A. Board of Patrons & Advisors",
  "Tokoh Agama: [Hasil Voting]": "Religious Figure: [Voting Result]",
  "B. Dewan Pengawas Kas & Donasi": "B. Cash & Donation Supervisory Board",
  "C. Tim Eksekutif Lapangan (Irmas Al Husain Ciburial)": "C. Field Executive Team (Irmas Al Husain Ciburial)",
  "Ketua Pelaksana : [Hasil Voting]": "Executive Chair: [Voting Result]",
  "Sekretaris & Administrasi: [Hasil Voting]": "Secretary & Administration: [Voting Result]",
  "Bendahara Program: [Hasil Voting]": "Program Treasurer: [Voting Result]",
  "D. 4 Divisi Operasional": "D. 4 Operational Divisions",
  "Syiar & Sosial — Keagamaan, Dana Sosial & Kebencanaan":
    "Outreach & Social — Religious Affairs, Social Funds & Disaster Response",
  "Infrastruktur & Lingkungan — Konstruksi Hijau & Maintenance Aset":
    "Infrastructure & Environment — Green Construction & Asset Maintenance",
  "Ekonomi Terapan — Smart Farming, Bank Sampah & UMKM":
    "Applied Economy — Smart Farming, Waste Bank & MSMEs",
  "Digital & Humas — IT, Media, & Transparansi Publik":
    "Digital & Public Relations — IT, Media, & Public Transparency",
  "Bab VI — RAB Tahap 1 (Target Rp 12.955.000)": "Chapter VI — Phase 1 Budget (Target Rp 12,955,000)",
  "Untuk Tahap 1 ini, kami akan memfasilitasi pemasangan 20 Titik Penerangan Jalan Umum (PJU). Sebagai pijakan awal dan percontohan (pilot project), pengerjaan akan difokuskan di area RT 01 dan RT 02 terlebih dahulu. Keberhasilan di titik ini akan menjadi standar acuan sebelum program kita perluas secara bertahap ke seluruh wilayah kampung.":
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
  "Rekening Bank Resmi": "Official Bank Account",
  "Bank SeaBank": "SeaBank",
  "ISI NAMA & NOMINAL US$ DI BAWAH": "ENTER YOUR NAME & US$ AMOUNT BELOW",
  "KLIK UNTUK ISI NAMA & NOMINAL US$": "CLICK TO ENTER YOUR NAME & US$ AMOUNT",
  "Secara Otomatis via Midtrans": "Automatically via Midtrans",
  "ISI NAMA & NOMINAL DI BAWAH": "ENTER YOUR NAME & AMOUNT BELOW",
  "KLIK UNTUK ISI NAMA & NOMINAL": "CLICK TO ENTER YOUR NAME & AMOUNT",
  "Setiap dukungan Anda adalah lentera nyata bagi jalan desa kami, buku dan ilmu bagi generasi muda kami, serta roda penggerak bagi kemakmuran warga Ciburial. Kami percaya, kemajuan teknologi akan membawa keberkahan jika disandingkan dengan kelestarian alam dan niat tulus bergotong royong.":
    "Every contribution from you is a real lantern for our village roads, books and knowledge for our younger generation, and a driving wheel for the prosperity of Ciburial's residents. We believe technological progress brings blessings when paired with environmental sustainability and a sincere spirit of mutual cooperation.",
  "\"Ya Tuhan kami, berilah mereka kebaikan di dunia dan di akhirat, dan lindungilah dari siksa neraka.\"":
    "\"Our Lord, give them good in this world and good in the Hereafter, and shield them from the punishment of the Fire.\"",
  "— QS. Al-Baqarah: 201": "— Quran, Al-Baqarah: 201",
  "Hormat Kami,": "Respectfully,",
  "Dokumen Resmi — No. 01/CBM/III/2026": "Official Document — No. 01/CBM/III/2026",
  "Proposal Program": "Program Proposal",
  "Kemakmuran Kampung": "Village Prosperity",
  "Garut, Jawa Barat 44165": "Garut, West Java 44165",

  /* ── components/home/KegiatanTab.tsx ── */
  "Sembunyikan": "Hide",
  "Lihat selengkapnya": "See more",
  "Galeri": "Gallery",
  "Belum ada foto.": "No photos yet.",
  "Foto kegiatan berikutnya akan tampil di sini.":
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
  "Pelopor Ciburial Eco Digital sejak 2026 — dari Garut untuk dunia.":
    "Pioneering Ciburial Eco Digital since 2026 — from Garut to the world.",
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
  "Dompet reward": "Reward wallet",
  "Setor sampah jadi poin": "Deposit waste, earn points",
  "E-Perpus & video pelatihan": "E-Library & training videos",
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
