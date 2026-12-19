// Service worker satu portal: /admin/apps/<portal>/sw.js
// Scope worker = /admin/apps/<portal> (Service-Worker-Allowed), terpisah
// dari portal lain. KEAMANAN: halaman admin, API, dan data warga/
// keuangan TIDAK PERNAH di-cache. Worker hanya memberi pesan offline
// untuk navigasi di scope-nya dan memenuhi syarat pemasangan PWA.
// Ikon publik portal ini boleh di-cache.
import { NextResponse } from "next/server";
import { NAMA_PWA_PORTAL, peranSah, type AdminRole } from "@/lib/admin-portal";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ portal: string }> }
) {
  const { portal } = await params;
  if (!peranSah(portal)) return new NextResponse("Portal tidak dikenal", { status: 404 });
  const p = portal as AdminRole;
  const nama = NAMA_PWA_PORTAL[p];
  const js = `// Service worker ${nama} — scope /admin/apps/${p}/ saja.
const CACHE = "admin-ciburial-${p}-ikon-v2";
const IKON = ["/icon-admin-${p}-192.png", "/icon-admin-${p}-512.png"];
const SCOPE = "/admin/apps/${p}";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(IKON)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k.startsWith("admin-ciburial-${p}-")).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function halamanOffline() {
  return new Response(
    \`<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${nama} — Perlu Internet</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#FAF6EC;color:#173D29;
display:grid;place-items:center;min-height:100dvh;padding:24px;box-sizing:border-box}
main{max-width:420px;text-align:center}h1{font-size:27.5px}p{line-height:1.65;color:#5C6B5F}
button{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#123524;
color:#FAF7F1;font-weight:800;font-size:16.5px;cursor:pointer}</style></head>
<body><main><h1>Perlu internet</h1>
<p>Data admin Ciburial tidak disimpan di HP demi keamanan warga dan keuangan.
Sambungkan internet, lalu coba lagi.</p>
<button onclick="location.reload()">Coba lagi</button></main></body></html>\`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode !== "navigate") return;
  if (url.origin !== self.location.origin) return;
  if (url.pathname !== SCOPE && !url.pathname.startsWith(SCOPE + "/")) return;
  event.respondWith(fetch(event.request).catch(() => halamanOffline()));
});
`;
  return new NextResponse(js, {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=0, must-revalidate",
      "Service-Worker-Allowed": `/admin/apps/${p}`,
    },
  });
}
