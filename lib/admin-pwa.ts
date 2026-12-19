// lib/admin-pwa.ts — identitas PWA lima portal admin.
//
// Pelajaran dari HP Ubay (18 Des 2026): lima manifest dengan scope sama
// "/admin" hanya menghasilkan SATU aplikasi terpasang. Chrome menganggap
// scope yang tumpang tindih sebagai aplikasi yang sama, seberapa pun id
// dan start_url dibedakan.
//
// Karena itu tiap portal kini punya scope sibling yang TIDAK tumpang
// tindih:
//   /admin/apps/utama         /admin/apps/bendahara
//   /admin/apps/layanan       /admin/apps/marketplace
//   /admin/apps/konten
// (Tanpa garis miring akhir: Next mengalihkan URL bergaris miring akhir
// ke tanpa garis miring, jadi scope harus bentuk tanpa garis miring
// agar start_url tidak berputar redirect.)
// Middleware me-rewrite URL di dalam scope itu ke halaman admin existing
// (mis. /admin/apps/bendahara/zakat -> /admin/zakat), dan semua tautan
// internal ditulis ulang agar navigasi tidak keluar scope. Backend,
// login, hak peran, dan badge tetap satu sistem yang sama.
import {
  NAMA_PWA_PORTAL, peranSah, tugasUntukPeran, type AdminRole,
} from "./admin-portal.ts";

export function scopePortal(portal: AdminRole): string {
  return `/admin/apps/${portal}`;
}

export function startPortal(portal: AdminRole): string {
  return scopePortal(portal);
}

export function manifestPortalUrl(portal: AdminRole): string {
  return `/admin/apps/${portal}/manifest.webmanifest`;
}

export function swPortalUrl(portal: AdminRole): string {
  return `/admin/apps/${portal}/sw.js`;
}

/** Portal aplikasi dari pathname browser, mis. /admin/apps/zakat -> null. */
export function portalDariPath(pathname: string): AdminRole | null {
  const m = /^\/admin\/apps\/(utama|bendahara|layanan|marketplace|konten)(?:\/|$)/.exec(pathname);
  return m ? (m[1] as AdminRole) : null;
}

/**
 * Tulis ulang href admin existing agar tetap di dalam scope aplikasi
 * portal ini. Href non-admin dan href yang sudah berbentuk aplikasi
 * dibiarkan. Tautan pasang portal LAIN sengaja diarahkan ke scope portal
 * itu (keluar aplikasi ini memang tujuannya: memasang aplikasi lain).
 */
export function hrefDalamPortal(href: string, portal: AdminRole): string {
  if (!href.startsWith("/admin")) return href;
  const scope = scopePortal(portal);
  if (href.startsWith("/admin/apps/")) return href;

  const portalLama = /^\/admin\/portal\/(utama|bendahara|layanan|marketplace|konten)\/?([?#].*)?$/.exec(href);
  if (portalLama) return `${scopePortal(portalLama[1] as AdminRole)}${portalLama[2] ?? ""}`;

  const [path, ...sisa] = href.split(/(?=[?#])/);
  const ekor = sisa.join("");
  if (path === "/admin" || path === "/admin/dashboard" || path === "/admin/learning-hub")
    return `${scope}/panel${ekor}`;
  if (path === "/admin/login") {
    // next= di dalam login juga harus tetap di scope aplikasi ini.
    const q = ekor.startsWith("?") ? new URLSearchParams(ekor.slice(1)) : new URLSearchParams();
    const next = q.get("next");
    if (next) q.set("next", hrefDalamPortal(next, portal));
    const qs = q.toString();
    return `${scope}/login${qs ? `?${qs}` : ""}`;
  }
  if (path.startsWith("/admin/")) return `${scope}/${path.slice("/admin/".length)}${ekor}`;
  return href;
}

const WARNA_PORTAL: Record<AdminRole, string> = {
  utama: "#123524",
  bendahara: "#7A4A12",
  layanan: "#14532D",
  marketplace: "#8A3B12",
  konten: "#4A2A6B",
};

export function ikonPortal(portal: AdminRole) {
  return [
    { src: `/icon-admin-${portal}-192.png`, sizes: "192x192", type: "image/png", purpose: "any" },
    { src: `/icon-admin-${portal}-512.png`, sizes: "512x512", type: "image/png", purpose: "any" },
    { src: `/icon-admin-${portal}-192.png`, sizes: "192x192", type: "image/png", purpose: "maskable" },
    { src: `/icon-admin-${portal}-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
  ];
}

/** Isi manifest satu portal: id = start_url = scope, semua di scope-nya. */
export function manifestPortal(portal: AdminRole) {
  const nama = NAMA_PWA_PORTAL[portal];
  const scope = scopePortal(portal);
  const tugas = portal === "utama"
    ? tugasUntukPeran(["utama"])
    : tugasUntukPeran([portal]).filter((t) => t.portal === portal);
  return {
    name: nama,
    short_name: nama.replace(" Ciburial", ""),
    description: `Panel ${nama} — pengelola Karang Taruna Ciburial untuk operator kampung.`,
    id: scope,
    start_url: scope,
    scope,
    display: "standalone",
    orientation: "portrait",
    lang: "id",
    background_color: "#FAF6EC",
    theme_color: WARNA_PORTAL[portal],
    icons: ikonPortal(portal),
    shortcuts: tugas.slice(0, 4).map((t) => ({
      name: t.label,
      short_name: t.label,
      url: hrefDalamPortal(t.href, portal),
      icons: ikonPortal(portal).slice(0, 1),
    })),
  };
}

export { peranSah };
