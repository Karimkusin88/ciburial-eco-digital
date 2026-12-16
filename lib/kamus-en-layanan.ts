/* Kamus Inggris teks antarmuka layanan: kalender, info-harian,
   tentang, bank-sampah, posyandu, ronda, zakat, pengaduan,
   tukar-poin, voting (+live), learning-hub (Dashboard +
   AuthScreen), ai, error, not-found, loading.
   Kunci = teks Indonesia persis tampil di DOM (fragmen JSX,
   placeholder, aria-label, title, label status); nilai =
   terjemahan Inggris natural. Data warga (nama orang/kegiatan/
   berita/buku/produk hadiah), string kode/CSS, dan isi templat
   surat tidak dimasukkan. */

export const KAMUS_LAYANAN: Record<string, string> = {
  /* ── bersama ── */
  "Beranda": "Home",
  "Selesai": "Done",
  "Batal": "Cancel",
  "Kembali": "Back",
  "Tutup": "Close",
  "Baca": "Read",
  "Unduh": "Download",
  "Lainnya": "Other",
  "Umum": "General",
  "Info": "Info",
  "Memuat…": "Loading…",
  "Memuat...": "Loading...",
  "Koneksi ke server gagal. Coba lagi.": "Connection to the server failed. Please try again.",
  "Gagal mengaktifkan NFC.": "Failed to activate NFC.",
  "Tempelkan e-KTP ke belakang HP...": "Hold your e-KTP against the back of the phone...",
  "Tempelkan e-KTP ke HP…": "Hold your e-KTP against the phone…",
  "Pemindai NFC belum aktif": "NFC scanner is not active yet",
  "Berhenti Memindai": "Stop Scanning",
  "Aktifkan Pemindai Kartu": "Activate Card Scanner",
  "Chrome Android · NFC harus aktif": "Chrome Android · NFC must be on",
  "Aktifkan NFC e-KTP": "Activate e-KTP NFC",
  "poin": "points",
  "Poin": "Points",
  "jiwa": "people",
  "Jiwa": "People",

  /* ── app/kalender/page.tsx ── */
  "Kalender Kegiatan": "Activity Calendar",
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
  "Min": "Sun",
  "Sen": "Mon",
  "Sel": "Tue",
  "Rab": "Wed",
  "Kam": "Thu",
  "Jum": "Fri",
  "Sab": "Sat",
  "Keagamaan": "Religious",
  "keagamaan": "religious",
  "Kemasyarakatan": "Community",
  "kemasyarakatan": "community",
  "Kesehatan": "Health",
  "kesehatan": "health",
  "Pendidikan": "Education",
  "pendidikan": "education",
  "Lingkungan": "Environment",
  "lingkungan": "environment",
  "Olahraga": "Sports",
  "olahraga": "sports",
  "lainnya": "other",
  "Agenda": "Agenda for",
  "kegiatan)": "activities)",
  "Memuat agenda dari server…": "Loading the agenda from the server…",
  "Agenda gagal dimuat dari server. Coba muat ulang halaman ini sebentar lagi.":
    "The agenda failed to load from the server. Please reload this page in a moment.",
  "Belum ada agenda kegiatan yang tercatat.": "No activities have been recorded yet.",
  "Belum ada kegiatan pada bulan ini.": "There are no activities this month.",

  /* ── app/info-harian/page.tsx ── */
  "Berita": "News",
  "Berita terkini dari ANTARA, Republika, dan Detik untuk warga Ciburial.":
    "The latest news from ANTARA, Republika, and Detik for Ciburial residents.",
  "baru saja": "just now",
  "menit lalu": "minutes ago",
  "jam lalu": "hours ago",
  "Baca di": "Read on",
  "Berita belum bisa dimuat. Coba muat ulang halaman.":
    "The news could not be loaded yet. Please reload the page.",
  "Judul dan ringkasan dari ANTARA, Republika, dan Detik. Isi selengkapnya di situs sumbernya.":
    "Headlines and summaries from ANTARA, Republika, and Detik. Read the full story on the source site.",

  /* ── app/tentang/page.tsx ── */
  "Tentang Kami": "About Us",
  "Yang kami kerjakan": "What we do",
  "di kampung": "in the village",
  "Empat hal yang jadi pegangan warga RW 08: masjid yang hidup, anak muda yang bisa belajar, usaha warga yang jalan, dan dana kampung yang terbuka.":
    "Four things RW 08 residents hold on to: a living mosque, young people who can learn, local businesses that keep running, and village funds that stay open.",
  "Lihat rencana & anggaran kampung": "See the village plan & budget",
  "Masjid Al Husain pusat ibadah, Balai Warga pusat kegiatan": "Al Husain Mosque for worship, the Village Hall for activities",
  "Masjid Al Husain tempat warga beribadah dan mengaji. Kegiatan warga, kepemudaan, dan urusan sosial berjalan di Balai Warga. Website ini membantu mencatat dan mengabarkannya.":
    "Al Husain Mosque is where residents worship and study the Qur'an. Community, youth, and social activities take place at the Village Hall. This website helps record and share them.",
  "Anak muda bisa belajar": "Young people can learn",
  "Ruang belajar dan perpustakaan kampung: komputer, buku, dan video pelajaran untuk anak dan pemuda Ciburial.":
    "A village learning space and library: computers, books, and lesson videos for Ciburial's children and youth.",
  "Usaha warga berkembang": "Local businesses grow",
  "Hasil kebun, ternak, dan barang daur ulang warga dijual lewat marketplace dan bank sampah.":
    "Garden produce, livestock, and residents' recycled goods are sold through the marketplace and the waste bank.",
  "Dana kampung terbuka": "Village funds stay open",
  "Dana dukungan dan swadaya warga dicatat di website ini, jadi siapa pun bisa melihat uang masuk dan keluar.":
    "Support funds and residents' contributions are recorded on this website, so anyone can see the money coming in and going out.",
  "Struktur Kepengurusan": "Management Structure",
  "Diurus warga sendiri, dipilih dan diawasi bersama. Nama yang masih kosong menunggu hasil musyawarah dan pemilihan warga.":
    "Run by the residents themselves, chosen and overseen together. Names still blank are waiting on the residents' deliberation and election.",
  "A. Dewan Pelindung & Penasihat": "A. Board of Patrons & Advisors",
  "B. Pengawas Dana": "B. Fund Oversight",
  "C. Tim Eksekutif Lapangan": "C. Field Executive Team",
  "D. Empat bidang kerja": "D. Four fields of work",
  "Tokoh Agama": "Religious Figure",
  "Kepala Kewilayahan": "Area Head",
  "Koordinator RT 01": "RT 01 Coordinator",
  "Koordinator RT 02": "RT 02 Coordinator",
  "Koordinator RT 03": "RT 03 Coordinator",
  "Pengawas Dana": "Fund Oversight",
  "Ketua Pelaksana": "Executive Chair",
  "Sekretaris": "Secretary",
  "Bendahara": "Treasurer",
  "— Hasil Musyawarah —": "— To Be Decided by Deliberation —",
  "— Hasil Voting —": "— To Be Decided by Vote —",
  "Syiar & Sosial": "Outreach & Social",
  "Keagamaan & Dana Sosial": "Religion & Social Funds",
  "Pengajian, PHBI, tanggap bencana, & santunan":
    "Qur'an study, Islamic holiday events, disaster response, & aid",
  "Infrastruktur & Lingkungan": "Infrastructure & Environment",
  "Bangunan & Lingkungan Kampung": "Village Buildings & Environment",
  "Balai warga, lampu jalan, saluran air, dan aset kampung":
    "The community hall, street lights, drainage, and village assets",
  "Ekonomi Terapan": "Applied Economy",
  "Pertanian & Usaha Warga": "Farming & Local Businesses",
  "Kebun warga, bank sampah, dan lapak jualan warga":
    "Residents' gardens, the waste bank, and residents' selling stalls",
  "Digital & Humas": "Digital & Public Relations",
  "IT, Media, & Publikasi": "IT, Media, & Publications",
  "Website kampung, internet warga, dan laporan dana":
    "The village website, residents' internet, and fund reports",
  "Ketua": "Chair",
  "Wakil": "Deputy",

  /* ── app/bank-sampah/page.tsx ── */
  "Bank Sampah": "Waste Bank",
  "Sampah yang disetor warga ditimbang, dicatat, dan jadi poin. Poinnya bisa ditukar dengan hadiah.":
    "Waste deposited by residents is weighed, recorded, and turned into points. The points can be exchanged for rewards.",
  "Data belum bisa dimuat. Coba muat ulang halaman.":
    "The data could not be loaded yet. Please reload the page.",
  "Memuat data…": "Loading data…",
  "total sampah terkumpul": "total waste collected",
  "setoran warga tercatat": "resident deposits recorded",
  "Setoran 6 bulan terakhir": "Deposits over the last 6 months",
  "Jenis sampah & poinnya": "Types of waste & their points",
  "Bawa sampah terpilah ke pengelola bank sampah. Ditimbang di tempat, poin masuk ke saldo warga yang menyetor.":
    "Bring your sorted waste to the waste bank manager. It is weighed on the spot, and the points go into the depositing resident's balance.",
  "Daftar jenis sampah belum diisi pengelola.":
    "The list of waste types has not been filled in by the manager yet.",
  "poin/kg": "points/kg",
  "Tukar poin jadi hadiah": "Exchange points for rewards",

  /* ── app/posyandu/page.tsx ── */
  "Gizi Lebih": "Overnourished",
  "Gizi Baik": "Well Nourished",
  "Gizi Kurang": "Undernourished",
  "Gizi Buruk": "Severely Malnourished",
  "bulan": "months",
  "thn": "yrs",
  "bln": "mos",
  "LANGKAH": "STEP",
  "TEMPEL KARTU WARGA": "TAP YOUR RESIDENT CARD",
  "Tempelkan e-KTP Bunda di belakang HP atau sensor NFC.":
    "Hold your e-KTP against the back of the phone or the NFC sensor.",
  "CEK DATA": "CHECK THE DATA",
  "Sistem akan membuka data Bunda & Si Kecil secara pribadi.":
    "The system will privately open your and your little one's data.",
  "TIMBANG": "WEIGH",
  "Input berat & tinggi badan Si Kecil untuk pantau gizi.":
    "Enter your little one's weight & height to monitor nutrition.",
  "DAPAT POIN": "EARN POINTS",
  "Kunjungan rutin Bunda akan mendapatkan Poin Posyandu.":
    "Your regular visits will earn Posyandu Points.",
  "Kartu Bunda belum terdaftar.": "Your card is not registered yet.",
  "Selamat datang, Bunda": "Welcome,",
  "Poin Posyandu hari ini sudah diterima sebelumnya.":
    "Today's Posyandu points were already received earlier.",
  "Poin kunjungan": "Visit points",
  "Pakai Chrome Android dan aktifkan NFC, Bunda.":
    "Please use Chrome on Android and turn on NFC.",
  "Kiosk aktif. Silakan tempelkan e-KTP Bunda.":
    "Kiosk is active. Please tap your e-KTP.",
  "Sesi berakhir, data dikunci.": "Session ended, data locked.",
  "Isi berat badan dulu, Bunda.": "Please fill in the weight first.",
  "Gagal menyimpan timbangan.": "Failed to save the weighing record.",
  "Sesi selesai, data dikunci. Terima kasih, Bunda.":
    "Session finished, data locked. Thank you.",
  "Posyandu Ciburial": "Ciburial Posyandu",
  "Halo Bunda": "Hello,",
  "Pantau tumbuh kembang si kecil secara digital":
    "Monitor your little one's growth and development digitally",
  "Selamat Datang Bunda!": "Welcome!",
  "Tempelkan e-KTP Bunda untuk membuka data anak dan mencatat timbangan hari ini.":
    "Tap your e-KTP to open your child's data and record today's weighing.",
  "Pilih Buah Hati": "Choose Your Little One",
  "Poin kunjungan hari ini:": "Today's visit points:",
  "Bunda belum mendaftarkan data balita.": "You have not registered your toddler's data yet.",
  "Silakan hubungi Kader Posyandu.": "Please contact a Posyandu cadre.",
  "Pilih Anak Lain": "Choose Another Child",
  "Umur": "Age",
  "Status Gizi:": "Nutrition Status:",
  "BERAT (KG) *": "WEIGHT (KG) *",
  "TINGGI (CM)": "HEIGHT (CM)",
  "MENYIMPAN...": "SAVING...",
  "Simpan Timbangan": "Save Weighing Record",
  "Berhasil!": "Success!",
  "Data": "The data for",
  "sudah tercatat.": "has been recorded.",
  "Bunda mendapat": "You received",
  "poin Posyandu.": "Posyandu points.",
  "Poin Posyandu hari ini sudah diterima sebelumnya, jadi tidak ditambah lagi.":
    "Today's Posyandu points were already received earlier, so they are not added again.",
  "Poin Posyandu mengikuti catatan kunjungan hari ini.":
    "Posyandu points follow today's visit record.",
  "JADWAL POSYANDU TERDEKAT": "NEXT POSYANDU SCHEDULE",
  "Bawa e-KTP dan Buku KIA. Pengingat dikirim lewat WhatsApp.":
    "Bring your e-KTP and maternal-child health book. A reminder is sent via WhatsApp.",
  "Lihat grafik & riwayat": "View growth chart & history",
  "(baca saja)": "(read only)",
  "Tumbuh Kembang": "Growth & Development of",
  "Penilaian standar WHO · Halaman ini hanya untuk dilihat, perubahan data lewat kader.":
    "WHO standard assessment · This page is view-only; data changes go through a cadre.",
  "Grafik muncul setelah ada minimal dua kali timbangan.":
    "The chart appears after at least two weighing records.",
  "Berat badan (kg)": "Weight (kg)",
  "Tinggi badan (cm)": "Height (cm)",
  "Perhatian 2T:": "2T attention:",
  "Riwayat Timbangan": "Weighing History",
  "Belum ada catatan timbangan.": "No weighing records yet.",
  "Imunisasi": "Immunisation",
  "Jadwal imunisasi belum dibuat, hubungi kader.":
    "The immunisation schedule has not been created yet, please contact a cadre.",
  "Sudah": "Done",
  "Terlewat": "Missed",
  "Jadwal": "Scheduled",
  "Layanan & Rujukan": "Services & Referrals",
  "Rujukan": "Referral",
  "Status Gizi WHO:": "WHO Nutrition Status:",
  "Berat badan sangat kurang": "Severely underweight",
  "Berat badan kurang": "Underweight",
  "Berat badan normal": "Normal weight",
  "Risiko berat badan lebih": "Risk of overweight",
  "Sangat pendek (stunting berat)": "Severely stunted",
  "Pendek (stunting)": "Stunted",
  "Tinggi badan normal": "Normal height",
  "Berisiko gizi lebih": "At risk of overweight",
  "Obesitas": "Obesity",
  "terdeteksi stunting, kader akan mendampingi.":
    "stunting detected; a cadre will support you.",
  "Lihat grafik tumbuh kembang dan riwayat anak Bunda sendiri.":
    "View your own child's growth chart and history.",
  "KIOSK MANDIRI POSYANDU CIBURIAL": "CIBURIAL POSYANDU SELF-SERVICE KIOSK",

  /* ── app/ronda/page.tsx ── */
  "Langkah": "Step",
  "Siaga petugas": "Officers on standby",
  "Petugas ronda bersiap di pos dengan perlengkapan patroli.":
    "Patrol officers get ready at the post with their patrol gear.",
  "Tempel kartu": "Tap the card",
  "Tempelkan e-KTP pada sensor NFC di HP.":
    "Tap your e-KTP on the phone's NFC sensor.",
  "Tercatat": "Recorded",
  "Sistem mencatat kehadiran & waktu patroli secara real-time.":
    "The system records attendance & patrol times in real time.",
  "Poin ronda": "Patrol points",
  "Petugas yang aktif akan mendapatkan poin apresiasi warga.":
    "Active officers will receive resident appreciation points.",
  "Tidak ada jadwal ronda aktif.": "There is no active patrol schedule.",
  "Kartu warga tidak ditemukan.": "Resident card not found.",
  "tercatat hadir. Poin ronda hari ini sudah diterima sebelumnya, jadi tidak ditambah lagi.":
    "recorded as present. Today's patrol points were already received earlier, so they are not added again.",
  "tercatat hadir. Poin": "recorded as present. Points",
  "Browser ini belum mendukung NFC. Gunakan Chrome Android.":
    "This browser does not support NFC yet. Please use Chrome on Android.",
  "Ronda": "Night Patrol",
  "hadir": "present",
  "Jadwal aktif": "Active schedule",
  "Tidak ada jadwal ronda hari ini": "There is no patrol schedule today",
  "Chrome Android · NFC harus aktif di pengaturan":
    "Chrome Android · NFC must be on in settings",
  "Tercatat hadir ·": "Recorded as present ·",
  "Poin sudah diterima hari ini": "Points already received today",
  "Sudah hadir": "Already present",
  "orang": "people",
  "Belum ada yang absen": "No one has checked in yet",
  "Tempel e-KTP untuk catat kehadiran": "Tap a e-KTP to record attendance",
  "e-KTP": "e-KTP",
  "Manual": "Manual",
  "Hadir": "Present",
  "Absensi ronda · data aman di server": "Patrol attendance · data is safe on the server",
  "Petugas terjadwal": "Scheduled officers",
  "Hanya petugas regu malam ini yang bisa absen. Nama petugas tampil di layar ini.":
    "Only tonight's squad officers can check in. Their names are shown on this screen.",
  "Tempel e-KTP": "Tap your e-KTP",
  "Tempelkan e-KTP pada sensor NFC di HP, absensi dibuka 30 menit sebelum ronda mulai.":
    "Tap your e-KTP on the phone's NFC sensor; check-in opens 30 minutes before the patrol starts.",
  "Kehadiran tercatat rapi, termasuk yang telat dan yang berhalangan.":
    "Attendance is recorded neatly, including late arrivals and absences.",
  "Laporan kejadian": "Incident report",
  "Sesudah absen, petugas bisa mencatat kejadian patroli malam itu.":
    "After checking in, officers can record incidents from that night's patrol.",
  "Petugas malam ini": "Tonight's officers",
  "Terjadwal": "Scheduled",
  "Izin": "Excused",
  "Sakit": "Sick",
  "Tukar jadwal": "Swapped shift",
  "Kontribusi uang": "Cash contribution",
  "Alpa": "Absent without notice",
  "Diganti": "Replaced by",
  "Hanya petugas terjadwal yang bisa absen. Berhalangan? Kabari admin untuk izin, tukar jadwal, atau kontribusi.":
    "Only scheduled officers can check in. Can't make it? Tell the admin to arrange leave, a swap, or a contribution.",
  "Laporan kejadian patroli": "Patrol incident report",
  "Ada lampu mati, orang mencurigakan, atau kejadian lain malam ini? Catat di sini, ringkasannya masuk ke ketua regu pagi hari.":
    "A dead street light, a suspicious person, or another incident tonight? Record it here; the summary goes to the squad leader in the morning.",
  "Jenis kejadian": "Incident type",
  "Keamanan / orang mencurigakan": "Security / suspicious person",
  "Lampu jalan mati": "Dead street light",
  "Jalan / drainase rusak": "Damaged road / drainage",
  "Banjir / genangan": "Flooding / standing water",
  "Hewan liar": "Wild animals",
  "Kebersihan": "Cleanliness",
  "Kejadiannya apa": "What happened",
  "Lokasi (boleh kosong)": "Location (optional)",
  "Kirim laporan kejadian": "Send incident report",
  "Mengirim laporan…": "Sending report…",
  "Hadir · telat": "Present · late",
  "Fitur regu petugas belum aktif, hubungi admin.":
    "The officer squad feature is not active yet, please contact the admin.",
  "Petugas malam ini belum diatur admin. Sesudah regu diisi, hanya petugas terjadwal yang bisa absen.":
    "Tonight's officers have not been set by the admin yet. Once the squad is filled, only scheduled officers can check in.",

  /* ── app/zakat/page.tsx ── */
  "DISTRIBUSI BERAS": "RICE DISTRIBUTION",
  "kg disalurkan dari": "kg distributed out of",
  "kg terkumpul": "kg collected",
  "SUDAH DISALURKAN": "ALREADY DISTRIBUTED",
  "BELUM DISALURKAN": "NOT YET DISTRIBUTED",
  "Kartu Tidak Terdata!": "Card Not Registered!",
  "Koneksi ke server gagal": "Connection to the server failed",
  "Gagal:": "Failed:",
  "coba lagi": "please try again",
  "Penyerahan tercatat!": "Handover recorded!",
  "Gunakan Chrome Android": "Please use Chrome on Android",
  "❌ Kartu Tidak Terdata!": "❌ Card Not Registered!",
  "❌ Koneksi ke server gagal": "❌ Connection to the server failed",
  "❌ Gagal:": "❌ Failed:",
  "✅ Penyerahan tercatat!": "✅ Handover recorded!",
  "Kiosk Zakat": "Zakat Kiosk",
  "Siap Digunakan": "Ready to Use",
  "Tempel e-KTP untuk mulai": "Tap a e-KTP to start",
  "TRANSPARANSI ZAKAT": "ZAKAT TRANSPARENCY",
  "Angka dari catatan panitia, dimuat saat halaman dibuka dan setelah penyerahan tercatat.":
    "Figures from the committee's records, loaded when the page opens and after a handover is recorded.",
  "INFAQ TERKUMPUL": "INFAQ COLLECTED",
  "Infaq tambahan di luar zakat fitrah. Santunan yatim sudah disalurkan Rp":
    "Additional infaq beyond zakat fitrah. Orphan aid already distributed: Rp",
  "IDENTITAS WARGA": "RESIDENT IDENTITY",
  "STATUS WAJIB ZAKAT": "ZAKAT OBLIGATION STATUS",
  "LUNAS": "PAID IN FULL",
  "BELUM LUNAS": "NOT YET PAID IN FULL",
  "BELUM BAYAR": "NOT YET PAID",
  "Kewajiban:": "Obligation:",
  "kg beras": "kg of rice",
  "atau": "or",
  "Terbayar:": "Paid:",
  "Kekurangan dihitung panitia dari selisih kewajiban dan yang terbayar di atas.":
    "The shortfall is calculated by the committee from the difference between the obligation and what has been paid above.",
  "HAK TERIMA BERAS": "RICE ENTITLEMENT",
  "DIAMBIL": "COLLECTED",
  "AMIL: SERAHKAN BERAS": "AMIL: HAND OVER THE RICE",
  "SANTUNAN ANAK YATIM": "ORPHAN AID",
  "anak yatim × Rp": "orphans × Rp",
  "AMIL: SERAHKAN SANTUNAN": "AMIL: HAND OVER THE AID",
  "Konfirmasi Amil": "Amil Confirmation",
  "Amil menegaskan": "The amil confirms that",
  "beras": "rice of",
  "santunan Rp": "aid of Rp",
  "benar-benar diserahkan kepada keluarga": "has truly been handed over to the family of",
  "sekarang. Setelah ditegaskan, penyerahan tercatat dan tidak bisa diambil lagi tahun ini.":
    "now. Once confirmed, the handover is recorded and cannot be collected again this year.",
  "Mencatat...": "Recording...",
  "Ya, Sudah Diserahkan": "Yes, It Has Been Handed Over",

  /* ── app/pengaduan/page.tsx ── */
  "Jalan & bangunan": "Roads & buildings",
  "Sampah & kebersihan": "Waste & cleanliness",
  "Keamanan": "Security",
  "Sosial": "Social",
  "Usulan": "Suggestion",
  "Baru masuk": "Just received",
  "Sedang ditangani": "Being handled",
  "Tidak diteruskan": "Not forwarded",
  "Judul dan isi laporan wajib diisi dulu.": "The report title and contents must be filled in first.",
  "Laporan gagal terkirim. Periksa sambungan internetmu, lalu tekan Kirim Laporan lagi. Isianmu masih tersimpan di formulir ini.":
    "The report failed to send. Check your internet connection, then press Send Report again. Your entries are still saved in this form.",
  "Tulis dulu kode lacaknya, mis. CBR-1A2B3C4D.":
    "Please write the tracking code first, e.g. CBR-1A2B3C4D.",
  "Laporan tidak ditemukan. Periksa lagi kodenya.":
    "Report not found. Please check the code again.",
  "Gagal memeriksa kode. Periksa sambungan internetmu, lalu coba lagi.":
    "Failed to check the code. Check your internet connection, then try again.",
  "Kode": "Code",
  "Baca selengkapnya": "Read more",
  "Tanggapan admin kampung": "Village admin response",
  "Pengaduan & Usulan Warga": "Resident Complaints & Suggestions",
  "Buat laporan": "Create a report",
  "Laporan warga": "Resident reports",
  "Laporanmu sudah masuk": "Your report has been received",
  "Admin kampung akan membacanya. Simpan kode ini untuk melihat perkembangannya di tab Laporan warga — tidak perlu menulis nama di daftar publik.":
    "The village admin will read it. Keep this code to follow its progress in the Resident reports tab — no need to put your name on the public list.",
  "Buat laporan lain": "Create another report",
  "Lihat laporan warga": "View resident reports",
  "Ada yang perlu diperbaiki di kampung?": "Is there something in the village that needs fixing?",
  "Lampu jalan mati, jalan berlubang, sampah menumpuk, atau usulan untuk kampung — tulis di sini. Nama dan nomor WhatsApp boleh dikosongkan; kalau diisi, hanya admin kampung yang melihatnya, tidak tampil di daftar publik.":
    "A dead street light, a potholed road, piling-up waste, or a suggestion for the village — write it here. Your name and WhatsApp number may be left blank; if filled in, only the village admin sees them, and they do not appear on the public list.",
  "Soal apa laporan ini?": "What is this report about?",
  "Judul laporan": "Report title",
  "Contoh: Lampu jalan dekat masjid mati": "Example: Street light near the mosque is out",
  "Ceritakan masalahnya": "Tell us about the problem",
  "Di mana letaknya, sejak kapan, dan seberapa mengganggu. Contoh: sudah tiga malam lampu di gang RT 02 mati, jalan gelap kalau pulang pengajian.":
    "Where it is, since when, and how disruptive it is. Example: the light in the RT 02 alley has been out for three nights, and the road is dark on the way home from Qur'an study.",
  "huruf": "characters",
  "Nama (boleh kosong)": "Name (may be left blank)",
  "Nama kamu, atau kosongkan": "Your name, or leave it blank",
  "Nomor WhatsApp (boleh kosong)": "WhatsApp number (may be left blank)",
  "Supaya admin bisa menghubungimu": "So the admin can contact you",
  "Mengirim…": "Sending…",
  "Coba kirim lagi": "Try sending again",
  "Kirim laporan": "Send report",
  "Sudah pernah melapor? Masukkan kode lacakmu":
    "Reported before? Enter your tracking code",
  "Contoh: CBR-1A2B3C4D": "Example: CBR-1A2B3C4D",
  "Memeriksa…": "Checking…",
  "Lihat status": "View status",
  "Laporan terbaru warga": "Latest resident reports",
  "Muat ulang": "Reload",
  "Nama pelapor tidak ditampilkan. Tanggapan admin kampung tampil di bawah laporan yang sudah dijawab.":
    "Reporter names are not shown. Village admin responses appear below reports that have been answered.",
  "Daftar laporan gagal dimuat.": "The report list failed to load.",
  "Coba muat lagi": "Try loading again",
  "Memuat laporan…": "Loading reports…",
  "Belum ada laporan masuk. Kalau ada yang perlu diperbaiki di kampung, laporan pertamamu bisa mulai dari tab Buat laporan.":
    "No reports have come in yet. If something in the village needs fixing, your first report can start from the Create a report tab.",
  "Muat laporan yang lebih lama": "Load older reports",

  /* ── app/tukar-poin/page.tsx ── */
  "Tarik Tunai": "Cash Withdrawal",
  "Pulsa HP": "Mobile Credit",
  "Topup E-Wallet": "E-Wallet Top-Up",
  "Sembako Eceran": "Staple Goods (Retail)",
  "Paket Sembako": "Staple Goods Package",
  "Riwayat": "History",
  "Kartu tidak terdaftar!": "Card not registered!",
  "Halo": "Hello",
  "Ini saldo poin kamu sendiri.": "This is your own points balance.",
  "Browser tidak support NFC. Gunakan Chrome Android.":
    "This browser does not support NFC. Please use Chrome on Android.",
  "📡 NFC siap! Tempelkan e-KTP kamu…": "📡 NFC is ready! Tap your e-KTP…",
  "Gagal aktifkan NFC": "Failed to activate NFC",
  "Pemindai NFC dimatikan": "NFC scanner turned off",
  "Tap e-KTP kamu dulu!": "Tap your e-KTP first!",
  "Poin tidak cukup!": "Not enough points!",
  "Permintaan belum tercatat, silakan coba lagi.":
    "Your request has not been recorded yet, please try again.",
  "Permintaan": "Request for",
  "terkirim, menunggu persetujuan pengurus.": "sent, awaiting the managers' approval.",
  "Konfirmasi Penukaran": "Confirm Redemption",
  "Poin Eco Digital": "Eco Digital Points",
  "Sisa poin kamu:": "Your remaining points:",
  "Poin langsung dipotong dan stok dipesan untuk kamu, tetapi hadiah":
    "Points are deducted right away and stock is reserved for you, but the reward",
  "belum bisa diambil": "cannot be collected yet",
  "permintaanmu menunggu persetujuan pengurus bank sampah. Setelah statusnya disetujui, ambil hadiahnya ke pengurus dengan membawa e-KTP yang sama. Bila ditolak, poin dan stok dikembalikan.":
    "your request awaits approval from the waste bank managers. Once approved, collect your reward from the managers by bringing the same e-KTP. If rejected, your points and the stock are returned.",
  "Mengirim permintaan…": "Sending request…",
  "KIRIM PERMINTAAN": "SEND REQUEST",
  "Web Publik": "Public Web",
  "Tukar Poin": "Redeem Points",
  "e-KTP Kamu": "Your e-KTP",
  "Tap NFC Belum Aktif": "NFC Tap Not Active Yet",
  "Stop Scanning": "Stop Scanning",
  "Atau ketik ID...": "Or type the ID...",
  "Cek": "Check",
  "NAMA PEMILIK KARTU": "CARD OWNER NAME",
  "Warga RT": "Resident of RT",
  "SALDO POIN KAMU": "YOUR POINTS BALANCE",
  "Milik kamu sendiri, bukan gabungan keluarga": "Yours alone, not combined with your family",
  "KONTRIBUSI": "CONTRIBUTION",
  "Sampah Terdaur": "Recycled Waste",
  "Tap e-KTP kamu di samping": "Tap your e-KTP beside this",
  "untuk melihat saldo poinmu": "to see your points balance",
  "Stok belum diatur pengurus": "Stock has not been set by the managers yet",
  "Stok tersedia:": "Available stock:",
  "Stok habis": "Out of stock",
  "Poin kamu belum cukup untuk hadiah ini.": "Your points are not enough for this reward yet.",
  "STOK HABIS": "OUT OF STOCK",
  "TUKAR POIN": "REDEEM POINTS",
  "POIN KURANG": "NOT ENOUGH POINTS",
  "TAP KARTU DULU": "TAP CARD FIRST",
  "Memuat katalog hadiah dari server…": "Loading the reward catalog from the server…",
  "Katalog hadiah gagal dimuat dari server. Coba muat ulang halaman ini sebentar lagi.":
    "The reward catalog failed to load from the server. Please reload this page in a moment.",
  "Belum ada hadiah yang tersedia. Pengurus belum mengisi katalog hadiah.":
    "No rewards are available yet. The managers have not filled in the reward catalog.",
  "Belum ada hadiah pada kategori ini.": "There are no rewards in this category yet.",
  "Tap e-KTP kamu dulu untuk melihat riwayat penukaranmu":
    "Tap your e-KTP first to see your redemption history",
  "Belum ada riwayat penukaran": "No redemption history yet",
  "Hadiah Poin": "Points Reward",
  "Menunggu persetujuan": "Awaiting approval",
  "Disetujui": "Approved",
  "Ditolak — poin dikembalikan": "Rejected — points returned",
  "Ditolak": "Rejected",
  "Status": "Status",
  "berarti permintaanmu sudah tercatat dan stoknya dipesan, tetapi hadiah belum bisa diambil. Setelah status berubah menjadi":
    "means your request has been recorded and the stock reserved, but the reward cannot be collected yet. Once the status changes to",
  "ambil hadiahnya ke pengurus bank sampah dengan membawa e-KTP yang sama. Bila":
    "collect your reward from the waste bank managers by bringing the same e-KTP. If",
  "poinmu dikembalikan ke saldo.": "your points are returned to your balance.",

  /* ── app/voting/page.tsx ── */
  "Satu suara Anda adalah cahaya bagi masa depan kampung. Gunakan hak pilih dengan penuh tanggung jawab.":
    "Your one vote is a light for the village's future. Use your right to vote with full responsibility.",
  "Bapak Ketua RW 08": "Head of RW 08",
  "Teknologi digital hadir bukan untuk mempersulit, tapi mempermudah kita berdemokrasi dari rumah sendiri.":
    "Digital technology is here not to complicate things, but to make it easier for us to practice democracy from our own homes.",
  "Warga Digital Ciburial": "Ciburial Digital Residents",
  "Bersatu kita coblos! Demokrasi yang kuat lahir dari partisipasi aktif seluruh warga, tanpa terkecuali.":
    "United we vote! Strong democracy is born from the active participation of all residents, without exception.",
  "Komunitas RW 08 Ciburial": "RW 08 Ciburial Community",
  "Tap kartu, berikan suara. Sesederhana itu hak pilih Anda dihitung dan dihormati sistem Eco Digital.":
    "Tap your card, cast your vote. It is that simple for your vote to be counted and respected by the Eco Digital system.",
  "Tim TI Kampung Ciburial": "Ciburial Village IT Team",
  "Suara Anda hari ini adalah warisan terbaik yang bisa kita titipkan kepada generasi penerus kampung kita.":
    "Your vote today is the best legacy we can entrust to our village's next generation.",
  "Pesan KPK Ciburial RW 08": "Message from the Ciburial RW 08 Village Election Commission",
  "Gagal memuat pilihan. Coba lagi sebentar.": "Failed to load the options. Please try again in a moment.",
  "Belum ada pilihan untuk agenda ini. Hubungi panitia pemilihan.":
    "There are no options for this agenda yet. Please contact the election committee.",
  "Koneksi error:": "Connection error:",
  "Perangkat tidak mendukung NFC (Chrome Android diperlukan).":
    "This device does not support NFC (Chrome on Android is required).",
  "📡 Pemindai Aktif! Tempelkan ID Card ke belakang HP...":
    "📡 Scanner Active! Hold your ID Card against the back of the phone...",
  "Gagal mengakses NFC.": "Failed to access NFC.",
  "Kartu ditolak!": "Card rejected!",
  "Akses Ditolak: Hak suara": "Access Denied: The voting right of",
  "sudah digunakan!": "has already been used!",
  "Terverifikasi:": "Verified:",
  "Gagal menyimpan suara.": "Failed to save your vote.",
  "🎉 Suara berhasil tercatat. Terima kasih sudah memilih!":
    "🎉 Your vote has been recorded. Thank you for voting!",
  "Gagal menyimpan suara. Coba lagi.": "Failed to save your vote. Please try again.",
  "Kunci Pilihan Anda?": "Lock In Your Choice?",
  "Pilihan yang disahkan tidak bisa diubah atau dibatalkan oleh siapapun. Pastikan ini adalah keputusan terbaik Anda.":
    "A confirmed choice cannot be changed or cancelled by anyone. Make sure this is your best decision.",
  "PILIHAN ANDA:": "YOUR CHOICE:",
  "Koreksi": "Correct It",
  "Menyimpan...": "Saving...",
  "SAH! Masukkan Suara": "VALID! Cast My Vote",
  "DPT Terverifikasi": "Verified Voter",
  "motivasi": "motivation",
  "Pesan Motivasi Pemilihan": "Election Motivation Message",
  "Himbauan Komisi Pemilihan Kampung (KPK)":
    "Appeal from the Village Election Commission (KPK)",
  "Gunakan hak pilih Anda sesuai": "Use your right to vote according to your",
  "hati nurani": "conscience",
  "— bukan tekanan pihak manapun. Kartu dipakai untuk memeriksa hak pilih; pilihan yang Anda coblos dicatat sebagai hitungan tanpa nama pemilih.":
    "— not under pressure from anyone. Your card is used to check your voting right; the choice you cast is recorded as a count without the voter's name.",
  "Agenda Pemilihan Terbuka": "Open Election Agendas",
  "Tidak ada agenda pemilihan yang aktif saat ini.":
    "There is no active election agenda at the moment.",
  "KOTAK PEMILU": "ELECTION BALLOT",
  "MUSYAWARAH": "DELIBERATION",
  "Silakan masuk dan berikan suara Anda.": "Please come in and cast your vote.",
  "PAPAN PUBLIK": "PUBLIC BOARD",
  "Lihat Hasil Voting": "View Voting Results",
  "Partisipasi tampil saat agenda berjalan; hasil per kandidat dibuka setelah agenda ditutup":
    "Turnout is shown while the agenda is running; per-candidate results open after it closes",
  "Buka Live Results": "Open Live Results",
  "Cara Menggunakan Bilik Suara Digital": "How to Use the Digital Voting Booth",
  "Pilih agenda pemilihan yang aktif": "Choose an active election agenda",
  "Tempelkan e-KTP NFC ke HP petugas": "Tap your NFC e-KTP on the officer's phone",
  "Sistem verifikasi identitas & umur (18+)": "The system verifies identity & age (18+)",
  "Pilih kandidat/opsi yang Anda yakini": "Choose the candidate/option you believe in",
  "Konfirmasi pilihan pada layar berikutnya — FINAL!":
    "Confirm your choice on the next screen — FINAL!",
  "Belum Punya e-KTP Digital?": "Don't Have a Digital e-KTP Yet?",
  "e-KTP NFC Ciburial diterbitkan untuk seluruh warga RW 08 yang terdaftar. Ambil di:":
    "Ciburial NFC e-KTPs are issued to all registered RW 08 residents. Pick yours up at:",
  "Ketua RT masing-masing (RT 01, 02, 03)": "Your respective RT head (RT 01, 02, 03)",
  "Pos Digital Warga RW 08": "RW 08 Residents' Digital Post",
  "Daftar via Email: ciburial.smarthub@gmail.com": "Register via Email: ciburial.smarthub@gmail.com",
  "Bagaimana Suara Dicatat": "How Votes Are Recorded",
  "Satu orang hanya bisa memilih satu kali per agenda":
    "Each person can vote only once per agenda",
  "Penanda sudah-memilih dan hitungan pilihan disimpan terpisah":
    "The has-voted marker and the choice counts are stored separately",
  "Hitungan per pilihan tidak menyimpan nama pemilihnya":
    "The count for each choice does not store voters' names",
  "Partisipasi tampil saat berjalan; hasil per kandidat dibuka sesudah agenda tutup":
    "Turnout is shown while running; per-candidate results open after the agenda closes",
  "Panitia mengelola agenda lewat panel admin kampung":
    "The committee manages agendas through the village admin panel",
  "Anda memasuki Bilik Suara Resmi. Untuk menjaga keadilan pemilihan,":
    "You are entering the Official Voting Booth. To keep the election fair,",
  "hanya warga terdaftar (DPT) berusia 18+ tahun":
    "only registered residents (DPT) aged 18+",
  "yang dapat memberikan suara menggunakan": "may cast a vote using a",
  "e-KTP NFC Ciburial": "Ciburial NFC e-KTP",
  "NFC Scanner Belum Aktif": "NFC Scanner Not Active Yet",
  "Kembali ke Daftar Agenda": "Back to the Agenda List",
  "Identitas Anda digunakan untuk pengecekan hak pilih (anti coblos ganda). Pilihan dicatat sebagai hitungan terpisah dari penanda sudah-memilih.":
    "Your identity is used to check your voting right (preventing double voting). Your choice is recorded as a count separate from the has-voted marker.",
  "🧑‍💼 SURAT SUARA PEMILU BERGAMBAR": "🧑‍💼 PICTORIAL ELECTION BALLOT",
  "⚖️ SURAT MUSYAWARAH RW — PILIH SATU OPSI": "⚖️ RW DELIBERATION BALLOT — CHOOSE ONE OPTION",
  "📌 Petunjuk:": "📌 Instructions:",
  "Perhatikan setiap pilihan/kandidat. Tekan tombol":
    "Look at each option/candidate. Press the",
  "COBLOS": "VOTE",
  "lalu konfirmasi pada tahap terakhir. Pilihan Anda bersifat":
    "button, then confirm at the final step. Your choice is",
  "final & tidak dapat diubah": "final & cannot be changed",
  "Gagal Memuat Data Pilihan!": "Failed to Load Option Data!",
  "Coba Muat Ulang": "Try Reloading",
  "Memuat daftar pilihan...": "Loading the list of options...",
  "Pilih Opsi Ini": "Choose This Option",
  "COBLOS KANDIDAT": "VOTE FOR THIS CANDIDATE",
  "Dukung Opsi Ini": "Support This Option",

  /* ── app/voting/live/page.tsx ── */
  "Papan Hasil E-Voting": "E-Voting Results Board",
  "Agenda ditutup — hasil final": "Agenda closed — final results",
  "Agenda berjalan — partisipasi saja, hasil dibuka sesudah tutup":
    "Agenda running — turnout only, results open after closing",
  "Belum ada agenda": "No agenda yet",
  "Menghubungkan…": "Connecting…",
  "Diperbarui": "Updated",
  "tiap 5 detik": "every 5 seconds",
  "Menghubungkan ke papan hasil…": "Connecting to the results board…",
  "Belum ada agenda berjalan atau hasil final yang ditampilkan.":
    "There is no running agenda or final result being shown yet.",
  "Pemilihan": "Election",
  "Musyawarah": "Deliberation",
  "Suara masuk": "Votes in",
  "DPT belum termuat": "Voter list not loaded yet",
  "dari": "out of",
  "DPT 18+ terverifikasi tanggal lahir": "registered voters aged 18+ with verified birth dates",
  "Perolehan terbanyak": "Highest tally",
  "Unggul sementara": "Currently leading",
  "BELUM DIMULAI": "NOT STARTED YET",
  "Agenda belum dimulai": "Agenda has not started yet",
  "Partisipasi per RT": "Turnout by RT",
  "Belum ada suara masuk.": "No votes have come in yet.",
  "Hasil per kandidat dibuka sesudah agenda tutup, supaya tidak mempengaruhi pemilih berikutnya.":
    "Per-candidate results open after the agenda closes, so they do not influence later voters.",
  "Pengumuman Hasil Resmi": "Official Results Announcement",
  "Hasil seri E-Voting": "Tied E-Voting result",
  "Selamat kepada pemenang E-Voting": "Congratulations to the E-Voting winner",
  "Hasil Seri": "Tie Result",
  "Pemenang Terpilih": "Elected Winner",
  "Nomor urut": "Ballot number",
  "Selamat,": "Congratulations,",
  "Memperoleh suara terbanyak dalam": "Received the most votes in",
  "Terima kasih kepada seluruh warga yang telah menggunakan hak pilihnya.":
    "Thank you to all residents who exercised their right to vote.",
  "Perolehan suara tertinggi sama kuat, jadi belum ada pemenang yang ditetapkan. Penetapan dilanjutkan musyawarah warga.":
    "The highest vote totals are tied, so no winner has been declared yet. The decision continues through village deliberation.",
  "Suara tertinggi": "Highest votes",
  "Total suara pemenang": "Winner's total votes",
  "Perolehan": "Vote share",
  "dari total suara kandidat": "of all candidate votes",
  "Total suara masuk": "Total votes cast",
  "Perolehan Semua Kandidat": "Results for All Candidates",
  "Seri tertinggi": "Tied for highest",
  "Pemenang": "Winner",
  "Pengumuman hasil resmi; berita acara panitia menyusul.":
    "Official results announcement; the committee's official report will follow.",
  "memperoleh suara terbanyak": "received the most votes",
  "Hasil seri:": "Tie result:",
  "Pemungutan suara selesai": "Voting has finished",
  "Penetapan dilanjutkan musyawarah warga.": "The decision continues through village deliberation.",
  "Berita acara diterbitkan": "The official report was published",
  "Berita acara panitia menyusul.": "The committee's official report will follow.",
  "Unduh Berita Acara": "Download Official Report",
  "Hasil dibuka sesudah agenda tutup": "Results open after the agenda closes",
  "Dibuka dalam": "Opens in",
  "Tutup dalam": "Closes in",
  "pemilih": "voters",
  "Agenda belum dimulai, dibuka": "The agenda has not started yet, it opens",
  "sisa": "remaining",
  "Partisipasi": "Turnout",
  "Belum ada pilihan tercatat untuk agenda ini.":
    "No choices have been recorded for this agenda yet.",
  "Nomor": "Number",
  "Tertinggi": "Highest",
  "suara tercatat": "votes recorded",
  "suara": "votes",
  "Pemilihan Kampung Ciburial — gunakan e-KTP NFC Anda di bilik suara saat agenda berjalan.":
    "Ciburial Village Election — use your NFC e-KTP in the voting booth while an agenda is running.",
  "Penanda sudah-memilih dan hitungan pilihan disimpan terpisah; hitungan tidak memuat nama pemilih.":
    "The has-voted marker and the choice counts are stored separately; the counts do not contain voters' names.",
  "Belum punya e-KTP? Hubungi pengurus RT/RW setempat.":
    "Don't have a e-KTP yet? Contact your local RT/RW managers.",
  "Satu orang satu suara per agenda — kartu KK dan kartu anggota kepala keluarga yang sama tidak bisa memilih dua kali.":
    "One person, one vote per agenda — the family card and the head of family's member card cannot vote twice.",
  "Selama agenda berjalan papan ini hanya menampilkan partisipasi; hasil per kandidat dibuka setelah agenda ditutup.":
    "While the agenda is running this board only shows turnout; per-candidate results open after the agenda closes.",

  /* ── app/learning-hub/page.tsx + components/learning-hub/Dashboard.tsx ── */
  "Tamu": "Guest",
  "Buku Digital": "Digital Books",
  "Buku SIBI Kemendikdasmen, gratis": "Free SIBI books from the Ministry of Education",
  "Video Pembelajaran": "Learning Videos",
  "Kok Bisa? dan Hujan Tanda Tanya": "Kok Bisa? and Hujan Tanda Tanya",
  "Dokumen & PDF": "Documents & PDFs",
  "Panduan teknis, aturan, dan proposal desa": "Technical guides, rules, and village proposals",
  "Asisten Ciburial": "Ciburial Assistant",
  "Tanya apa pun soal administrasi desa": "Ask anything about village administration",
  "Poin sesi hanya untuk warga berkartu. Masuk dengan e-KTP untuk mengumpulkan poin.":
    "Session points are only for residents with a card. Sign in with a e-KTP to collect points.",
  "Sesi belum tercatat. Coba lagi sebentar.":
    "The session has not been recorded yet. Please try again in a moment.",
  "Sesi tercatat.": "Session recorded.",
  "Gagal menghubungi server. Sesi belum tercatat, coba lagi.":
    "Failed to reach the server. The session has not been recorded yet, please try again.",
  "Sudah selesai belajar di": "Finished learning in",
  "Selesaikan sesinya untuk mencatat": "Complete the session to record",
  "ke saldo kamu.": "to your balance.",
  "Sekali per aktivitas per hari, maksimal": "Once per activity per day, up to",
  "poin Ruang Belajar per hari.": "Learning Space points per day.",
  "Sesi selesai": "Session completed",
  "Mencatat…": "Recording…",
  "Selesaikan sesi": "Complete session",
  "Kembali ke Menu": "Back to Menu",
  "Cari judul, penulis, atau kategori...": "Search by title, author, or category...",
  "Buka": "Open",
  "Rak Buku Digital": "Digital Book Shelf",
  "Buku tidak ditemukan": "No books found",
  "Sembunyikan": "Hide",
  "Tampilkan semua": "Show all",
  "Video belum tersedia": "No videos available yet",
  "Contoh surat resmi untuk warga. Bagian dalam kurung siku [ ... ] diganti dengan data sendiri, lalu dicetak dan ditandatangani pengurus RT/RW atau desa.":
    "Sample official letters for residents. Replace the parts in square brackets [ ... ] with your own details, then print and have them signed by the RT/RW or village managers.",
  "Teks surat disalin.": "Letter text copied.",
  "Gagal menyalin. Salin manual dari teks di atas.":
    "Failed to copy. Please copy manually from the text above.",
  "Salin teks": "Copy text",
  "Ruang Belajar": "Learning Space",
  "Pengguna Umum": "General User",
  "Keluar": "Sign Out",
  "Wilujeng sumping,": "Welcome,",
  "Wilujeng sumping di Ruang Belajar": "Welcome to the Learning Space",
  "Pilih layanan pembelajaran yang ingin kamu akses hari ini. Terbuka untuk umum, tanpa perlu masuk atau menempel kartu.":
    "Choose the learning service you want to access today. Open to the public, no need to sign in or tap a card.",

  /* ── components/learning-hub/AuthScreen.tsx ── */
  "NFC butuh HP Android dengan Chrome ya": "NFC needs an Android phone with Chrome",
  "Kartu tidak terdaftar di sistem desa!": "Card not registered in the village system!",
  "Masuk Email Sedang Ditutup": "Email Sign-In Is Currently Closed",
  "Demi keamanan, masuk dengan email dan password kami matikan sementara sampai sistem akun yang aman siap. Warga Ciburial tetap bisa masuk dengan menempelkan e-KTP. Pengguna umum, mohon tunggu kabar berikutnya dari pengelola Ruang Belajar.":
    "For security, sign-in with email and password is temporarily disabled until a secure account system is ready. Ciburial residents can still sign in by tapping their e-KTP. General users, please wait for the next update from the Learning Space managers.",
  "Ruang Belajar Warga Ciburial": "Ciburial Residents' Learning Space",
  "Akses perpustakaan digital, lab komputer, video pelatihan, dan materi belajar lainnya untuk warga Ciburial.":
    "Access the digital library, computer lab, training videos, and other learning materials for Ciburial residents.",
  "Warga Ciburial": "Ciburial Residents",
  "Masuk dengan e-KTP": "Sign In with a e-KTP",
  "Tempelkan e-KTP di HP untuk masuk langsung — khusus warga Kampung Ciburial.":
    "Tap your e-KTP on the phone to sign in directly — for Ciburial Village residents only.",
  "MEMINDAI…": "SCANNING…",
  "TEMPEL KARTU": "TAP CARD",
  "HP Android · NFC aktif": "Android phone · NFC on",
  "Masuk / Daftar": "Sign In / Register",
  "Gunakan email dan password untuk mengakses materi pembelajaran digital.":
    "Use your email and password to access digital learning materials.",
  "Masuk dengan Email": "Sign In with Email",
  "Buat Akun Baru": "Create a New Account",
  "CIBURIAL ECO DIGITAL · RUANG BELAJAR": "CIBURIAL ECO DIGITAL · LEARNING SPACE",

  /* ── app/ai/page.tsx ── */
  "Siapa ketua pelaksana program ini?": "Who is the executive chair of this program?",
  "Cara donasi untuk PJU gimana?": "How do I donate for the street lighting?",
  "Bank sampah dapat poin berapa?": "How many points does the waste bank give?",
  "Ruang Belajar harus login dulu?": "Do I have to log in to the Learning Space first?",
  "Produk apa saja di Marketplace?": "What products are in the Marketplace?",
  "Saldo kas kampung berapa?": "What is the village fund balance?",
  "File harus berupa gambar (jpg/png/webp).": "The file must be an image (jpg/png/webp).",
  "Ukuran gambar maksimal 4 MB.": "Maximum image size is 4 MB.",
  "Gagal memproses gambar.": "Failed to process the image.",
  "[Foto dikirim]": "[Photo sent]",
  "Punten, sistemnya lagi ambil napas bentar. Coba lagi ya!":
    "Sorry, the system is taking a short breather. Please try again!",
  "Punten Kang, koneksinya lagi kurang stabil. Coba lagi ya!":
    "Sorry, the connection is a bit unstable right now. Please try again!",
  "Tanya soal kampung & layanan": "Ask about the village & its services",
  "Hapus": "Delete",
  "Transparan. Terukur. Berdampak.": "Transparent. Measurable. Impactful.",
  "Tanya soal kampung, layanan, donasi, bank sampah, atau belajar. Kalau datanya belum ada di website, saya bilang terus terang.":
    "Ask about the village, services, donations, the waste bank, or learning. If the data is not on the website yet, I will tell you honestly.",
  "Tap ikon mic untuk input suara (Bahasa Indonesia)":
    "Tap the mic icon for voice input (Indonesian)",
  "Percakapan tidak disimpan di server kami": "Conversations are not stored on our server",
  "Lampiran": "Attachment",
  "Hapus foto": "Remove photo",
  "Kirim foto dari galeri": "Send a photo from the gallery",
  "Ambil foto langsung": "Take a photo now",
  "Input suara": "Voice input",
  "Bicara sekarang...": "Speak now...",
  "Tanya soal Ciburial...": "Ask about Ciburial...",
  "AI Ciburial dapat membuat kesalahan. Harap verifikasi informasi penting secara mandiri.":
    "Ciburial AI can make mistakes. Please verify important information independently.",

  /* ── app/error.tsx ── */
  "Terjadi Kesalahan": "Something Went Wrong",
  "Mohon maaf, ada yang tidak beres. Silakan coba lagi atau kembali ke beranda.":
    "Sorry, something is not right. Please try again or return to the home page.",
  "Coba Lagi": "Try Again",

  /* ── app/not-found.tsx ── */
  "Halaman tidak ditemukan": "Page not found",
  "Sepertinya jalan yang kamu tuju belum ada di peta Ciburial.":
    "It seems the road you are heading to is not on the Ciburial map yet.",
  "Yuk kembali ke beranda!": "Let's head back home!",
  "← Kembali ke Beranda": "← Back to Home",

  /* ── components/SelipanInfo.tsx ── */
  "Diperbarui otomatis": "Updated automatically",
  "Baca di sumbernya →": "Read at the source →",
  "Info Sehat Anak & Bunda": "Child & Mother Health Info",
  "Info Keamanan Lingkungan": "Neighbourhood Safety Info",
  "Info Zakat & Kebaikan": "Zakat & Giving Info",
  "Info Lingkungan & Sampah": "Environment & Waste Info",
  "Info Kampung & Daerah": "Village & Regional Info",
  "Info Pelayanan & Kampung": "Public Services & Village Info",
  "Info Usaha & Ekonomi Warga": "Local Business & Economy Info",
  "Info Demokrasi & Musyawarah": "Democracy & Deliberation Info",
  "Info Belajar & Pendidikan": "Learning & Education Info",
};
