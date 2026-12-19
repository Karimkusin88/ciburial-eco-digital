import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/tukar-poin",
  title: "Tukar Poin Ciburial",
  description: "Halaman pribadi warga dan pembeli Karang Taruna Ciburial Garut.",
  index: false,
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
