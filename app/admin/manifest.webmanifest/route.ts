// Manifest PWA Admin Ciburial — lima identitas portal, satu sistem.
//   /admin/manifest.webmanifest                 -> Admin Ciburial (umum)
//   /admin/manifest.webmanifest?portal=bendahara -> Bendahara Ciburial
// Tiap portal punya id + start_url sendiri (/admin/portal/<portal>)
// agar browser bisa memasangnya terpisah; scope tetap /admin dan
// service worker tetap satu (/admin-sw.js). Login/hak peran sama.
import { NextRequest, NextResponse } from "next/server";
import {
  NAMA_PWA_PORTAL, peranSah, tugasUntukPeran, type AdminRole,
} from "@/lib/admin-portal";

const IKON = [
  { src: "/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "any" },
  { src: "/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "any" },
  { src: "/icon-192x192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
  { src: "/icon-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
];

export function GET(req: NextRequest) {
  const portalRaw = req.nextUrl.searchParams.get("portal");
  const portal: AdminRole | null = peranSah(portalRaw) ? portalRaw : null;
  const nama = portal ? NAMA_PWA_PORTAL[portal] : "Admin Ciburial";
  const start = portal ? `/admin/portal/${portal}` : "/admin";
  const shortcuts = (portal ? tugasUntukPeran([portal]) : tugasUntukPeran(["utama"]))
    .slice(0, 4)
    .map((t) => ({ name: t.label, short_name: t.label, url: t.href, icons: IKON.slice(0, 1) }));

  return NextResponse.json(
    {
      name: nama,
      short_name: nama,
      description: `Panel ${nama} — pengelola Ciburial Eco Digital untuk operator kampung.`,
      id: start,
      start_url: start,
      scope: "/admin",
      display: "standalone",
      orientation: "portrait",
      lang: "id",
      background_color: "#FAF6EC",
      theme_color: "#123524",
      icons: IKON,
      shortcuts,
    },
    {
      headers: {
        "Content-Type": "application/manifest+json; charset=utf-8",
        "Cache-Control": "public, max-age=3600",
      },
    }
  );
}
