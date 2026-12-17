import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/kalender",
  title: "Kalender Kegiatan Kampung Ciburial Garut",
  description: "Agenda dan jadwal kegiatan Kampung Ciburial, Desa Hanjuang, Bungbulang, Garut.",
  titleEn: "Ciburial Garut Activity Calendar",
  descriptionEn: "Activity agenda and schedule for Kampung Ciburial, Hanjuang, Bungbulang, Garut.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
