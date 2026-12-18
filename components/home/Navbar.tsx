"use client";
import { useState } from "react";
import { TabType } from "./types";
import { Bot, FileText, Image as ImageIcon, Info, Newspaper, Search } from "@/components/ui/IkonTangan";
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
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 clamp(12px, 4vw, 28px)", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <button onClick={() => go("tentang")} aria-label={teks(bahasa, "Beranda Ciburial", "Ciburial home")} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left", flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 8, padding: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-ciburial.svg" alt="" width={26} height={26} aria-hidden="true" style={{ display: "block", flexShrink: 0 }} />
          <span className="fnt" style={{ fontSize: 20, fontWeight: 600, color: "var(--warna-utama-pekat)", lineHeight: 1, letterSpacing: "-.02em" }}>Ciburial</span>
        </button>

        {/* Desktop: empat pintu. Galeri, Proposal, Tentang, Info,
            AI, dan pencarian tetap hidup di menu tambahan/palet. */}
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
              <button type="button" className="drop-item" role="menuitem" onClick={() => go("kegiatan")} style={{ width: "100%", border: "none", background: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
                <ImageIcon size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Galeri", "Gallery")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Foto kegiatan warga", "Resident activity photos")}</div>
                </div>
              </button>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <button type="button" className="drop-item" role="menuitem" onClick={() => go("proposal")} style={{ width: "100%", border: "none", background: "none", cursor: "pointer", textAlign: "left", fontFamily: "inherit" }}>
                <FileText size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>Proposal</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Program dan RAB", "Programs and budget")}</div>
                </div>
              </button>
            </div>
          </div>

          <a href="/layanan" style={menuStyle()}>{teks(bahasa, "Layanan", "Services")}</a>
          <button type="button" onClick={() => go("marketplace")} style={menuStyle(tab === "marketplace" || checkout)}>Marketplace</button>
          <button type="button" onClick={() => go("transparansi")} style={menuStyle(tab === "transparansi")}>{teks(bahasa, "Transparansi", "Transparency")}</button>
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
            aria-label={teks(bahasa, "Buka pencarian dan menu tambahan", "Open search and more menu")}
            title={teks(bahasa, "Cari dan menu tambahan", "Search and more")}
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
        <a href="/tentang" style={mobileItem}>Ciburial</a>
        <a href="/layanan" style={mobileItem}>{teks(bahasa, "Layanan", "Services")}</a>
        <button type="button" onClick={() => go("marketplace")} style={mobileItem}>Marketplace</button>
        <button type="button" onClick={() => go("transparansi")} style={mobileItem}>{teks(bahasa, "Transparansi", "Transparency")}</button>
        <button type="button" onClick={dukung} style={{ ...mobileItem, color: "var(--warna-utama-pekat)" }}>{teks(bahasa, "Dukung Ciburial", "Support Ciburial")}</button>

        <div style={{ paddingTop: 12 }}>
          <div style={{ fontSize: 9, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-teks-samar)", marginBottom: 3 }}>
            {teks(bahasa, "Menu tambahan", "More")}
          </div>
          <button type="button" onClick={() => go("kegiatan")} style={mobileItem}><ImageIcon size={16} strokeWidth={1.5} />{teks(bahasa, "Galeri", "Gallery")}</button>
          <button type="button" onClick={() => go("proposal")} style={mobileItem}><FileText size={16} strokeWidth={1.5} />Proposal</button>
          <a href="/tentang" style={mobileItem}><Info size={16} strokeWidth={1.5} />{teks(bahasa, "Tentang", "About")}</a>
          <a href="/info-harian" style={mobileItem}><Newspaper size={16} strokeWidth={1.5} />{teks(bahasa, "Info", "Info")}</a>
          <a href="/ai" style={mobileItem}><Bot size={16} strokeWidth={1.5} />Ciburial AI</a>
          <button type="button" onClick={() => { setMobOpen(false); openPalette(); }} style={{ ...mobileItem, borderBottom: "none" }}>
            <Search size={16} strokeWidth={1.5} />{teks(bahasa, "Cari", "Search")}
          </button>
        </div>
      </div>
    </nav>
  );
}
