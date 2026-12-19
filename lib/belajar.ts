// Konten Learning Hub bahasa Indonesia dari sumber terbuka, ditarik
// server-side dan diperbarui berkala lewat cache Next (6 jam).
// Ebook: katalog SIBI Kemendikdasmen (buku pendidikan resmi pemerintah,
// gratis) lewat API katalog publiknya — sampul, judul, jenjang, dan
// tautan baca/unduh di SIBI.
// Video: RSS publik kanal edukasi Indonesia di YouTube (Kok Bisa? dan
// Hujan Tanda Tanya) — judul, kanal, thumbnail, tautan tonton.

export interface EbookOtomatis {
  id: string;
  judul: string;
  penulis: string;
  kategori: string;
  jenis_buku: "ebook";
  file_url: string;
  foto_sampul: string | null;
  sumber: string;
}

export interface VideoOtomatis {
  id: string;
  judul: string;
  url: string;
  kategori: string;
  sumber: string;
}

interface BukuSibi {
  id: string;
  judul: string;
  image: string | null;
  tipe_file: string;
  jenis_buku: string;
  jenjang: string | null;
}

// Rak per materi/jenjang. Urutan tampil mengikuti urutan ini.
const RAK: Array<{ label: string; cocok: (b: BukuSibi) => boolean }> = [
  {
    label: "Buku Anak",
    cocok: (b) =>
      b.jenis_buku === "nonteks" &&
      ["PAUD", "A", "B1", "B2", "B3"].includes((b.jenjang ?? "").trim()),
  },
  { label: "SD/MI", cocok: (b) => /^SD/.test((b.jenjang ?? "").trim()) },
  { label: "SMP/MTs", cocok: (b) => /^SMP/.test((b.jenjang ?? "").trim()) },
  {
    label: "SMA/SMK",
    cocok: (b) => /^(SMA|SMK)/.test((b.jenjang ?? "").trim()),
  },
  {
    label: "Bacaan Umum",
    cocok: (b) =>
      b.jenis_buku === "nonteks" &&
      ["C", "D", "E"].includes((b.jenjang ?? "").trim()),
  },
];

const MAKS_PER_RAK = 60;

export async function ambilEbookOtomatis(): Promise<EbookOtomatis[]> {
  const res = await fetch("https://api.buku.cloudapp.web.id/katalog/books", {
    headers: { "User-Agent": "KarangTarunaCiburial/1.0 (learning hub)" },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`SIBI HTTP ${res.status}`);
  const katalog = (await res.json()) as BukuSibi[];
  if (!Array.isArray(katalog)) return [];

  // Hanya PDF yang bisa dibaca umum; edisi Braille disisihkan dari rak
  // utama supaya tidak mendominasi (isinya duplikat judul reguler).
  const layak = katalog.filter(
    (b) =>
      b.tipe_file === "pdf" &&
      b.judul &&
      !/brail/i.test(b.judul),
  );

  const hasil: EbookOtomatis[] = [];
  const terlihat = new Set<string>();
  for (const rak of RAK) {
    // Kurikulum Merdeka didahulukan dari K-13 untuk judul yang sama.
    const urut = layak
      .filter(rak.cocok)
      .sort((a, b) => {
        const skor = (x: BukuSibi) =>
          x.jenis_buku === "kurmer" ? 0 : x.jenis_buku === "nonteks" ? 1 : 2;
        return skor(a) - skor(b);
      });
    let jumlah = 0;
    for (const b of urut) {
      if (jumlah >= MAKS_PER_RAK) break;
      const kunci = b.judul.toLowerCase().replace(/\s+/g, " ").trim();
      if (terlihat.has(kunci)) continue;
      terlihat.add(kunci);
      jumlah++;
      hasil.push({
        id: `sibi-${b.id}`,
        judul: b.judul,
        penulis: b.jenjang ? `Jenjang ${b.jenjang.trim()}` : "SIBI Kemendikdasmen",
        kategori: rak.label,
        jenis_buku: "ebook",
        file_url: `https://buku.kemendikdasmen.go.id/katalog/${b.id}`,
        foto_sampul: b.image || null,
        sumber: "SIBI Kemendikdasmen",
      });
    }
  }
  return hasil;
}

const KANAL = [
  { id: "UCu0yQD7NFMyLu_-TmKa4Hqg", nama: "Kok Bisa?" },
  { id: "UC5dn6JdeSgWzcNL7NuvMEKQ", nama: "Hujan Tanda Tanya" },
];

function dekodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

async function ambilVideoRss(kanal: (typeof KANAL)[number]): Promise<VideoOtomatis[]> {
  const res = await fetch(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${kanal.id}`,
    { next: { revalidate: 21600 }, signal: AbortSignal.timeout(15000) },
  );
  if (!res.ok) throw new Error(`RSS YouTube HTTP ${res.status}`);
  const xml = await res.text();
  return xml.split("<entry>").slice(1, 16).map((e) => {
    const videoId = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? "";
    const judul = dekodeXml(e.match(/<title>([^<]+)<\/title>/)?.[1] ?? "");
    return {
      id: `yt-${videoId}`,
      judul,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      kategori: kanal.nama,
      sumber: kanal.nama,
    };
  }).filter((v) => v.judul && v.id.length > 3);
}

/*
 * Cadangan saat RSS YouTube menolak/gangguan (terjadi 19 Des 2026:
 * kedua kanal membalas 503 sehingga API video kosong). Judul dan ID
 * dibaca dari ytInitialData halaman /videos kanal resmi yang sama,
 * jadi tidak ada video karangan. Parser menelusuri lockupViewModel
 * (format baru) dan videoRenderer (format lama).
 */
async function ambilVideoHalamanKanal(
  kanal: (typeof KANAL)[number],
): Promise<VideoOtomatis[]> {
  const res = await fetch(`https://www.youtube.com/channel/${kanal.id}/videos`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36",
      "Accept-Language": "id-ID,id;q=0.9",
    },
    next: { revalidate: 21600 },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`Halaman kanal YouTube HTTP ${res.status}`);
  const html = await res.text();
  const cocok = html.match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/);
  if (!cocok) throw new Error("ytInitialData tidak ditemukan");
  const data: unknown = JSON.parse(cocok[1]);
  const terlihat = new Set<string>();
  const hasil: VideoOtomatis[] = [];

  const tambah = (videoId: unknown, judul: unknown) => {
    if (typeof videoId !== "string" || typeof judul !== "string") return;
    const bersih = judul.trim();
    if (!/^[\w-]{6,}$/.test(videoId) || !bersih || terlihat.has(videoId)) return;
    terlihat.add(videoId);
    hasil.push({
      id: `yt-${videoId}`,
      judul: bersih,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      kategori: kanal.nama,
      sumber: kanal.nama,
    });
  };

  const telusuri = (nilai: unknown): void => {
    if (hasil.length >= 15) return;
    if (Array.isArray(nilai)) {
      for (const item of nilai) telusuri(item);
      return;
    }
    if (!nilai || typeof nilai !== "object") return;
    const obj = nilai as Record<string, any>;
    const lockup = obj.lockupViewModel;
    if (lockup) {
      tambah(
        lockup.contentId,
        lockup.metadata?.lockupMetadataViewModel?.title?.content,
      );
    }
    const renderer = obj.videoRenderer;
    if (renderer) {
      const judul = Array.isArray(renderer.title?.runs)
        ? renderer.title.runs.map((r: any) => r?.text ?? "").join("")
        : renderer.title?.simpleText;
      tambah(renderer.videoId, judul);
    }
    for (const item of Object.values(obj)) telusuri(item);
  };

  telusuri(data);
  if (!hasil.length) throw new Error("Tidak ada video terbaca dari halaman kanal");
  return hasil.slice(0, 15);
}

export async function ambilVideoOtomatis(): Promise<VideoOtomatis[]> {
  const hasil = await Promise.allSettled(
    KANAL.map(async (kanal) => {
      try {
        const rss = await ambilVideoRss(kanal);
        if (rss.length >= 15) return rss;
        throw new Error("RSS YouTube belum lengkap");
      } catch {
        return ambilVideoHalamanKanal(kanal);
      }
    }),
  );
  const semua: VideoOtomatis[] = [];
  for (const r of hasil) if (r.status === "fulfilled") semua.push(...r.value);
  return semua;
}
