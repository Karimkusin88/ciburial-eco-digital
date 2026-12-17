import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/pengaduan",
  title: "Pengaduan Warga Kampung Ciburial Garut",
  description: "Sampaikan pengaduan dan usulan untuk Kampung Ciburial, Garut. Laporan dibaca admin dulu sebelum tampil di daftar publik.",
  titleEn: "Ciburial Garut Resident Reports",
  descriptionEn: "Send reports and suggestions for Kampung Ciburial, Garut. Reports are read by the admin before appearing publicly.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
