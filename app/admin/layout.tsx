// Layout admin: verifikasi sesi di server sebelum render apa pun.
// Tanpa sesi valid -> /admin/login (middleware juga mengarahkan lebih awal
// bila cookie tidak ada; verifikasi token penuh terjadi di sini dan di API).
// Menu bersama dirender di sini agar semua modul satu ketuk dari mana pun;
// login/atur-password tanpa menu.
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { adminFromCookies } from "@/lib/admin-auth";
import AdminNav from "./AdminNav";
import "./admin-shared.css";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = (await headers()).get("x-pathname") ?? "";
  if (pathname.startsWith("/admin/login") || pathname.startsWith("/admin/atur-password"))
    return <>{children}</>;
  const email = await adminFromCookies();
  if (!email) redirect("/admin/login");
  return (
    <div className="admin-shell">
      <AdminNav email={email} />
      {children}
    </div>
  );
}
