"use client";
// Halaman Pasang Admin: lima portal sebagai lima aplikasi terpisah.
// Tiap tautan membuka scope aplikasi portalnya (/admin/apps/<portal>/)
// tempat tombol Pasang memasang ikon portal itu sendiri.
import { LABEL_PERAN, NAMA_PWA_PORTAL, portalUntukPeran } from "@/lib/admin-portal";
import { scopePortal } from "@/lib/admin-pwa";
import { BadgeMerah, useAdminBadge } from "../AdminBadge";
import { useAdminRole } from "../AdminRoleContext";
import { tugasUntukPeran } from "@/lib/admin-portal";
import { totalBadge } from "@/lib/admin-badge";

export default function PasangAdminPage() {
  const { peran } = useAdminRole();
  const badge = useAdminBadge();
  const portalSaya = portalUntukPeran(peran);
  const tugas = tugasUntukPeran(peran);

  return (
    <main
      className="admin-page"
      style={{ maxWidth: 860, margin: "0 auto", padding: "clamp(24px,5vw,44px) 18px 96px" }}
    >
      <p style={{ margin: 0, fontSize: 11.5, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
        Pasang Admin
      </p>
      <h1 className="fnt" style={{ margin: "6px 0 8px", fontSize: "calc(clamp(28px,5vw,42px) + 0.5px)", lineHeight: 1.1, color: "var(--warna-utama)" }}>
        Lima portal, lima aplikasi
      </h1>
      <p style={{ margin: "0 0 14px", lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
        Tiap portal sekarang aplikasi tersendiri di HP: ikonnya sendiri,
        langsung membuka tugas portal itu. Login, data, dan hak peran tetap
        satu sistem. Buka portal yang mau dipasang, lalu tekan tombol
        Pasang di halamannya. Ulangi untuk portal berikutnya.
      </p>
      <div
        className="admin-kartu"
        style={{ marginBottom: 22, padding: "16px 18px", lineHeight: 1.65, fontSize: 14.5, color: "var(--warna-teks-lembut)" }}
      >
        <strong style={{ color: "var(--warna-utama)" }}>Hapus aplikasi lama dulu.</strong>{" "}
        Bila ikon admin lama masih ada di layar utama, hapus ikon itu sebelum
        memasang yang baru. Aplikasi lama memakai alamat gabungan sehingga
        Chrome mengira kelima portal adalah aplikasi yang sama; setelah
        dihapus, tiap portal bisa dipasang terpisah.
      </div>
      <nav aria-label="Portal admin" className="pintu-modul">
        {portalSaya.map((portal) => {
          const isi = tugas.filter((t) => t.portal === portal);
          return (
            <a
              key={portal}
              href={scopePortal(portal)}
              style={{
                display: "flex", alignItems: "center", gap: 14, padding: "14px 16px",
                minHeight: 72, borderRadius: 14, background: "var(--warna-permukaan)",
                border: "1px solid var(--warna-garis)", textDecoration: "none",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/icon-admin-${portal}-192.png`}
                alt=""
                width={48}
                height={48}
                style={{ borderRadius: 12, flexShrink: 0 }}
              />
              <span style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <span style={{ fontSize: 15.5, fontWeight: 800, color: "var(--warna-utama)" }}>
                  {NAMA_PWA_PORTAL[portal]}
                  <BadgeMerah jumlah={totalBadge(badge, isi.map((t) => t.href))} />
                </span>
                <span style={{ fontSize: 12.5, color: "var(--warna-teks-lembut)" }}>
                  {LABEL_PERAN[portal]} — buka lalu tekan Pasang
                </span>
              </span>
            </a>
          );
        })}
      </nav>
      <p style={{ marginTop: 22 }}>
        <a href="/admin" style={{ color: "var(--warna-aksi)", fontWeight: 800 }}>
          Kembali ke Hari Ini
        </a>
      </p>
    </main>
  );
}
