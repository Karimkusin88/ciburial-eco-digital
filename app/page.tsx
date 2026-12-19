import type { Metadata } from "next";
import { Suspense } from "react";
import HomeClient from "@/components/home/HomeClient";
import { DESKRIPSI_UTAMA, JUDUL_UTAMA, metadataHalaman } from "@/lib/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  return metadataHalaman({
    path: "/",
    title: JUDUL_UTAMA,
    description: DESKRIPSI_UTAMA,
    titleEn: "Kampung Ciburial Garut — Karang Taruna Ciburial, Transparent. Measurable. Impactful.",
    descriptionEn: "Karang Taruna Ciburial is the website of Kampung Ciburial RW 08, Hanjuang, Bungbulang, Garut, Indonesia: community work, resident services, a local marketplace, and support funds recorded openly.",
    bahasa: sp.lang === "en" ? "en" : "id",
  });
}

export default function HomePage() {
  return (
    <Suspense fallback={null}>
      <HomeClient initialTab="tentang" />
    </Suspense>
  );
}
