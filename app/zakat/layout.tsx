import type { ReactNode } from "react";
import { metadataHalaman } from "@/lib/seo";

export const metadata = metadataHalaman({
  path: "/zakat",
  title: "Zakat dan Infaq Kampung Ciburial Garut",
  description: "Zakat dan infaq Kampung Ciburial, Garut: kewajiban per jiwa, kalkulator zakat mal, pembagian asnaf, dan ringkasan infaq terbuka.",
  titleEn: "Ciburial Garut Zakat and Infaq",
  descriptionEn: "Zakat and infaq in Kampung Ciburial, Garut: per-person obligations, zakat mal calculator, asnaf distribution, and open infaq summary.",
});

export default function Layout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
