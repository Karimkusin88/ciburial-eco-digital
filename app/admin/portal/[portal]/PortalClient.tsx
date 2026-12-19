"use client";
import type { AdminRole, TugasAdmin } from "@/lib/admin-portal";
import { BadgeMerah, useAdminBadge } from "../../AdminBadge";
import { TombolPasangAdmin } from "../../AdminPwa";
import { hrefDalamPortal } from "@/lib/admin-pwa";

export default function PortalClient({
  portal,
  namaPwa,
  label,
  tugas,
}: {
  portal: AdminRole;
  namaPwa: string;
  label: string;
  tugas: TugasAdmin[];
}) {
  const badge = useAdminBadge();
  return (
    <main
      className="admin-page"
      style={{ maxWidth: 860, margin: "0 auto", padding: "clamp(24px,5vw,44px) 18px 96px" }}
    >
      <p style={{ margin: 0, fontSize: 12.5, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
        {label}
      </p>
      <h1 className="fnt" style={{ margin: "6px 0 8px", fontSize: "calc(clamp(28px,5vw,42px) + 1.5px)", lineHeight: 1.1, color: "var(--warna-utama)" }}>
        {namaPwa}
      </h1>
      <p style={{ margin: "0 0 18px", lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
        Satu login, satu sistem. Pasang portal ini di HP sebagai aplikasi
        tersendiri agar langsung membuka tugas {label} tanpa melewati menu lain.
        Kelima portal bisa dipasang terpisah, masing-masing ikonnya sendiri.
      </p>
      <div style={{ marginBottom: 24 }}>
        <TombolPasangAdmin nama={namaPwa} />
        <p style={{ margin: "12px 0 0", maxWidth: 560, fontSize: 14.5, lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
          Pernah memasang aplikasi admin lama? Hapus dulu ikon lama itu dari
          layar utama, lalu pasang portal ini dari halaman ini. Tanpa itu
          Chrome bisa mengira aplikasi ini sudah terpasang.
        </p>
      </div>
      <nav aria-label={`Tugas ${label}`} className="pintu-modul">
        {tugas.map((t) => (
          <a
            key={t.href}
            href={hrefDalamPortal(t.href, portal)}
            style={{
              display: "flex", flexDirection: "column", gap: 2, padding: "14px 16px",
              minHeight: 64, borderRadius: 14, background: "var(--warna-permukaan)",
              border: "1px solid var(--warna-garis)", textDecoration: "none",
            }}
          >
            <span style={{ fontSize: 16.5, fontWeight: 800, color: "var(--warna-utama)" }}>
              {t.label}<BadgeMerah jumlah={badge[t.href] ?? 0} />
            </span>
            <span style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>{t.desc}</span>
          </a>
        ))}
      </nav>
      <a href={hrefDalamPortal("/admin", portal)} style={{ color: "var(--warna-aksi)", fontWeight: 800 }}>
        Kembali ke Hari Ini
      </a>
    </main>
  );
}
