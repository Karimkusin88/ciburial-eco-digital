// Service worker Admin Ciburial — scope /admin saja.
// KEAMANAN: halaman admin, API, dan data warga/keuangan TIDAK PERNAH
// di-cache. Semua permintaan jalan ke jaringan seperti biasa; worker
// ini hanya menyediakan pesan offline untuk navigasi admin dan
// memenuhi syarat pemasangan PWA. Ikon publik boleh di-cache.
const CACHE = "admin-ciburial-ikon-v1";
const IKON = ["/icon-192x192.png", "/icon-512x512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(IKON)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function halamanOffline() {
  return new Response(
    `<!doctype html><html lang="id"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Admin Ciburial — Perlu Internet</title>
<style>body{margin:0;font-family:system-ui,sans-serif;background:#FAF6EC;color:#173D29;
display:grid;place-items:center;min-height:100dvh;padding:24px;box-sizing:border-box}
main{max-width:420px;text-align:center}h1{font-size:26px}p{line-height:1.65;color:#5C6B5F}
button{min-height:48px;padding:0 22px;border:0;border-radius:999px;background:#123524;
color:#FAF7F1;font-weight:800;font-size:15px;cursor:pointer}</style></head>
<body><main><h1>Perlu internet</h1>
<p>Data admin Ciburial tidak disimpan di HP demi keamanan warga dan keuangan.
Sambungkan internet, lalu coba lagi.</p>
<button onclick="location.reload()">Coba lagi</button></main></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  // API dan semua non-navigasi: biarkan jaringan menangani langsung,
  // tanpa cache apa pun.
  if (event.request.mode !== "navigate") return;
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.startsWith("/admin")) return;
  event.respondWith(
    fetch(event.request).catch(() => halamanOffline())
  );
});
