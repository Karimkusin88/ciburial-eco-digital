import type { Metadata } from "next";
import { SITUS } from "./domain";

export { SITUS };
export const GAMBAR_OG = "/og-ciburial-logo.jpg";
export const JUDUL_UTAMA = "Kampung Ciburial Garut — Karang Taruna Ciburial, Transparan. Terukur. Berdampak.";
export const DESKRIPSI_UTAMA =
  "Website Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut: layanan warga, Marketplace hasil warga, dan buku kas Transparansi yang bisa dibuka siapa saja.";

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
      title: `${title} | Karang Taruna Ciburial`,
      description,
      url: canonical,
      siteName: "Karang Taruna Ciburial",
      locale: en ? "en_US" : "id_ID",
      alternateLocale: en ? ["id_ID"] : ["en_US"],
      type: "website",
      images: [{ url: GAMBAR_OG, width: 1200, height: 630, alt: "Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut — Karang Taruna Ciburial" }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | Karang Taruna Ciburial`,
      description,
      images: [GAMBAR_OG],
    },
  };
}

export const METADATA_HALAMAN_UTAMA = {
  galeri: {
    path: "/galeri",
    title: "Galeri Kampung Ciburial Garut",
    description: "Arsip foto kegiatan Kampung Ciburial, Desa Hanjuang, Bungbulang, Garut: peresmian Masjid Al Husain, pemasangan PJU, dan kegiatan warga dari tahun ke tahun.",
    titleEn: "Kampung Ciburial Garut Gallery",
    descriptionEn: "Photo archive of Kampung Ciburial, Hanjuang, Bungbulang, Garut: Al Husain Mosque, street lighting installation, and community activities over the years.",
  },
  proposal: {
    path: "/proposal",
    title: "Proposal Program Kampung Ciburial Garut",
    description: "Proposal program Kampung Ciburial RW 08, Garut: PJU, drainase, dan pengolahan sampah dengan rencana anggaran terbuka untuk pendukung dan sponsor.",
    titleEn: "Kampung Ciburial Garut Program Proposal",
    descriptionEn: "Program proposal for Kampung Ciburial RW 08, Garut: street lighting, drainage, and waste processing with an open budget for supporters and sponsors.",
  },
  transparansi: {
    path: "/transparansi",
    title: "Transparansi Dana Kampung Ciburial Garut",
    description: "Buku kas terbuka Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut: saldo, dana masuk, dana keluar, sumber dana, dan riwayat transaksi yang bisa dilihat siapa saja.",
    titleEn: "Kampung Ciburial Garut Fund Transparency",
    descriptionEn: "Open ledger of Kampung Ciburial RW 08, Hanjuang, Bungbulang, Garut: balance, funds in, funds out, funding sources, and transaction history anyone can inspect.",
  },
  marketplace: {
    path: "/marketplace",
    title: "Marketplace Kampung Ciburial Garut — Produk Warga",
    description: "Marketplace produk warga Kampung Ciburial, Garut. Belanja hasil warga dan produk lokal, komisi 5% masuk kas kampung dan tercatat di Transparansi.",
    titleEn: "Kampung Ciburial Garut Marketplace — Local Products",
    descriptionEn: "Marketplace for products from Kampung Ciburial, Garut. Shop local goods; a 5% commission enters the community fund and is recorded openly.",
  },
} as const;
