import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/ronda",
  title: "Ronda Kampung Ciburial Garut",
  description: "Ronda Kampung Ciburial, Garut: jadwal regu Senin sampai Minggu, kehadiran petugas terjadwal, dan laporan patroli.",
  titleEn: "Ciburial Garut Night Patrol",
  descriptionEn: "Kampung Ciburial night patrol in Garut: Monday to Sunday squad schedules, scheduled officer attendance, and patrol reports.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
