import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/voting",
  title: "E-Voting Kampung Ciburial Garut",
  description: "E-Voting Kampung Ciburial, Garut: satu kartu e-KTP satu suara, pilihan rahasia, hasil hanya dibuka setelah agenda ditutup.",
  titleEn: "Ciburial Garut E-Voting",
  descriptionEn: "Kampung Ciburial e-voting in Garut: one e-KTP card, one vote, secret choices, results opened only after the agenda closes.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
