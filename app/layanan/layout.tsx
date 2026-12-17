import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/layanan",
  title: "Layanan Warga Kampung Ciburial Garut",
  description: "Layanan Warga Kampung Ciburial, Garut: Posyandu, Ruang Belajar, Ronda, E-Voting, Pengaduan, Zakat, Bank Sampah, Tukar Poin, dan Kalender.",
  titleEn: "Kampung Ciburial Resident Services",
  descriptionEn: "Kampung Ciburial resident services: Posyandu, Learning Space, Night Patrol, E-Voting, Resident Reports, Zakat, Waste Bank, Point Exchange, and Calendar.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
