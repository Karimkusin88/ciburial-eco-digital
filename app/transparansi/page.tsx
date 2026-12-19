import type { Metadata } from "next";
import { Suspense } from "react";
import HomeClient from "@/components/home/HomeClient";
import { METADATA_HALAMAN_UTAMA, metadataHalaman } from "@/lib/seo";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }): Promise<Metadata> {
  const sp = await searchParams;
  return metadataHalaman({ ...METADATA_HALAMAN_UTAMA.transparansi, bahasa: sp.lang === "en" ? "en" : "id" });
}

export default function Page() {
  return (
    <Suspense fallback={null}>
      <HomeClient initialTab="transparansi" />
    </Suspense>
  );
}
