import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/learning-hub",
  title: "Ruang Belajar Kampung Ciburial Garut",
  description: "Ruang Belajar Ciburial Eco Digital: 300 ebook SIBI, video pembelajaran, dan contoh surat warga, terbuka untuk umum tanpa login.",
  titleEn: "Ciburial Garut Learning Space",
  descriptionEn: "Ciburial Eco Digital learning space: 300 SIBI ebooks, learning videos, and sample resident letters, open to everyone without login.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
