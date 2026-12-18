import { MetadataRoute } from "next";

import { SITUS } from "@/lib/domain";

const BASE = SITUS;
const TERAKHIR = new Date("2026-12-18T00:00:00+07:00");

function entri(path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"]): MetadataRoute.Sitemap[number] {
  const url = `${BASE}${path}`;
  // Next menulis href alternates apa adanya ke XML, jadi pemisah query
  // kedua harus sudah ter-escape agar sitemap tetap XML yang valid.
  const en = `${url}${path.includes("?") ? "&amp;" : "?"}lang=en`;
  return {
    url,
    lastModified: TERAKHIR,
    changeFrequency,
    priority,
    alternates: { languages: { "id-ID": url, en, "x-default": url } },
  };
}

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    entri("/", 1, "daily"),
    entri("/?tab=transparansi", 0.95, "daily"),
    entri("/?tab=marketplace", 0.9, "daily"),
    entri("/?tab=kegiatan", 0.9, "weekly"),
    entri("/?tab=proposal", 0.85, "weekly"),
    entri("/tentang", 0.9, "weekly"),
    entri("/layanan", 0.9, "weekly"),
    entri("/bank-sampah", 0.8, "weekly"),
    entri("/learning-hub", 0.8, "weekly"),
    entri("/posyandu", 0.75, "weekly"),
    entri("/ronda", 0.75, "weekly"),
    entri("/zakat", 0.75, "monthly"),
    entri("/voting", 0.7, "weekly"),
    entri("/kalender", 0.7, "weekly"),
    entri("/info-harian", 0.65, "daily"),
    entri("/pengaduan", 0.6, "monthly"),
    entri("/ai", 0.6, "weekly"),
  ];
}
