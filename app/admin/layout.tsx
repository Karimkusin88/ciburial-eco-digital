// Layout admin: verifikasi sesi di server sebelum render apa pun.
// Tanpa sesi valid -> /admin/login?next=<halaman semula> (middleware
// memperbarui sesi diam-diam lebih awal bila refresh_token masih ada,
// dan mengembalikan admin ke halaman semula setelah login; verifikasi
// token penuh terjadi di sini dan di API).
// Menu bersama dirender di sini agar semua modul satu ketuk dari mana pun;
// login/atur-password tanpa menu.
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminFromCookies, safeAdminNext } from "@/lib/admin-auth";
import AdminNav from "./AdminNav";
import { metadataHalaman } from "@/lib/seo";
import "./admin-shared.css";

export const dynamic = "force-dynamic";
export const metadata = metadataHalaman({
  path: "/admin",
  title: "Admin Ciburial",
  description: "Panel pengelola Ciburial Eco Digital Garut.",
  index: false,
});

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const h = await headers();
  const pathname = h.get("x-pathname") ?? "";
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/admin/atur-password"))
    return <>{children}</>;
  const email = await adminFromCookies();
  if (!email) {
    const semula = safeAdminNext(pathname + (h.get("x-search") ?? ""));
    redirect(`/admin/login?next=${encodeURIComponent(semula)}`);
  }
  return (
    <div className="admin-shell">
      <AdminNav email={email} />
      {children}
    </div>
  );
}
