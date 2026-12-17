// Layout admin: verifikasi sesi + peran di server sebelum render apa pun.
// Tanpa sesi valid -> /admin/login?next=<halaman semula>. Halaman di luar
// portal operator tidak dirender (dan API-nya juga ditolak server).
// Login/atur-password tanpa menu.
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminSessionFromCookies, safeAdminNext } from "@/lib/admin-auth";
import { bolehHalamanAdmin, LABEL_PERAN } from "@/lib/admin-portal";
import AdminNav from "./AdminNav";
import { AdminRoleProvider } from "./AdminRoleContext";
import { AdminBadgeProvider } from "./AdminBadge";
import { RegistrasiAdminPwa } from "./AdminPwa";
import { metadataHalaman } from "@/lib/seo";
import "./admin-shared.css";

export const dynamic = "force-dynamic";
export const metadata = {
  ...metadataHalaman({
    path: "/admin",
    title: "Admin Ciburial",
    description: "Panel pengelola Ciburial Eco Digital Garut.",
    index: false,
  }),
  manifest: "/admin/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "default" as const, title: "Admin Ciburial" },
};
export const viewport = { themeColor: "#123524", colorScheme: "light" as const };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const pathname = h.get("x-pathname") ?? "";
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/admin/atur-password"))
    return (<><RegistrasiAdminPwa />{children}</>);
  const sesi = await adminSessionFromCookies();
  if (!sesi) {
    const semula = safeAdminNext(pathname + (h.get("x-search") ?? ""));
    redirect(`/admin/login?next=${encodeURIComponent(semula)}`);
  }
  const boleh = bolehHalamanAdmin(sesi.peran, pathname, h.get("x-search") ?? "");
  return (
    <div className="admin-shell">
      <RegistrasiAdminPwa />
      <AdminRoleProvider email={sesi.email} peran={sesi.peran}>
       <AdminBadgeProvider>
        <AdminNav email={sesi.email} peran={sesi.peran} />
        {boleh ? children : (
          <main className="admin-page" style={{ maxWidth: 640, margin: "0 auto", padding: "clamp(28px,6vw,56px) 18px 96px" }}>
            <div className="admin-kartu">
              <h1 style={{ margin: "0 0 10px", fontSize: 26, color: "var(--warna-utama)" }}>
                Halaman ini bukan tugas Anda
              </h1>
              <p style={{ margin: 0, lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
                Akun ini bertugas sebagai {sesi.peran.map((p) => LABEL_PERAN[p]).join(" dan ")}.
                Menu yang tersedia hanya tugas portal tersebut. Bila memang perlu akses
                halaman ini, minta Admin Utama menambahkannya.
              </p>
              <a href="/admin" style={{
                display: "inline-flex", alignItems: "center", minHeight: 44, marginTop: 18,
                padding: "0 18px", borderRadius: 999, background: "var(--warna-utama-pekat)",
                color: "#FAF7F1", fontWeight: 800, textDecoration: "none",
              }}>
                Kembali ke Hari Ini
              </a>
            </div>
          </main>
        )}
       </AdminBadgeProvider>
      </AdminRoleProvider>
    </div>
  );
}
