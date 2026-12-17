import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/voting/live",
  title: "Hasil E-Voting Kampung Ciburial Garut",
  description: "Papan hasil E-Voting Kampung Ciburial, Garut: partisipasi warga dan hasil resmi setelah pemungutan suara ditutup.",
  titleEn: "Ciburial Garut E-Voting Results",
  descriptionEn: "Kampung Ciburial e-voting board in Garut: resident participation and official results after voting closes.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
