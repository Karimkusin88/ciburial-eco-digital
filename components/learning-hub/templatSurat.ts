// Templat surat resmi untuk warga — tanpa data pribadi siapa pun.
// Bagian dalam kurung siku [ ... ] diganti warga dengan data sendiri
// sebelum dicetak dan ditandatangani pengurus RT/RW atau desa.
export interface TemplatSurat {
  id: string;
  judul: string;
  guna: string;
  isi: string;
}

const KOP = `RUKUN WARGA 08
KAMPUNG CIBURIAL, DESA HANJUANG
KECAMATAN BUNGBULANG, KABUPATEN GARUT`;

export const TEMPLAT_SURAT: TemplatSurat[] = [
  {
    id: "domisili",
    judul: "Surat Keterangan Domisili",
    guna: "Bukti tinggal untuk keperluan administrasi, sekolah, atau pekerjaan.",
    isi: `${KOP}

SURAT KETERANGAN DOMISILI
Nomor: [___/RW08/___/20__]

Yang bertanda tangan di bawah ini, Ketua RW 08 Kampung Ciburial, Desa Hanjuang, Kecamatan Bungbulang, Kabupaten Garut, menerangkan bahwa:

Nama            : [Nama lengkap]
NIK             : [Nomor Induk Kependudukan]
Tempat/Tgl Lahir: [Tempat, tanggal lahir]
Pekerjaan       : [Pekerjaan]
Alamat          : Kp. Ciburial RT [__] RW 08, Desa Hanjuang,
                  Kec. Bungbulang, Kab. Garut

adalah benar warga yang berdomisili di alamat tersebut di atas.

Surat keterangan ini dibuat untuk keperluan [sebutkan keperluan], dan agar dapat dipergunakan sebagaimana mestinya.

Ciburial, [tanggal bulan tahun]

Ketua RW 08,


[Nama Ketua RW]`,
  },
  {
    id: "pengantar-rt-rw",
    judul: "Surat Pengantar RT/RW",
    guna: "Pengantar mengurus KTP, KK, SKCK, dan layanan desa lainnya.",
    isi: `${KOP}

SURAT PENGANTAR
Nomor: [___/RW08/___/20__]

Kepada Yth.
Kepala Desa Hanjuang
di tempat

Dengan hormat,
Kami pengurus RW 08 Kampung Ciburial menerangkan bahwa warga di bawah ini:

Nama            : [Nama lengkap]
NIK             : [Nomor Induk Kependudukan]
Tempat/Tgl Lahir: [Tempat, tanggal lahir]
Alamat          : Kp. Ciburial RT [__] RW 08, Desa Hanjuang,
                  Kec. Bungbulang, Kab. Garut

bermaksud mengurus [KTP/KK/SKCK/lainnya]. Mohon kiranya Bapak/Ibu dapat membantu proses pengurusannya sesuai ketentuan yang berlaku.

Demikian surat pengantar ini kami buat. Atas perhatian dan bantuannya kami ucapkan terima kasih.

Ciburial, [tanggal bulan tahun]

Ketua RT [__],                  Ketua RW 08,



[Nama Ketua RT]                 [Nama Ketua RW]`,
  },
  {
    id: "izin-keramaian",
    judul: "Surat Permohonan Izin Keramaian",
    guna: "Izin hajatan, pengajian besar, atau acara yang memakai jalan/ruang umum.",
    isi: `${KOP}

Ciburial, [tanggal bulan tahun]
Nomor    : [___/RW08/___/20__]
Lampiran : -
Perihal  : Permohonan Izin Keramaian

Kepada Yth.
Kepala Desa Hanjuang
di tempat

Dengan hormat,
Saya yang bertanda tangan di bawah ini:

Nama    : [Nama lengkap]
NIK     : [Nomor Induk Kependudukan]
Alamat  : Kp. Ciburial RT [__] RW 08, Desa Hanjuang,
          Kec. Bungbulang, Kab. Garut
Telepon : [Nomor telepon]

bermaksud mengadakan acara [hajatan pernikahan/khitanan/pengajian/lainnya] pada:

Hari/Tanggal : [Hari, tanggal]
Waktu        : [Pukul mulai] s.d. selesai
Tempat       : [Lokasi acara]

Sehubungan dengan hal tersebut, saya memohon izin dan pemberitahuan kepada pemerintah desa. Saya bersedia menjaga ketertiban, kebersihan, dan tidak mengganggu ketenteraman warga sekitar selama acara berlangsung.

Demikian permohonan ini saya sampaikan. Atas perhatian dan izin yang diberikan, saya ucapkan terima kasih.

Hormat saya,



[Nama pemohon]

Mengetahui,
Ketua RW 08,



[Nama Ketua RW]`,
  },
  {
    id: "permohonan-bantuan",
    judul: "Surat Permohonan Bantuan",
    guna: "Mengajukan bantuan sosial, perbaikan rumah, atau bantuan kegiatan warga.",
    isi: `${KOP}

Ciburial, [tanggal bulan tahun]
Nomor    : [___/RW08/___/20__]
Lampiran : [Fotokopi KTP/KK, bila ada]
Perihal  : Permohonan Bantuan [sebutkan jenis bantuan]

Kepada Yth.
[Nama instansi/lembaga yang dituju]
di tempat

Dengan hormat,
Saya yang bertanda tangan di bawah ini:

Nama    : [Nama lengkap]
NIK     : [Nomor Induk Kependudukan]
Alamat  : Kp. Ciburial RT [__] RW 08, Desa Hanjuang,
          Kec. Bungbulang, Kab. Garut
Telepon : [Nomor telepon]

dengan ini mengajukan permohonan bantuan berupa [sebutkan bantuan yang dibutuhkan]. Permohonan ini saya ajukan karena [jelaskan kondisi/kebutuhan secara singkat dan jujur].

Sebagai bahan pertimbangan, saya lampirkan dokumen pendukung sebagaimana terlampir. Besar harapan saya permohonan ini dapat dikabulkan.

Demikian surat ini saya buat dengan sebenar-benarnya. Atas perhatian dan bantuannya saya ucapkan terima kasih.

Hormat saya,



[Nama pemohon]

Mengetahui,
Ketua RW 08,



[Nama Ketua RW]`,
  },
  {
    id: "keterangan-usaha",
    judul: "Surat Keterangan Usaha",
    guna: "Bukti memiliki usaha untuk pengajuan modal, NIB, atau keperluan bank.",
    isi: `${KOP}

SURAT KETERANGAN USAHA
Nomor: [___/RW08/___/20__]

Yang bertanda tangan di bawah ini, Ketua RW 08 Kampung Ciburial, Desa Hanjuang, Kecamatan Bungbulang, Kabupaten Garut, menerangkan bahwa:

Nama            : [Nama lengkap]
NIK             : [Nomor Induk Kependudukan]
Alamat          : Kp. Ciburial RT [__] RW 08, Desa Hanjuang,
                  Kec. Bungbulang, Kab. Garut
Jenis Usaha     : [Warung kelontong/kerajinan/pertanian/lainnya]
Alamat Usaha    : [Alamat tempat usaha]
Sejak Tahun     : [Tahun mulai usaha]

adalah benar warga kami yang menjalankan usaha tersebut di atas.

Surat keterangan ini dibuat untuk keperluan [pengajuan modal/perizinan/lainnya], dan agar dapat dipergunakan sebagaimana mestinya.

Ciburial, [tanggal bulan tahun]

Ketua RW 08,



[Nama Ketua RW]`,
  },
  {
    id: "proposal-kegiatan",
    judul: "Proposal Kegiatan Warga",
    guna: "Usulan kegiatan kampung: kerja bakti, PJU, drainase, pengolahan sampah, dan lainnya.",
    isi: `PROPOSAL KEGIATAN
[JUDUL KEGIATAN, mis. PEMASANGAN LAMPU PENERANGAN JALAN UMUM]
KAMPUNG CIBURIAL RW 08, DESA HANJUANG
KECAMATAN BUNGBULANG, KABUPATEN GARUT

A. LATAR BELAKANG
[Jelaskan kondisi saat ini dan masalah yang ingin diselesaikan,
mis. jalan kampung gelap pada malam hari sehingga rawan kecelakaan
dan tindak kejahatan.]

B. TUJUAN
1. [Tujuan pertama]
2. [Tujuan kedua]
3. [Tujuan ketiga]

C. RENCANA KEGIATAN
Nama kegiatan : [Nama kegiatan]
Waktu         : [Hari/tanggal pelaksanaan]
Tempat        : [Lokasi]
Pelaksana     : Warga RW 08 Kampung Ciburial

D. RINCIAN ANGGARAN
1. [Kebutuhan pertama]  : Rp [jumlah]
2. [Kebutuhan kedua]    : Rp [jumlah]
3. [Kebutuhan ketiga]   : Rp [jumlah]
Total                   : Rp [total]

E. PENUTUP
Demikian proposal ini kami susun. Besar harapan kami kegiatan ini
mendapat dukungan dari berbagai pihak demi kemajuan Kampung Ciburial.
Atas perhatian dan dukungannya kami ucapkan terima kasih.

Ciburial, [tanggal bulan tahun]

Ketua Pelaksana,                Ketua RW 08,



[Nama]                          [Nama Ketua RW]`,
  },
  {
    id: "undangan",
    judul: "Surat Undangan Rapat Warga",
    guna: "Undangan musyawarah, pengajian, atau pertemuan warga.",
    isi: `${KOP}

Ciburial, [tanggal bulan tahun]
Nomor   : [___/RW08/___/20__]
Perihal : Undangan [Musyawarah Warga/Pengajian/lainnya]

Kepada Yth.
Bapak/Ibu Warga RW 08 Kampung Ciburial
di tempat

Assalamu'alaikum warahmatullahi wabarakatuh.

Dengan hormat, kami mengundang Bapak/Ibu untuk hadir pada:

Hari/Tanggal : [Hari, tanggal]
Waktu        : [Pukul] s.d. selesai
Tempat       : [Masjid Al Husain/balai warga/lainnya]
Acara        : [Agenda yang akan dibahas]

Mengingat pentingnya acara tersebut, kami sangat mengharapkan kehadiran Bapak/Ibu tepat pada waktunya.

Demikian undangan ini kami sampaikan. Atas perhatian dan kehadirannya kami ucapkan terima kasih.

Wassalamu'alaikum warahmatullahi wabarakatuh.

Ketua RW 08,



[Nama Ketua RW]`,
  },
  {
    id: "berita-acara",
    judul: "Berita Acara Musyawarah",
    guna: "Catatan resmi hasil musyawarah dan keputusan bersama warga.",
    isi: `${KOP}

BERITA ACARA MUSYAWARAH WARGA
Nomor: [___/RW08/___/20__]

Pada hari ini, [hari], tanggal [tanggal bulan tahun], bertempat di
[Masjid Al Husain/balai warga], telah dilaksanakan musyawarah warga
RW 08 Kampung Ciburial, Desa Hanjuang, Kecamatan Bungbulang,
Kabupaten Garut, dengan agenda [sebutkan agenda musyawarah].

Musyawarah dihadiri oleh [jumlah] orang warga sebagaimana daftar
hadir terlampir, dan dipimpin oleh [nama pimpinan rapat].

Setelah melalui pembahasan bersama, musyawarah menyepakati hal-hal
sebagai berikut:
1. [Keputusan pertama]
2. [Keputusan kedua]
3. [Keputusan ketiga]

Demikian berita acara ini dibuat dengan sebenar-benarnya untuk
dapat dipergunakan sebagaimana mestinya.

Ciburial, [tanggal bulan tahun]

Pimpinan Rapat,                 Notulen,



[Nama]                          [Nama]

Mengetahui,
Ketua RW 08,



[Nama Ketua RW]`,
  },
];
