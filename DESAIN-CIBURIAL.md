# Desain Ciburial — Sistem Warna & Aturan Pakai

Fondasi visual Ciburial Eco-Digital Village. Jiwa warga RW 08, masjid
Al Husain sebagai pusat, gotong royong yang dicatat digital. Elegan,
simpel, berbobot — bukan template rame.

Sumber kebenaran token: `app/globals.css` (`:root`). Situs selalu terang; mode gelap dibuang 14 Des 2026 atas perintah Ubay.
Dokumen ini aturan pakainya. Halaman baru **wajib** mengikuti; halaman lama
ikut rapi lewat pemetaan variabel lama (lihat bawah).

## Palet resmi

Turunan sistem warna Kiva (perintah Ubay 14 Des 2026): hijau cerah
bertekstur halus sebagai warna utama hero/panel, hijau tua untuk tombol
dan teks di atasnya, krem/putih hangat sebagai latar, amber dan
terracotta sebagai aksen hangat secukupnya, status sekeluarga
(hijau–amber–terracotta–sage). Tidak ada biru/pink/ungu liar.

| Token | Nilai | Peran |
|---|---|---|
| `--warna-utama` | `#1C3A2B` | Hijau tua masjid — judul, jangkar identitas |
| `--warna-utama-pekat` | `#1C3A2B` | Selalu gelap: latar header/footer/nav, teks di atasnya krem `#FAF7F1` |
| `--warna-utama-sedang` | `#2D5A40` | Sub-judul, harga, keadaan aktif |
| `--warna-utama-lembut` | `#4E7D5E` | Ikon, garis hijau halus, hover border |
| `--warna-aksi` | `#2E7D4F` | Tombol utama, tautan, indikator aktif |
| `--warna-aksi-terang` | `#6FAF87` | Aksen hijau muda, grafik |
| `--warna-aksi-gelap` | `#1F5C38` | Hover tombol utama |
| `--warna-latar` | `#FAF7F1` | Krem hangat — latar halaman |
| `--warna-permukaan` | `#FFFDF8` | Kartu, panel, input |
| `--warna-permukaan-lembut` | `#F1ECE1` | Panel lembut, chip, hover baris |
| `--warna-pekat` | `#1E2A23` | Footer, panel gelap |
| `--warna-aksen` | `#AC8A4E` | Emas tanah — garis dekorasi, penanda aktif |
| `--warna-aksen-terang` | `#C9A961` | Emas muda di atas gelap |
| `--warna-tanah` | `#66543F` | Cokelat tanah pendukung |
| `--warna-tanah-lembut` | `#9C8B76` | Tanah pudar, dekorasi |
| `--warna-teks` | `#16211B` | Tinta hijau-hitam — teks utama |
| `--warna-teks-lembut` | `#4E5B52` | Teks sekunder |
| `--warna-teks-samar` | `#6E7A70` | Label kecil, keterangan |
| `--warna-garis` | `#E3DCCF` | Border, pemisah |
| `--warna-sukses` / `-latar` | `#1E6B3C` / `#E7F1E9` | `#8FD0A6` / `#14301F` | Berhasil, terverifikasi |
| `--warna-peringatan` / `-latar` | `#8A6219` / `#F7EEDD` | `#E3C078` / `#33270F` | Perlu perhatian, menunggu |
| `--warna-bahaya` / `-latar` | `#9C3226` / `#F9ECE8` | `#E8A294` / `#381A14` | Gagal, ditolak, hapus (terracotta, bukan pink) |
| `--warna-info` / `-latar` | `#3A5A6B` / `#E7EDF0` | `#9DBECC` / `#16262E` | Informasi netral |

Bayangan & bentuk bersama: `--bayangan-kartu`, `--bayangan-angkat`,
`--radius-kartu` (16px).

## Aturan pakai

1. **Token, bukan hex.** Kode baru memakai `var(--warna-*)`. Hex liar baru
   dilarang — itu sumber warna nabrak selama ini (74 hex berbeda dipakai
   ≥4 kali; pink `#F43F5E`, biru `#1A3A6B`/`#3B82F6`, slate Tailwind
   `#111827`/`#64748B` ikut masuk tanpa izin).
2. **Satu jangkar.** Hijau tua masjid di atas krem. Emas hanya aksen kecil
   (garis 44px, penanda aktif, angka besar) — bukan latar, bukan teks kecil
   (kontras emas di krem hanya ±3:1).
3. **Tombol utama** `--warna-aksi`, hover `--warna-aksi-gelap`, teks
   `#FFFDF8`. Satu tombol utama per layar/seksi.
4. **Kartu tenang:** permukaan + border `--warna-garis` + `--bayangan-kartu`.
   Hover cukup angkat 2–3px + `--bayangan-angkat`. Tanpa glow, tanpa
   gradasi neon, tanpa teks gradasi.
5. **Status** selalu pasangan teks+latar token status (atau kelas
   `.chip-status` + `.chip-sukses/.chip-peringatan/.chip-bahaya/.chip-info`).
6. **Target sentuh ≥44px** untuk semua tombol/tautan aksi, terutama admin
   dan marketplace.
7. **Selalu terang.** Mode gelap sudah dibuang; jangan tanam lagi toggle,
   `data-theme`, atau varian warna gelap.
8. Label navigasi jujur sesuai isi tujuan (Kegiatan, bukan Galeri;
   Tentang, bukan Profil).

## Dilarang

- Pink/magenta (`#F43F5E`, `#E11D48`, dst.), ungu liar, biru terang liar.
- Hitam-emas mewah ala template, gradasi hijau neon (`#4FBF7E` sebagai
  latar tombol), glow/pulse berwarna, bayangan besar berwarna.
- Badge/chip berlebih, emoji sebagai ikon UI, kartu statistik rame.
- Menyalin tema IYS Works / portofolio pribadi ke Ciburial.

## Variabel lama (sudah dipetakan, jangan dipakai di kode baru)

`--fo→utama`, `--fm→utama-sedang`, `--fl→utama-lembut`,
`--cr→latar`, `--cd→permukaan-lembut`, `--cw→permukaan`,
`--go→aksen`, `--gl→aksen-terang`,
`--ea→pekat`, `--em→tanah`, `--el→tanah-lembut`,
`--tp→teks`, `--ts→teks-lembut`, `--tm→teks-samar`,
`--bo→garis`, `--gb/--gt→sukses-latar/sukses`,
`--rb/--rt→bahaya-latar/bahaya`,
`--accent→aksi`, `--accent-light→aksi-terang`, `--accent-dark→aksi-gelap`.

Catatan: hex inline lama (mis. `#2F8F4E`, `#1C3A2B` ditulis langsung di
halaman) tidak ikut token — paket halaman berikutnya menggantinya bertahap
ke token terdekat (`#2F8F4E`→`--warna-aksi`, `#4FBF7E`→`--warna-aksi-terang`,
`#F43F5E`→`--warna-bahaya`, `#6B7C6D`→`--warna-teks-lembut`).

## Kelas bersama yang tersedia

Umum (di `app/globals.css`): `.kartu-tenang`, `.chip-status` +
`.chip-sukses/.chip-peringatan/.chip-bahaya/.chip-info`,
`.btn-heroic` (tombol utama), `.badge-heroic`, `.tag-heroic`, `.fi` (input),
`.tbl` (tabel), `.dl` (garis emas), `.sec-title`.

Marketplace (`.mp-*`, untuk paket marketplace — jangan bikin gaya sendiri):

| Kelas | Untuk |
|---|---|
| `.mp-grid` | Grid produk: 2 kolom HP, 3 tablet, 4 desktop |
| `.mp-kartu` | Kartu produk (boleh `<a>`) |
| `.mp-foto` | Foto produk, rasio 4:3, `object-fit:cover` |
| `.mp-isi` | Badan kartu |
| `.mp-nama` | Nama produk (maks 2 baris) |
| `.mp-penjual` | Nama penjual/warga |
| `.mp-harga` / `.mp-harga-coret` | Harga / harga coret |
| `.mp-aksi` | Baris tombol di kaki kartu |
| `.mp-tombol-beli` | Tombol beli (utama, ≥44px) |
| `.mp-tombol-keranjang` | Tombol keranjang (ikon, 44×44) |
| `.mp-chip` / `.mp-chip-aktif` | Chip kategori/filter (≥44px) |
| `.mp-badge` / `.mp-badge-habis` / `.mp-badge-baru` | Badge stok/promo di foto |

Admin (di `app/admin/admin-shared.css`): `.admin-kartu`, `.pintu-modul`
(grid pintu 2/3/4 kolom), `.admin-nav-*`. Target ≥44px sudah dipaksakan.
