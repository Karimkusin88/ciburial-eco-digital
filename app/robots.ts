import { MetadataRoute } from "next";
import { SITUS } from "@/lib/domain";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin/", "/api/"],
      },
    ],
    sitemap: `${SITUS}/sitemap.xml`,
    host: SITUS,
  };
}
