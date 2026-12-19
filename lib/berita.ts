// Berita — mengambil RSS publik media Indonesia terpercaya dari sisi
// server. Yang ditampilkan hanya judul, ringkasan pendek, sumber, dan
// tautan ke berita aslinya; isi penuh tetap di situs sumbernya.
import { SITUS } from "./domain";
export interface Berita {
  judul: string;
  ringkasan: string;
  tautan: string;
  gambar: string | null;
  sumber: string;
  terbit: number; // epoch ms
}

const SUMBER: { nama: string; url: string }[] = [
  { nama: "ANTARA", url: "https://www.antaranews.com/rss/terkini.xml" },
  { nama: "Republika", url: "https://www.republika.co.id/rss" },
  { nama: "Detik", url: "https://news.detik.com/berita/rss" },
];

const ENTITAS: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
};

function uraikan(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/g, (m, n) => ENTITAS[n] ?? m);
}

function teksBersih(s: string): string {
  return uraikan(s)
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ambil(item: string, tag: string): string {
  const m = item.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`));
  return m ? m[1] : "";
}

function potong(s: string, maks: number): string {
  if (s.length <= maks) return s;
  const p = s.slice(0, maks);
  return p.slice(0, p.lastIndexOf(" ")).trimEnd() + "…";
}

function parseRss(xml: string, sumber: string): Berita[] {
  const items = xml.match(/<item>[\s\S]*?<\/item>/g) ?? [];
  const hasil: Berita[] = [];
  for (const item of items.slice(0, 40)) {
    const judul = teksBersih(ambil(item, "title"));
    const tautan = teksBersih(ambil(item, "link"));
    if (!judul || !/^https:\/\//.test(tautan)) continue;
    const deskripsiMentah = ambil(item, "description");
    const gambar =
      item.match(/<media:content[^>]+url="([^"]+)"/)?.[1] ??
      item.match(/<enclosure[^>]+url="([^"]+)"/)?.[1] ??
      uraikan(deskripsiMentah).match(/<img[^>]+src="([^"]+)"/)?.[1] ??
      null;
    const terbit = Date.parse(teksBersih(ambil(item, "pubDate")));
    hasil.push({
      judul,
      ringkasan: potong(teksBersih(deskripsiMentah), 180),
      tautan,
      gambar: gambar && /^https:\/\//.test(uraikan(gambar)) ? uraikan(gambar) : null,
      sumber,
      terbit: Number.isFinite(terbit) ? terbit : 0,
    });
  }
  return hasil;
}

// Ambil satu feed RSS (dipakai juga selipan info layanan).
export async function ambilRss(url: string, sumber: string): Promise<Berita[]> {
  const r = await fetch(url, {
    headers: { "user-agent": `KarangTarunaCiburial/1.0 (+${SITUS})` },
    signal: AbortSignal.timeout(8000),
    next: { revalidate: 1800 },
  });
  if (!r.ok) throw new Error(`${sumber} ${r.status}`);
  return parseRss(await r.text(), sumber);
}

export async function ambilBerita(): Promise<Berita[]> {
  const hasil = await Promise.allSettled(
    SUMBER.map(async (s) => {
      const r = await fetch(s.url, {
        headers: { "user-agent": `KarangTarunaCiburial/1.0 (+${SITUS})` },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 1800 },
      });
      if (!r.ok) throw new Error(`${s.nama} ${r.status}`);
      return parseRss(await r.text(), s.nama);
    }),
  );
  const semua = hasil.flatMap((h) => (h.status === "fulfilled" ? h.value : []));
  const terlihat = new Set<string>();
  return semua
    .sort((a, b) => b.terbit - a.terbit)
    .filter((b) => {
      const kunci = b.judul.toLowerCase();
      if (terlihat.has(kunci)) return false;
      terlihat.add(kunci);
      return true;
    })
    .slice(0, 24);
}
