"use client";
// Menu admin lima portal. Desktop: tugas dikelompokkan per portal yang
// dimiliki operator. HP: bar bawah Hari Ini + tugas tersering + Menu
// (sisa tugas portal itu saja). Sesi/peran diverifikasi layout + API.
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  LABEL_PERAN,
  portalUntukPeran,
  tugasUntukPeran,
  type AdminRole,
} from "@/lib/admin-portal";
import { Home, LayoutGrid, X } from "@/components/ui/IkonTangan";
import { BadgeMerah, useAdminBadge } from "./AdminBadge";
import { totalBadge } from "@/lib/admin-badge";
import { TombolPasangAdmin } from "./AdminPwa";
import { hrefDalamPortal, portalDariPath } from "@/lib/admin-pwa";
import { NAMA_PWA_PORTAL } from "@/lib/admin-portal";

export default function AdminNav({ email, peran }: { email: string; peran: AdminRole[] }) {
  const pathname = usePathname() ?? "/admin";
  const search = useSearchParams();
  const tab = search.get("tab");
  const [menuBuka, setMenuBuka] = useState(false);
  const badge = useAdminBadge();

  const appPortal = portalDariPath(pathname);
  const dalam = (href: string) => (appPortal ? hrefDalamPortal(href, appPortal) : href);
  const tugas = tugasUntukPeran(peran);
  const portal = portalUntukPeran(peran);
  const labelPeran = peran.map((p) => LABEL_PERAN[p]).join(" · ");

  const aktif = (href: string) => {
    const tujuan = dalam(href);
    const [path, query] = tujuan.split("?");
    const panel = appPortal ? `/admin/apps/${appPortal}/panel` : "/admin";
    if (path === panel) {
      if (pathname !== panel) return false;
      const tabTujuan = new URLSearchParams(query ?? "").get("tab");
      return (tab ?? "dashboard") === (tabTujuan ?? "dashboard");
    }
    return pathname === path || pathname.startsWith(`${path}/`);
  };

  // Bar bawah HP: Hari Ini + maksimal 3 tugas tersering + Menu.
  const sering = tugas.filter((t) => t.sering).slice(0, 3);
  const sisa = tugas.filter((t) => !sering.includes(t));

  useEffect(() => setMenuBuka(false), [pathname, tab]);
  useEffect(() => {
    if (!menuBuka) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuBuka(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuBuka]);

  async function keluar() {
    await fetch("/api/admin/logout", { method: "POST" }).catch(() => null);
    window.location.href = appPortal ? `/admin/apps/${appPortal}/login` : "/admin/login";
  }

  return (
    <>
      <div className="admin-nav-top">
        <div className="admin-nav-brand">
          <span className="admin-nav-logo" aria-hidden>{/* eslint-disable-next-line @next/next/no-img-element */}<img src="/logo-ciburial-putih.svg" alt="" width={23} height={23} style={{ display: "block" }} /></span>
          <span>
            <strong>Admin Ciburial</strong>
            <small>{labelPeran} — {email}</small>
          </span>
        </div>
        <div className="admin-nav-actions">
          {appPortal ? (
            <TombolPasangAdmin nama={NAMA_PWA_PORTAL[appPortal]} />
          ) : (
            <a className="admin-nav-btn" href="/admin/apps">Pasang Admin</a>
          )}
          <a className="admin-nav-btn" href="/" target="_blank" rel="noreferrer">Lihat Situs</a>
          <button type="button" className="admin-nav-btn admin-nav-btn-keluar" onClick={keluar}>
            Keluar
          </button>
        </div>
      </div>

      {/* Desktop: kelompok per portal */}
      <nav className="admin-nav-menu" aria-label="Menu admin">
        <Link href={dalam("/admin")} className={`admin-nav-item${aktif("/admin") ? " aktif" : ""}`}
          aria-current={aktif("/admin") ? "page" : undefined}>
          <span aria-hidden style={{ display: "inline-flex" }}><Home size={17.5} /></span> Hari Ini
          <BadgeMerah jumlah={totalBadge(badge, tugas.map((t) => t.href))} label="Total perlu ditangani" />
        </Link>
        {portal.map((p) => {
          const isi = tugas.filter((t) => t.portal === p);
          if (!isi.length) return null;
          return (
            <span key={p} className="admin-nav-grup">
              <span className="admin-nav-grup-label">{LABEL_PERAN[p]}<BadgeMerah jumlah={totalBadge(badge, isi.map((t) => t.href))} /></span>
              {isi.map((t) => (
                <Link key={t.href} href={dalam(t.href)}
                  className={`admin-nav-item${aktif(t.href) ? " aktif" : ""}`}
                  aria-current={aktif(t.href) ? "page" : undefined}>
                  {t.label}<BadgeMerah jumlah={badge[t.href] ?? 0} />
                </Link>
              ))}
            </span>
          );
        })}
      </nav>

      {/* HP: bar bawah sederhana */}
      <nav className="admin-nav-bawah" aria-label="Menu admin HP">
        <Link href={dalam("/admin")} className={`admin-nav-bawah-item${aktif("/admin") ? " aktif" : ""}`}
          aria-current={aktif("/admin") ? "page" : undefined}>
          <Home size={19.5} aria-hidden /> Hari Ini
          <BadgeMerah jumlah={totalBadge(badge, tugas.map((t) => t.href))} label="Total perlu ditangani" />
        </Link>
        {sering.map((t) => (
          <Link key={t.href} href={dalam(t.href)}
            className={`admin-nav-bawah-item${aktif(t.href) ? " aktif" : ""}`}
            aria-current={aktif(t.href) ? "page" : undefined}>
            {t.label}<BadgeMerah jumlah={badge[t.href] ?? 0} />
          </Link>
        ))}
        <button type="button" className="admin-nav-bawah-item" aria-expanded={menuBuka}
          onClick={() => setMenuBuka((v) => !v)}>
          <LayoutGrid size={19.5} aria-hidden /> Menu
          <BadgeMerah jumlah={totalBadge(badge, sisa.map((t) => t.href))} />
        </button>
      </nav>

      {menuBuka && (
        <div className="admin-menu-latar" role="presentation" onClick={() => setMenuBuka(false)}>
          <div className="admin-menu-lembar" role="dialog" aria-modal="true" aria-label="Semua tugas saya"
            onClick={(e) => e.stopPropagation()}>
            <div className="admin-menu-kepala">
              <strong>Tugas saya</strong>
              <button type="button" className="admin-menu-tutup" aria-label="Tutup menu"
                onClick={() => setMenuBuka(false)}>
                <X size={20.5} aria-hidden />
              </button>
            </div>
            {portal.map((p) => {
              const isi = (sisa.length ? sisa : tugas).filter((t) => t.portal === p);
              if (!isi.length) return null;
              return (
                <div key={p} className="admin-menu-grup">
                  <span>{LABEL_PERAN[p]}</span>
                  {isi.map((t) => (
                    <Link key={t.href} href={dalam(t.href)} className="admin-menu-tautan">
                      <strong>{t.label}</strong>
                      <small>{t.desc}</small>
                      <BadgeMerah jumlah={badge[t.href] ?? 0} />
                    </Link>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
