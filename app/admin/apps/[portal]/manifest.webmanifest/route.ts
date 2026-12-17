// Manifest PWA satu portal: /admin/apps/<portal>/manifest.webmanifest
// Scope/id/start_url semuanya /admin/apps/<portal>/ — sibling, tidak
// tumpang tindih dengan portal lain, jadi Chrome bisa memasang kelima
// portal sebagai aplikasi terpisah.
import { NextResponse } from "next/server";
import { peranSah, type AdminRole } from "@/lib/admin-portal";
import { manifestPortal } from "@/lib/admin-pwa";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ portal: string }> }
) {
  const { portal } = await params;
  if (!peranSah(portal)) return new NextResponse("Portal tidak dikenal", { status: 404 });
  return NextResponse.json(manifestPortal(portal as AdminRole), {
    headers: {
      "Content-Type": "application/manifest+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
