import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/tentang",
  title: "Tentang Kampung Ciburial Eco Digital Garut",
  description: "Profil Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut dan Ciburial Eco Digital: Masjid Al Husain, Balai Warga, program warga, dan pengurus.",
  titleEn: "About Ciburial Eco Digital Garut",
  descriptionEn: "Profile of Kampung Ciburial RW 08, Hanjuang, Bungbulang, Garut and Ciburial Eco Digital.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
