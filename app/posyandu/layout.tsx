import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/posyandu",
  title: "Posyandu Kampung Ciburial Garut",
  description: "Posyandu Kampung Ciburial, Garut: jadwal, timbang dan imunisasi anak, status gizi WHO, dan laporan pribadi untuk ibu.",
  titleEn: "Ciburial Garut Posyandu",
  descriptionEn: "Kampung Ciburial Posyandu in Garut: schedules, child weighing and immunization, WHO nutrition status, and private reports for mothers.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
