import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/tentang",
  title: "Tentang Karang Taruna Ciburial Garut",
  description: "Profil Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut dan Karang Taruna Ciburial: Masjid Al Husain, Balai Warga, program warga, dan pengurus.",
  titleEn: "About Karang Taruna Ciburial Garut",
  descriptionEn: "Profile of Kampung Ciburial RW 08, Hanjuang, Bungbulang, Garut and Karang Taruna Ciburial.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
