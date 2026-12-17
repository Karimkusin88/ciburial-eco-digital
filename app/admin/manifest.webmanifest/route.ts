// Manifest lama /admin/manifest.webmanifest?portal=<portal>.
// Dulu scope-nya "/admin" untuk semua portal dan terbukti di HP hanya
// menghasilkan satu aplikasi. Sekarang manifest ini mengembalikan
// manifest portal dengan scope sibling /admin/apps/<portal>/ yang sama
// persis dengan manifest resmi di folder portal tersebut, jadi tidak
// ada lagi identitas scope /admin yang menelan portal lain.
import { NextRequest, NextResponse } from "next/server";
import { peranSah, type AdminRole } from "@/lib/admin-portal";
import { manifestPortal } from "@/lib/admin-pwa";

export function GET(req: NextRequest) {
  const portalRaw = req.nextUrl.searchParams.get("portal");
  const portal: AdminRole = peranSah(portalRaw) ? portalRaw : "utama";
  return NextResponse.json(manifestPortal(portal), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
