// Selipan info layanan — RSS kategori dari media terpercaya yang
// sama dengan halaman Berita, disaring kata kunci per halaman.
// Judul + ringkasan pendek + sumber + tautan; isi penuh di sumber.
// Cache server 30 menit (revalidate di ambilRss), jadi info terbaru
// otomatis berganti tanpa input manual.
import { ambilRss, type Berita } from "./berita";

export type TopikInfo =
  | "posyandu" | "ronda" | "zakat" | "bank-sampah" | "kalender"
  | "pengaduan" | "tukar-poin" | "voting" | "ruang-belajar";

interface KonfigTopik {
  sumber: { nama: string; url: string }[];
  kataKunci: string[];
}

const TOPIK: Record<TopikInfo, KonfigTopik> = {
  posyandu: {
    sumber: [
      { nama: "Detik Health", url: "https://health.detik.com/rss" },
      { nama: "Republika", url: "https://www.republika.co.id/rss/gaya-hidup" },
    ],
    kataKunci: ["anak", "balita", "bayi", "gizi", "stunting", "imunisasi", "posyandu", "ibu hamil", "makanan sehat", "tumbuh kembang", "asi"],
  },
  ronda: {
    sumber: [
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/hukum.xml" },
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/metro.xml" },
    ],
    kataKunci: ["keamanan lingkungan", "kamtibmas", "patroli", "pencurian", "ronda", "kriminal", "maling", "begal", "kebakaran"],
  },
  zakat: {
    sumber: [
      { nama: "Republika", url: "https://www.republika.co.id/rss/khazanah" },
    ],
    kataKunci: ["zakat", "sedekah", "infak", "wakaf", "mustahik", "baznas", "fitrah"],
  },
  "bank-sampah": {
    sumber: [
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/humaniora.xml" },
      { nama: "Republika", url: "https://www.republika.co.id/rss/daerah" },
    ],
    kataKunci: ["sampah", "daur ulang", "lingkungan", "plastik", "bank sampah", "kompos", "kebersihan"],
  },
  kalender: {
    sumber: [
      { nama: "Republika", url: "https://www.republika.co.id/rss/daerah" },
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/humaniora.xml" },
    ],
    kataKunci: ["garut", "jawa barat", "desa", "festival", "budaya", "kegiatan warga"],
  },
  pengaduan: {
    sumber: [
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/metro.xml" },
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/hukum.xml" },
    ],
    kataKunci: ["pelayanan publik", "pemerintah daerah", "infrastruktur", "jalan rusak", "pengaduan", "perbaikan jalan", "banjir", "sampah"],
  },
  "tukar-poin": {
    sumber: [
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/ekonomi.xml" },
      { nama: "Republika", url: "https://www.republika.co.id/rss/ekonomi" },
    ],
    kataKunci: ["umkm", "harga pangan", "harga sembako", "pasar tradisional", "usaha warga", "koperasi", "ekonomi desa", "sembako"],
  },
  voting: {
    sumber: [
      { nama: "ANTARA", url: "https://www.antaranews.com/rss/politik.xml" },
    ],
    kataKunci: ["pemilu", "pilkada", "demokrasi", "musyawarah", "pemilihan umum", "kpu", "bawaslu"],
  },
  "ruang-belajar": {
    sumber: [
      { nama: "Republika", url: "https://www.republika.co.id/rss/pendidikan" },
    ],
    kataKunci: ["sekolah", "belajar", "siswa", "guru", "buku", "pendidikan", "literasi"],
  },
};

export function topikValid(s: string | null): s is TopikInfo {
  return !!s && Object.hasOwn(TOPIK, s);
}

export async function ambilInfoLayanan(topik: TopikInfo): Promise<Berita[]> {
  const k = TOPIK[topik];
  const hasil = await Promise.allSettled(k.sumber.map((s) => ambilRss(s.url, s.nama)));
  const semua = hasil.flatMap((h) => (h.status === "fulfilled" ? h.value : []));
  const terlihat = new Set<string>();
  const unik = semua
    .sort((a, b) => b.terbit - a.terbit)
    .filter((b) => {
      const kunci = b.judul.toLowerCase();
      if (terlihat.has(kunci)) return false;
      terlihat.add(kunci);
      return true;
    });
  const skor = (b: Berita) => {
    const judul = b.judul.toLowerCase();
    const ringkasan = b.ringkasan.toLowerCase();
    return k.kataKunci.reduce(
      (n, kata) => n + (judul.includes(kata) ? 3 : 0) + (ringkasan.includes(kata) ? 1 : 0),
      0,
    );
  };
  const relevan = unik.filter((b) => skor(b) >= 3).sort((a, b) => skor(b) - skor(a) || b.terbit - a.terbit);
  // Yang benar-benar relevan didahulukan; lengkapi dari kategori
  // yang sama hanya bila hampir kosong, supaya tidak asal tampil.
  const pilihan = (relevan.length >= 2
    ? relevan
    : [...relevan, ...unik.filter((b) => !relevan.includes(b))]
  ).slice(0, 3);
  return pilihan.map((b) => ({ ...b, gambar: null, ringkasan: b.ringkasan.slice(0, 140) }));
}
