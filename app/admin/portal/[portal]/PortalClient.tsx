"use client";
import type { AdminRole, TugasAdmin } from "@/lib/admin-portal";
import { BadgeMerah, useAdminBadge } from "../../AdminBadge";
import { TombolPasangAdmin } from "../../AdminPwa";

export default function PortalClient({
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
      <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
        {label}
      </p>
      <h1 className="fnt" style={{ margin: "6px 0 8px", fontSize: "clamp(28px,5vw,42px)", lineHeight: 1.1, color: "var(--warna-utama)" }}>
        {namaPwa}
      </h1>
      <p style={{ margin: "0 0 18px", lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
        Satu login, satu sistem. Pasang portal ini di HP agar langsung membuka
        tugas {label} tanpa melewati menu lain.
      </p>
      <div style={{ marginBottom: 24 }}>
        <TombolPasangAdmin nama={namaPwa} />
      </div>
      <nav aria-label={`Tugas ${label}`} className="pintu-modul">
        {tugas.map((t) => (
          <a
            key={t.href}
            href={t.href}
            style={{
              display: "flex", flexDirection: "column", gap: 2, padding: "14px 16px",
              minHeight: 64, borderRadius: 14, background: "var(--warna-permukaan)",
              border: "1px solid var(--warna-garis)", textDecoration: "none",
            }}
          >
            <span style={{ fontSize: 15, fontWeight: 800, color: "var(--warna-utama)" }}>
              {t.label}<BadgeMerah jumlah={badge[t.href] ?? 0} />
            </span>
            <span style={{ fontSize: 12, color: "var(--warna-teks-lembut)" }}>{t.desc}</span>
          </a>
        ))}
      </nav>
      <a href="/admin" style={{ color: "var(--warna-aksi)", fontWeight: 800 }}>
        Kembali ke Hari Ini
      </a>
    </main>
  );
}
