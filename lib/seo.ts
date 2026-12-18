import type { Metadata } from "next";
import { SITUS } from "./domain";

export { SITUS };
export const GAMBAR_OG = "/og-ciburial.jpg";
export const JUDUL_UTAMA = "Kampung Ciburial Garut — Ciburial Eco Digital, Transparan. Terukur. Berdampak.";
export const DESKRIPSI_UTAMA =
  "Ciburial Eco Digital adalah situs Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut: gotong royong, layanan warga, marketplace, dan dana dukungan yang tercatat terbuka di Transparansi.";

function tautanBahasa(path: string, lang?: "en") {
  if (!lang) return path;
  return `${path}${path.includes("?") ? "&" : "?"}lang=en`;
}

export function metadataHalaman(opts: {
  path: string;
  title: string;
  description: string;
  titleEn?: string;
  descriptionEn?: string;
  bahasa?: "id" | "en";
  index?: boolean;
}): Metadata {
  const en = opts.bahasa === "en";
  const title = en && opts.titleEn ? opts.titleEn : opts.title;
  const description = en && opts.descriptionEn ? opts.descriptionEn : opts.description;
  const canonical = tautanBahasa(opts.path, en ? "en" : undefined);
  return {
    title,
    description,
    alternates: {
      canonical,
      languages: {
        "id-ID": tautanBahasa(opts.path),
        en: tautanBahasa(opts.path, "en"),
        "x-default": tautanBahasa(opts.path),
      },
    },
    robots: opts.index === false
      ? { index: false, follow: false, googleBot: { index: false, follow: false } }
      : { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
    openGraph: {
      title: `${title} | Ciburial Eco Digital`,
      description,
      url: canonical,
      siteName: "Ciburial Eco Digital",
      locale: en ? "en_US" : "id_ID",
      alternateLocale: en ? ["id_ID"] : ["en_US"],
      type: "website",
      images: [{ url: GAMBAR_OG, width: 1200, height: 630, alt: "Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut — Ciburial Eco Digital" }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Ciburial Eco Digital`,
      description,
      images: [GAMBAR_OG],
    },
  };
}
