"use client";

import Link from "next/link";
import IkonArt from "@/components/home/IkonArt";
import { CalendarDays, Search } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks, TombolBahasa } from "@/lib/bahasa";

type Layanan = {
  judul: string;
  judulEn: string;
  desc: string;
  descEn: string;
  href: string;
  ikon: string;
};

const KELOMPOK: { judul: string; judulEn: string; isi: Layanan[] }[] = [
  {
    judul: "Kesehatan dan keluarga",
    judulEn: "Health and family",
    isi: [
      { judul: "Posyandu", judulEn: "Posyandu", desc: "Grafik anak, jadwal, imunisasi", descEn: "Child charts, schedule, immunization", href: "/posyandu", ikon: "sehat" },
      { judul: "Ruang Belajar", judulEn: "Learning Space", desc: "Buku, video, dokumen warga", descEn: "Books, videos, resident documents", href: "/learning-hub", ikon: "buku" },
    ],
  },
  {
    judul: "Keamanan dan musyawarah",
    judulEn: "Safety and deliberation",
    isi: [
      { judul: "Ronda", judulEn: "Night Patrol", desc: "Regu malam ini dan laporan", descEn: "Tonight's roster and reports", href: "/ronda", ikon: "ronda" },
      { judul: "E-Voting", judulEn: "E-Voting", desc: "Agenda dan hasil musyawarah", descEn: "Agenda and deliberation results", href: "/voting", ikon: "suara" },
      { judul: "Pengaduan", judulEn: "Resident Reports", desc: "Lapor masalah kampung", descEn: "Report a village issue", href: "/pengaduan", ikon: "aduan" },
    ],
  },
  {
    judul: "Ibadah, sosial, lingkungan",
    judulEn: "Worship, social, environment",
    isi: [
      { judul: "Zakat", judulEn: "Zakat", desc: "Kewajiban, hak, penyaluran", descEn: "Obligation, rights, distribution", href: "/zakat", ikon: "zakat" },
      { judul: "Bank Sampah", judulEn: "Waste Bank", desc: "Setoran dan poin warga", descEn: "Deposits and resident points", href: "/bank-sampah", ikon: "daur" },
      { judul: "Tukar Poin", judulEn: "Point Exchange", desc: "Tukar poin dengan hadiah", descEn: "Exchange points for rewards", href: "/tukar-poin", ikon: "tukar" },
      { judul: "Kalender", judulEn: "Calendar", desc: "Agenda dan jadwal kampung", descEn: "Village agenda and schedule", href: "/kalender", ikon: "kalender" },
    ],
  },
];

export default function LayananPage() {
  const [bahasa] = useBahasa();
  const bukaPalet = () => window.dispatchEvent(new Event("ciburial:open-palette"));

  return (
    <main className="latar-terrazzo" style={{ minHeight: "100dvh", overflowX: "clip" }}>
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 50,
          background: "color-mix(in srgb, var(--warna-latar) 94%, transparent)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid var(--warna-garis)",
        }}
      >
        <div style={{ maxWidth: 1100, margin: "0 auto", height: 52, padding: "0 clamp(14px,4vw,28px)", display: "flex", alignItems: "center", gap: 18 }}>
          <Link href="/" className="fnt" style={{ marginRight: "auto", color: "var(--warna-utama-pekat)", fontSize: 20, fontWeight: 600, letterSpacing: "-.02em", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-ciburial.svg" alt="" width={26} height={26} aria-hidden="true" style={{ display: "block", flexShrink: 0 }} />
            Ciburial
          </Link>
          <nav className="layanan-nav-desktop" aria-label={teks(bahasa, "Navigasi utama", "Main navigation")} style={{ display: "none", alignItems: "center", gap: 4 }}>
            <Link href="/tentang" style={gayaMenu(false)}>Ciburial</Link>
            <Link href="/layanan" aria-current="page" style={gayaMenu(true)}>{teks(bahasa, "Layanan", "Services")}</Link>
            <Link href="/?tab=marketplace" style={gayaMenu(false)}>Marketplace</Link>
            <Link href="/?tab=transparansi" style={gayaMenu(false)}>{teks(bahasa, "Transparansi", "Transparency")}</Link>
            <Link href="/#dukung-ciburial" style={{ ...gayaMenu(false), marginLeft: 6, padding: "9px 16px", background: "var(--warna-utama-pekat)", color: "#FAF7F1" }}>
              {teks(bahasa, "Dukung Ciburial", "Support Ciburial")}
            </Link>
          </nav>
          <button
            type="button"
            onClick={bukaPalet}
            aria-label={teks(bahasa, "Buka pencarian dan menu tambahan", "Open search and more menu")}
            style={{ width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center", borderRadius: 99, border: "1px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-teks-lembut)", cursor: "pointer", flexShrink: 0 }}
          >
            <Search size={15} strokeWidth={1.7} />
          </button>
          <TombolBahasa />
        </div>
      </header>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "clamp(34px,6vw,72px) clamp(16px,4vw,28px) clamp(42px,7vw,84px)" }}>
        <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
          {teks(bahasa, "Layanan Warga", "Resident Services")}
        </p>
        <h1 className="fnt" style={{ margin: "8px 0 0", maxWidth: 720, fontSize: "clamp(40px,8vw,68px)", lineHeight: 1.04, fontWeight: 550, letterSpacing: "-.025em", color: "var(--warna-utama)" }}>
          {teks(bahasa, "Semua layanan, tanpa sesak.", "All services, without the clutter.")}
        </h1>
        <p style={{ margin: "16px 0 0", maxWidth: 620, fontSize: "clamp(14px,2.6vw,17px)", lineHeight: 1.65, color: "var(--warna-teks-lembut)" }}>
          {teks(bahasa, "Fitur lengkap tetap ada. Warga hanya membuka kelompok yang sedang dibutuhkan.", "Every service remains available. Residents open only the group they need.")}
        </p>

        <div style={{ display: "grid", gap: "clamp(28px,5vw,44px)", marginTop: "clamp(34px,6vw,56px)" }}>
          {KELOMPOK.map((kelompok) => (
            <section key={kelompok.judul} aria-labelledby={`layanan-${kelompok.judul}`}>
              <h2
                id={`layanan-${kelompok.judul}`}
                style={{ margin: "0 0 12px", fontSize: 11, fontWeight: 800, letterSpacing: ".15em", textTransform: "uppercase", color: "var(--warna-teks-samar)" }}
              >
                {teks(bahasa, kelompok.judul, kelompok.judulEn)}
              </h2>
              <div
                className="layanan-grid"
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr",
                  overflow: "hidden",
                  background: "var(--warna-permukaan)",
                  border: "1px solid var(--warna-garis)",
                  borderRadius: 22,
                  boxShadow: "var(--bayangan-kartu)",
                }}
              >
                {kelompok.isi.map((item, i) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="layanan-row"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 15,
                      minWidth: 0,
                      padding: "16px 18px",
                      color: "inherit",
                      textDecoration: "none",
                      borderTop: i === 0 ? "none" : "1px solid var(--warna-garis)",
                      transition: "background .2s",
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 46,
                        height: 46,
                        flexShrink: 0,
                        display: "grid",
                        placeItems: "center",
                        borderRadius: i % 2 ? "42% 58% 46% 54%" : "56% 44% 58% 42%",
                        background: "var(--warna-permukaan-lembut)",
                        color: "var(--warna-utama-sedang)",
                      }}
                    >
                      {item.ikon === "kalender" ? <CalendarDays size={24} strokeWidth={1.6} /> : <IkonArt jenis={item.ikon} ukuran={32} />}
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <strong style={{ display: "block", fontSize: 16, lineHeight: 1.25, color: "var(--warna-utama)" }}>
                        {teks(bahasa, item.judul, item.judulEn)}
                      </strong>
                      <span style={{ display: "block", marginTop: 3, fontSize: 13, lineHeight: 1.45, color: "var(--warna-teks-lembut)" }}>
                        {teks(bahasa, item.desc, item.descEn)}
                      </span>
                    </span>
                    <span aria-hidden="true" style={{ marginLeft: "auto", color: "var(--warna-aksi)", fontWeight: 800 }}>→</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>

      <style>{`
        @media (min-width: 768px) {
          .layanan-nav-desktop { display: flex !important; }
          .layanan-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
          .layanan-row:nth-child(2) { border-top: none !important; }
          .layanan-row:nth-child(odd) { border-right: 1px solid var(--warna-garis); }
        }
        .layanan-row:hover { background: var(--warna-permukaan-lembut); }
        .layanan-row:focus-visible { outline: 3px solid var(--warna-aksi-terang); outline-offset: -3px; }
      `}</style>
    </main>
  );
}

function gayaMenu(active: boolean): React.CSSProperties {
  return {
    padding: "8px 13px",
    borderRadius: 99,
    background: active ? "var(--warna-utama-pekat)" : "transparent",
    color: active ? "#FAF7F1" : "var(--warna-teks-lembut)",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: ".08em",
    textTransform: "uppercase",
    textDecoration: "none",
    whiteSpace: "nowrap",
  };
}
