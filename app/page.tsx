import type { Metadata } from "next";
import { Suspense } from "react";
import HomeClient from "@/components/home/HomeClient";
import { DESKRIPSI_UTAMA, JUDUL_UTAMA, metadataHalaman } from "@/lib/seo";

const TAB: Record<string, { title: string; description: string; titleEn: string; descriptionEn: string }> = {
  kegiatan: {
    title: "Galeri Ciburial Garut",
    description: "Arsip foto kegiatan Kampung Ciburial, Desa Hanjuang, Bungbulang, Garut: peresmian Masjid Al Husain, pemasangan PJU, dan kegiatan warga dari tahun ke tahun.",
    titleEn: "Ciburial Garut Gallery",
    descriptionEn: "Photo archive of Kampung Ciburial, Hanjuang, Bungbulang, Garut: Al Husain Mosque, street lighting installation, and community activities over the years.",
  },
  proposal: {
    title: "Proposal Program Ciburial Garut",
    description: "Proposal program Kampung Ciburial RW 08, Garut: PJU, drainase, dan pengolahan sampah dengan rencana anggaran terbuka untuk pendukung dan sponsor.",
    titleEn: "Ciburial Garut Program Proposal",
    descriptionEn: "Program proposal for Kampung Ciburial RW 08, Garut: street lighting, drainage, and waste processing with an open budget for supporters and sponsors.",
  },
  transparansi: {
    title: "Transparansi Dana Ciburial Garut",
    description: "Buku kas terbuka Ciburial Eco Digital Garut: saldo, dana masuk, dana keluar, sumber dana, dan riwayat transaksi yang bisa dilihat siapa saja.",
    titleEn: "Ciburial Garut Fund Transparency",
    descriptionEn: "Open ledger of Ciburial Eco Digital, Garut: balance, funds in, funds out, funding sources, and transaction history anyone can inspect.",
  },
  marketplace: {
    title: "Marketplace Ciburial Garut — Produk Warga",
    description: "Marketplace produk warga Kampung Ciburial, Garut. Belanja hasil bumi dan produk lokal, komisi 5% masuk kas kampung dan tercatat di Transparansi.",
    titleEn: "Ciburial Garut Marketplace — Local Products",
    descriptionEn: "Marketplace for products from Kampung Ciburial, Garut. Shop local produce and goods; a 5% commission enters the community fund and is recorded openly.",
  },
};

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  const tab = typeof sp.tab === "string" ? sp.tab : "";
  const bahasa = sp.lang === "en" ? "en" : "id";
  const isi = TAB[tab];
  if (!isi) {
    return metadataHalaman({
      path: "/",
      title: JUDUL_UTAMA,
      description: DESKRIPSI_UTAMA,
      titleEn: "Ciburial Eco Digital Garut — Transparent. Measurable. Impactful.",
      descriptionEn: "Ciburial Eco Digital is the website of Kampung Ciburial RW 08, Hanjuang, Bungbulang, Garut, Indonesia: community work, resident services, a local marketplace, and support funds recorded openly.",
      bahasa,
    });
  }
  return metadataHalaman({ path: `/?tab=${tab}`, ...isi, bahasa });
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeClient />
    </Suspense>
  );
}
