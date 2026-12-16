"use client";
// Menu bersama panel admin. Semua modul satu ketuk, di HP jadi bar bawah
// yang bisa digeser. Sesi tetap diverifikasi layout server + API.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Users, Baby, Recycle, Shield, Landmark, Vote, CalendarDays, Megaphone, Package, ShoppingCart, BookOpen, Leaf } from "@/components/ui/IkonTangan";

const MODUL: { href: string; label: string; icon: React.ReactNode }[] = [
  { href: "/admin", label: "Utama", icon: <Home size={18} /> },
  { href: "/admin/warga", label: "Warga", icon: <Users size={18} /> },
  { href: "/admin/posyandu", label: "Posyandu", icon: <Baby size={18} /> },
  { href: "/admin/bank-sampah", label: "Bank Sampah", icon: <Recycle size={18} /> },
  { href: "/admin/ronda", label: "Ronda", icon: <Shield size={18} /> },
  { href: "/admin/zakat", label: "Zakat", icon: <Landmark size={18} /> },
  { href: "/admin/voting", label: "Pemungutan Suara", icon: <Vote size={18} /> },
  { href: "/admin/kalender", label: "Kalender", icon: <CalendarDays size={18} /> },
  { href: "/admin/pengaduan", label: "Pengaduan", icon: <Megaphone size={18} /> },
  { href: "/admin/darurat", label: "Darurat", icon: <Megaphone size={18} /> },
  { href: "/admin/orders", label: "Pesanan", icon: <Package size={18} /> },
  { href: "/admin/toko", label: "Toko", icon: <ShoppingCart size={18} /> },
  { href: "/admin/learning-hub", label: "Ruang Belajar", icon: <BookOpen size={18} /> },
];

export default function AdminNav({ email }: { email: string }) {
  const pathname = usePathname() ?? "/admin";
  const aktif = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  async function keluar() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    window.location.href = "/admin/login";
  }

  return (
    <>
      <div className="admin-nav-top">
        <div className="admin-nav-brand">
          <span className="admin-nav-logo" aria-hidden><Leaf size={22} /></span>
          <span>
            <strong>Admin Ciburial</strong>
            <small>{email}</small>
          </span>
        </div>
        <div className="admin-nav-actions">
          <a className="admin-nav-btn" href="/" target="_blank" rel="noreferrer">Lihat Situs</a>
          <button type="button" className="admin-nav-btn admin-nav-btn-keluar" onClick={keluar}>
            Keluar
          </button>
        </div>
      </div>
      <nav className="admin-nav-menu" aria-label="Menu admin">
        {MODUL.map((m) => (
          <Link
            key={m.href}
            href={m.href}
            className={`admin-nav-item${aktif(m.href) ? " aktif" : ""}`}
            aria-current={aktif(m.href) ? "page" : undefined}
          >
            <span aria-hidden style={{ display: "inline-flex" }}>{m.icon}</span> {m.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
