import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/cek-pesanan",
  title: "Cek Pesanan Marketplace Ciburial",
  description: "Halaman pribadi warga dan pembeli Ciburial Eco Digital Garut.",
  index: false,
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
