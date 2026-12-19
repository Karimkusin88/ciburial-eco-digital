import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/riwayat-pembelian",
  title: "Riwayat Pembelian Marketplace Ciburial",
  description: "Halaman pribadi warga dan pembeli Karang Taruna Ciburial Garut.",
  index: false,
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
