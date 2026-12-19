"use client";
import { useState } from "react";
import { TabType } from "./types";
import { BookOpen, Bot, FileText, Image as ImageIcon, Info, Newspaper, Search } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks, TombolBahasa } from "@/lib/bahasa";

interface NavbarProps {
  tab: TabType;
  checkout: boolean;
  scrolled: boolean;
  onNavigate: (t: TabType) => void;
}

export default function Navbar({ tab, checkout, scrolled, onNavigate }: NavbarProps) {
  const [mobOpen, setMobOpen] = useState(false);
  const [ciburialOpen, setCiburialOpen] = useState(false);
  const [bahasa] = useBahasa();

  const openPalette = () => window.dispatchEvent(new Event("ciburial:open-palette"));
  const go = (t: TabType) => {
    onNavigate(t);
    setMobOpen(false);
    setCiburialOpen(false);
  };
  const dukung = () => {
    setMobOpen(false);
    setCiburialOpen(false);
    if (tab !== "tentang" || checkout) onNavigate("tentang");
    window.setTimeout(() => {
      document.getElementById("dukung-ciburial")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, tab === "tentang" && !checkout ? 0 : 350);
  };

  const menuStyle = (active = false): React.CSSProperties => ({
    padding: "8px 13px",
    fontSize: 11,
    fontWeight: 700,
    letterSpacing: ".08em",
    textTransform: "uppercase",
    border: "none",
    borderRadius: 99,
    cursor: "pointer",
    transition: "all .25s",
    background: active ? "var(--warna-utama-pekat)" : "transparent",
    color: active ? "#FAF7F1" : "var(--warna-teks-lembut)",
    textDecoration: "none",
    display: "inline-flex",
    alignItems: "center",
    gap: 5,
    whiteSpace: "nowrap",
  });

  const mobileItem: React.CSSProperties = {
    display: "flex",
    alignItems: "center",
    gap: 9,
    width: "100%",
    textAlign: "left",
    padding: "9px 0",
    fontSize: 12,
    fontWeight: 700,
    letterSpacing: ".05em",
    textTransform: "uppercase",
    background: "none",
    border: "none",
    borderBottom: "1px solid var(--warna-garis)",
    color: "var(--warna-teks-lembut)",
    cursor: "pointer",
    textDecoration: "none",
    lineHeight: 1.3,
  };

  return (
    <nav className={scrolled ? "ng" : ""} style={{ position: "sticky", top: 0, width: "100%", minHeight: "52px", zIndex: 50, transition: "all 0.3s ease-in-out", background: "transparent" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 clamp(10px, 3vw, 28px)", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <button onClick={() => go("tentang")} aria-label={teks(bahasa, "Beranda Ciburial Eco Digital", "Ciburial Eco Digital home")} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", flexShrink: 1, minWidth: 0, display: "inline-flex", alignItems: "center", gap: 8, padding: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-ciburial.svg" alt="" width={26} height={26} aria-hidden="true" style={{ display: "block", flexShrink: 0 }} />
          <span style={{ display: "flex", flexDirection: "column", minWidth: 0, lineHeight: 1 }}>
            <span className="fnt" style={{ fontSize: 17, fontWeight: 600, whiteSpace: "nowrap", color: "var(--warna-utama-pekat)", letterSpacing: "-.02em" }}>Ciburial</span>
            <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: ".15em", textTransform: "uppercase", color: "var(--warna-tanah)", whiteSpace: "nowrap", marginTop: 2 }}>Eco-Digital</span>
          </span>
        </button>

        {/* Desktop: Ciburial menampung halaman kampung; pintu lain
            tetap sejajar tanpa menu kedua yang membingungkan. */}
        <div className="nav-desktop hidden md:flex" style={{ gap: 2, alignItems: "center" }}>
          <div style={{ position: "relative" }} onMouseEnter={() => setCiburialOpen(true)} onMouseLeave={() => setCiburialOpen(false)}>
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={ciburialOpen}
              onClick={() => setCiburialOpen((v) => !v)}
              style={menuStyle(tab === "kegiatan" || tab === "proposal" || ciburialOpen)}
            >
              Ciburial
              <span style={{ fontSize: 9, transition: "transform .25s", transform: ciburialOpen ? "rotate(180deg)" : "rotate(0)" }}>▾</span>
            </button>
            <div className={`drop-menu ${ciburialOpen ? "open" : ""}`} role="menu">
              <a href="/tentang" className="drop-item" role="menuitem">
                <Info size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Tentang", "About")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Profil Kampung Ciburial", "Kampung Ciburial profile")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/galeri" className="drop-item" role="menuitem">
                <ImageIcon size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Galeri", "Gallery")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Foto kegiatan warga", "Resident activity photos")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/proposal" className="drop-item" role="menuitem">
                <FileText size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>Proposal</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Program dan RAB", "Programs and budget")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/info-harian" className="drop-item" role="menuitem">
                <Newspaper size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>Info</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Berita terkait kampung", "Village-related news")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/learning-hub" className="drop-item" role="menuitem">
                <BookOpen size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Ruang Belajar", "Learning Space")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Buku dan video warga", "Books and videos for residents")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/ai" className="drop-item" role="menuitem">
                <Bot size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>Ciburial AI</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Tanya soal kampung", "Ask about the village")}</div>
                </div>
              </a>
            </div>
          </div>

          <a href="/layanan" style={menuStyle()}>{teks(bahasa, "Layanan", "Services")}</a>
          <a href="/marketplace" style={menuStyle(tab === "marketplace" || checkout)}>Marketplace</a>
          <a href="/transparansi" style={menuStyle(tab === "transparansi")}>{teks(bahasa, "Transparansi", "Transparency")}</a>
          <button
            type="button"
            onClick={dukung}
            style={{
              ...menuStyle(),
              marginLeft: 6,
              padding: "9px 16px",
              background: "var(--warna-utama-pekat)",
              color: "#FAF7F1",
              boxShadow: "var(--bayangan-kartu)",
            }}
          >
            {teks(bahasa, "Dukung Ciburial", "Support Ciburial")}
          </button>
          <button
            type="button"
            onClick={openPalette}
            aria-label={teks(bahasa, "Buka pencarian", "Open search")}
            title={teks(bahasa, "Cari", "Search")}
            style={{
              width: 34,
              height: 34,
              marginLeft: 6,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--warna-teks-lembut)",
              background: "var(--cw)",
              border: "1px solid var(--warna-garis)",
              borderRadius: 99,
              cursor: "pointer",
              flexShrink: 0,
            }}
          >
            <Search size={15} strokeWidth={1.7} />
          </button>
          <span style={{ marginLeft: 6 }}><TombolBahasa /></span>
        </div>

        <div className="nav-mobile md:hidden" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <TombolBahasa />
          <button onClick={() => setMobOpen(!mobOpen)} aria-label={teks(bahasa, "Buka menu", "Open menu")} aria-expanded={mobOpen} style={{ background: "none", border: "none", cursor: "pointer", padding: 8, display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ width: 22, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
            <div style={{ width: 15, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
            <div style={{ width: 22, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
          </button>
        </div>
      </div>

      <div className={`mob nav-mobile-menu md:hidden ${mobOpen ? "op" : ""}`} style={{ position: "absolute", top: 52, left: 0, right: 0, visibility: mobOpen ? "visible" : "hidden", background: "var(--cw)", borderTop: "1px solid var(--warna-garis)", padding: "6px clamp(12px, 4vw, 20px) 14px", maxHeight: "76vh", overflowY: "auto" }}>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-teks-samar)", padding: "8px 0 2px" }}>Ciburial</div>
        <a href="/tentang" style={mobileItem}><Info size={16} strokeWidth={1.5} />{teks(bahasa, "Tentang", "About")}</a>
        <a href="/galeri" style={mobileItem}><ImageIcon size={16} strokeWidth={1.5} />{teks(bahasa, "Galeri", "Gallery")}</a>
        <a href="/proposal" style={mobileItem}><FileText size={16} strokeWidth={1.5} />Proposal</a>
        <a href="/info-harian" style={mobileItem}><Newspaper size={16} strokeWidth={1.5} />Info</a>
        <a href="/learning-hub" style={mobileItem}><BookOpen size={16} strokeWidth={1.5} />{teks(bahasa, "Ruang Belajar", "Learning Space")}</a>
        <a href="/ai" style={mobileItem}><Bot size={16} strokeWidth={1.5} />Ciburial AI</a>
        <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-teks-samar)", padding: "14px 0 2px" }}>{teks(bahasa, "Pintu utama", "Main doors")}</div>
        <a href="/layanan" style={mobileItem}>{teks(bahasa, "Layanan", "Services")}</a>
        <a href="/marketplace" style={mobileItem}>Marketplace</a>
        <a href="/transparansi" style={mobileItem}>{teks(bahasa, "Transparansi", "Transparency")}</a>
        <button type="button" onClick={dukung} style={{ ...mobileItem, color: "var(--warna-utama-pekat)" }}>{teks(bahasa, "Dukung Ciburial", "Support Ciburial")}</button>
        <button type="button" onClick={() => { setMobOpen(false); openPalette(); }} style={{ ...mobileItem, borderBottom: "none" }}>
          <Search size={16} strokeWidth={1.5} />{teks(bahasa, "Cari", "Search")}
        </button>
      </div>
    </nav>
  );
}
