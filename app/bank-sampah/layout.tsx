import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/bank-sampah",
  title: "Bank Sampah Kampung Ciburial Garut",
  description: "Bank Sampah Kampung Ciburial, Garut: total setoran warga, jenis sampah, poin per kilogram, dan pengolahan sampah kampung.",
  titleEn: "Ciburial Garut Waste Bank",
  descriptionEn: "Kampung Ciburial waste bank in Garut: resident deposits, waste types, points per kilogram, and community waste processing.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
