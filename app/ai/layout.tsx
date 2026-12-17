import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/ai",
  title: "Ciburial AI — Tanya soal Kampung Ciburial Garut",
  description: "Tanya Ciburial AI soal Kampung Ciburial, Garut, layanan warga, Dukung Ciburial, bank sampah, dan Ruang Belajar.",
  titleEn: "Ciburial AI — Ask about Ciburial Garut",
  descriptionEn: "Ask Ciburial AI about Kampung Ciburial, Garut, resident services, supporting Ciburial, the waste bank, and the learning space.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
