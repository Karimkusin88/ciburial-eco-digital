"use client";
// Menu bersama panel admin. Semua modul satu ketuk, di HP jadi bar bawah
// yang bisa digeser. Sesi tetap diverifikasi layout server + API.
import Link from "next/link";
import { usePathname } from "next/navigation";

const MODUL: { href: string; label: string; icon: string }[] = [
  { href: "/admin", label: "Utama", icon: "🏠" },
  { href: "/admin/warga", label: "Warga", icon: "👥" },
  { href: "/admin/posyandu", label: "Posyandu", icon: "👶" },
  { href: "/admin/bank-sampah", label: "Bank Sampah", icon: "♻️" },
  { href: "/admin/ronda", label: "Ronda", icon: "🔦" },
  { href: "/admin/zakat", label: "Zakat", icon: "🕌" },
  { href: "/admin/voting", label: "Pemungutan Suara", icon: "🗳️" },
  { href: "/admin/kalender", label: "Kalender", icon: "📅" },
  { href: "/admin/pengaduan", label: "Pengaduan", icon: "📢" },
  { href: "/admin/orders", label: "Pesanan", icon: "📦" },
  { href: "/admin/toko", label: "Toko", icon: "🛒" },
  { href: "/admin/learning-hub", label: "Ruang Belajar", icon: "📚" },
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
          <span className="admin-nav-logo" aria-hidden>🌿</span>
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
            <span aria-hidden>{m.icon}</span> {m.label}
          </Link>
        ))}
      </nav>
    </>
  );
}
