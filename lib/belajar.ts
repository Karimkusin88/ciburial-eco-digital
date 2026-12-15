// Konten Learning Hub dari sumber terbuka, ditarik server-side dan
// diperbarui berkala lewat cache Next (lihat route API-nya).
// Ebook: Open Library (katalog terbuka Internet Archive) — sampul,
// judul, penulis, dan tautan baca di sumbernya.
// Video: RSS publik kanal edukasi resmi di YouTube — judul, kanal,
// thumbnail, dan tautan tonton di YouTube.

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

const RAK = [
  { subjek: "children", label: "Anak" },
  { subjek: "science", label: "Sains" },
  { subjek: "mathematics", label: "Matematika" },
  { subjek: "history", label: "Sejarah" },
  { subjek: "agriculture", label: "Pertanian" },
];

const KANAL = [
  { id: "UC4a-Gbdw7vOaccHmFo40b9g", nama: "Khan Academy" },
  { id: "UCsooa4yRKGN_zEE8iknghZA", nama: "TED-Ed" },
  { id: "UCX6b17PVsYBQ0ip5gyeme-Q", nama: "CrashCourse" },
];

async function ambilJson(url: string): Promise<unknown> {
  const res = await fetch(url, {
    headers: { "User-Agent": "CiburialEcoDigital/1.0 (learning hub)" },
    next: { revalidate: 21600 },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function ambilEbookOtomatis(): Promise<EbookOtomatis[]> {
  const hasil = await Promise.allSettled(
    RAK.map(async (rak) => {
      const data = (await ambilJson(
        `https://openlibrary.org/subjects/${rak.subjek}.json?limit=12&sort=rating`,
      )) as { works?: Array<Record<string, unknown>> };
      return (data.works ?? []).map((w) => {
        const authors = (w.authors as Array<{ name?: string }> | undefined) ?? [];
        const cover = w.cover_id as number | undefined;
        return {
          id: `ol-${String(w.key ?? "")}`,
          judul: String(w.title ?? "Tanpa judul"),
          penulis: authors.map((a) => a.name).filter(Boolean).join(", ") || "—",
          kategori: rak.label,
          jenis_buku: "ebook" as const,
          file_url: `https://openlibrary.org${String(w.key ?? "")}`,
          foto_sampul: cover
            ? `https://covers.openlibrary.org/b/id/${cover}-M.jpg`
            : null,
          sumber: "Open Library",
        };
      });
    }),
  );
  const semua: EbookOtomatis[] = [];
  const terlihat = new Set<string>();
  for (const r of hasil) {
    if (r.status !== "fulfilled") continue;
    for (const b of r.value) {
      if (terlihat.has(b.id)) continue;
      terlihat.add(b.id);
      semua.push(b);
    }
  }
  return semua;
}

function dekodeXml(s: string): string {
  return s
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
}

export async function ambilVideoOtomatis(): Promise<VideoOtomatis[]> {
  const hasil = await Promise.allSettled(
    KANAL.map(async (kanal) => {
      const res = await fetch(
        `https://www.youtube.com/feeds/videos.xml?channel_id=${kanal.id}`,
        { next: { revalidate: 21600 } },
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const xml = await res.text();
      const entri = xml.split("<entry>").slice(1, 11);
      return entri.map((e) => {
        const videoId = e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? "";
        const judul = dekodeXml(e.match(/<title>([^<]+)<\/title>/)?.[1] ?? "");
        return {
          id: `yt-${videoId}`,
          judul,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          kategori: kanal.nama,
          sumber: kanal.nama,
        };
      }).filter((v) => v.judul && v.url.endsWith("=") === false);
    }),
  );
  const semua: VideoOtomatis[] = [];
  for (const r of hasil) if (r.status === "fulfilled") semua.push(...r.value);
  return semua;
}
