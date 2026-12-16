"use client";
import { useState, useEffect } from "react";
import { TabType, TABS } from "./types";
import { CalendarDays, Newspaper, Info, Bot, Search } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks, TombolBahasa } from "@/lib/bahasa";

interface NavbarProps {
  tab: TabType;
  checkout: boolean;
  scrolled: boolean;
  onNavigate: (t: TabType) => void;
}

export default function Navbar({ tab, checkout, scrolled, onNavigate }: NavbarProps) {
  const [mobOpen, setMobOpen] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);
  const [isMac, setIsMac] = useState(false);
  const [bahasa] = useBahasa();
  const labelTab = (k: TabType, label: string) => teks(bahasa, label, ({ kegiatan: "Gallery", proposal: "Proposal", transparansi: "Fund Transparency", marketplace: "Marketplace" } as Record<string,string>)[k] ?? label);

  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(/Mac|iPod|iPhone|iPad/.test(navigator.platform));
    }
  }, []);

  const openPalette = () => window.dispatchEvent(new Event("ciburial:open-palette"));

  const go = (t: TabType) => { onNavigate(t); setMobOpen(false); };

  return (
    <nav className={scrolled ? "ng" : ""} style={{ position: "sticky", top: 0, width: "100%", height: "52px", zIndex: 50, transition: "all 0.3s ease-in-out", background: "transparant" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 clamp(12px, 4vw, 28px)", height: 52, display: "flex", alignItems: "center", justifyContent: "space-between" }}>

        <button onClick={() => go("tentang")} style={{ background: "none", border: "none", cursor: "pointer", textAlign: "left" }}>
          <div className="fnt" style={{ fontSize: 20, fontWeight: 600, color: "var(--warna-utama-pekat)", lineHeight: 1, letterSpacing: "-.02em" }}>Ciburial</div>
        </button>

        {/* Desktop */}
        <div className="nav-desktop hidden md:flex" style={{ gap: 2, alignItems: "center" }}>
          {TABS.map(t => (
            <button key={t.key} onClick={() => go(t.key)} style={{ padding: "8px 14px", fontSize: 11, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase", border: "none", borderRadius: 99, cursor: "pointer", transition: "all .25s", background: (tab === t.key) || (t.key === "marketplace" && checkout) ? "var(--warna-utama-pekat)" : "transparent", color: (tab === t.key) || (t.key === "marketplace" && checkout) ? "#FAF7F1" : "var(--warna-teks-lembut)" }}>
              {labelTab(t.key, t.label)}
            </button>
          ))}
          {/* Dropdown Layanan Warga */}
          <div style={{ position: "relative" }} onMouseEnter={() => setDropOpen(true)} onMouseLeave={() => setDropOpen(false)}>
            <button style={{
              display: "flex", alignItems: "center", gap: 5,
              padding: "8px 14px", fontSize: 11, fontWeight: 600, letterSpacing: ".08em", textTransform: "uppercase",
              border: "none", borderRadius: 99, cursor: "pointer", transition: "all .25s",
              background: dropOpen ? "var(--warna-utama-pekat)" : "transparent",
              color: dropOpen ? "#FAF7F1" : "var(--warna-teks-lembut)",
            }}>
              {teks(bahasa, "Layanan", "Services")}
              <span style={{ fontSize: 9, transition: "transform .25s", transform: dropOpen ? "rotate(180deg)" : "rotate(0)" }}>▾</span>
            </button>
            <div className={`drop-menu ${dropOpen ? "open" : ""}`}>
              <a href="/kalender" className="drop-item">
                <CalendarDays size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Kalender Kegiatan", "Activity Calendar")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Agenda & jadwal kampung", "Village agenda & schedule")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/info-harian" className="drop-item">
                <Newspaper size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Berita", "News")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Berita terkini", "Latest news")}</div>
                </div>
              </a>
              <div style={{ height: 1, background: "var(--warna-garis)", margin: "4px 0" }} />
              <a href="/tentang" className="drop-item">
                <Info size={18} strokeWidth={1.5} />
                <div>
                  <div style={{ fontWeight: 700, color: "var(--tp)" }}>{teks(bahasa, "Tentang", "About")}</div>
                  <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", fontWeight: 500 }}>{teks(bahasa, "Profil Ciburial Eco Digital", "Ciburial Eco Digital profile")}</div>
                </div>
              </a>
            </div>
          </div>

          {/* Tombol AI */}
          <a href="/ai" style={{
            display: "flex", alignItems: "center", gap: 6,
            padding: "7px 14px",
            fontSize: 11, fontWeight: 700, letterSpacing: ".08em", textTransform: "uppercase",
            borderRadius: 99, textDecoration: "none",
            background: "var(--warna-utama-pekat)",
            color: "var(--warna-aksi-terang)",
            border: "1px solid rgba(94,155,116,0.35)",
            marginLeft: 4,
            transition: "all .25s",
            boxShadow: "0 0 12px rgba(94,155,116,0.15)",
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = "0 0 20px rgba(94,155,116,0.35)"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--warna-aksi-terang)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.boxShadow = "0 0 12px rgba(94,155,116,0.15)"; (e.currentTarget as HTMLAnchorElement).style.color = "var(--warna-aksi-terang)"; }}
          >
            <Bot size={14} strokeWidth={1.5} />
            Ciburial AI
          </a>
          {/* Search (⌘K) button */}
          <button
            onClick={openPalette}
            aria-label={teks(bahasa, "Buka pencarian cepat", "Open quick search")}
            title={teks(bahasa, "Pencarian cepat", "Quick search")}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              padding: "7px 12px 7px 12px", marginLeft: 6,
              fontSize: 11, fontWeight: 600, color: "var(--warna-teks-lembut)",
              background: "var(--cw)", border: "1px solid var(--warna-garis)",
              borderRadius: 99, cursor: "pointer", transition: "all .25s",
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--accent)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--accent)"; }}
            onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--warna-garis)"; (e.currentTarget as HTMLButtonElement).style.color = "var(--warna-teks-lembut)"; }}
          >
            <Search size={14} strokeWidth={1.7} />
            <span>{teks(bahasa, "Cari", "Search")}</span>
            <kbd style={{ fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 5, background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-teks-samar)", letterSpacing: ".02em" }}>{isMac ? "⌘K" : "Ctrl K"}</kbd>
          </button>

          <span style={{ marginLeft: 6 }}><TombolBahasa /></span>
        </div>

        {/* Mobile burger */}
        <div className="nav-mobile md:hidden" style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <TombolBahasa />
          <button onClick={() => setMobOpen(!mobOpen)} aria-label={teks(bahasa, "Buka menu", "Open menu")} style={{ background: "none", border: "none", cursor: "pointer", padding: 8, display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ width: 22, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
            <div style={{ width: 15, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
            <div style={{ width: 22, height: 2, background: "var(--warna-utama-pekat)", borderRadius: 2 }} />
          </button>
        </div>
      </div>

      <div className={`mob nav-mobile-menu md:hidden ${mobOpen ? "op" : ""}`} style={{ background: "var(--cw)", borderTop: "1px solid var(--warna-garis)", padding: "6px clamp(12px, 4vw, 20px) 12px", maxHeight: "70vh", overflowY: "auto" }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => go(t.key)} style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 0", fontSize: 11, fontWeight: 600, letterSpacing: ".06em", textTransform: "uppercase", background: "none", border: "none", color: tab === t.key ? "var(--warna-utama-pekat)" : "var(--warna-teks-lembut)", cursor: "pointer", borderBottom: "1px solid var(--warna-garis)", lineHeight: 1.3 }}>
            {labelTab(t.key, t.label)}
          </button>
        ))}
        <a href="/ai" style={{ display: "flex", alignItems: "center", gap: 6, padding: "6px 0", fontSize: 11, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--warna-utama-sedang)", textDecoration: "none", borderBottom: "1px solid var(--warna-garis)", lineHeight: 1.3 }}>
          <Bot size={14} strokeWidth={1.5} /> Ciburial AI
        </a>
        <div style={{ padding: "6px 0 4px" }}>
          <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--warna-teks-samar)", marginBottom: 4 }}>{teks(bahasa, "Layanan Warga", "Resident Services")}</div>
          {[
            { href: "/kalender", icon: <CalendarDays size={16} strokeWidth={1.5} />, title: teks(bahasa, "Kalender Kegiatan", "Activity Calendar"), sub: teks(bahasa, "Agenda & jadwal", "Agenda & schedule") },
            { href: "/info-harian", icon: <Newspaper size={16} strokeWidth={1.5} />, title: teks(bahasa, "Berita", "News"), sub: teks(bahasa, "Berita terkini", "Latest news") },
            { href: "/tentang", icon: <Info size={16} strokeWidth={1.5} />, title: teks(bahasa, "Tentang", "About"), sub: teks(bahasa, "Profil Ciburial", "Ciburial profile") },
          ].map((item, i, arr) => (
            <a key={i} href={item.href} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", textDecoration: "none", borderBottom: i < arr.length - 1 ? "1px solid rgba(229,224,216,.5)" : "none" }}>
              {item.icon}
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: "var(--tp)", letterSpacing: ".03em", textTransform: "uppercase", lineHeight: 1.2 }}>{item.title}</div>
                <div style={{ fontSize: 10, color: "var(--warna-teks-samar)", lineHeight: 1.2 }}>{item.sub}</div>
              </div>
            </a>
          ))}
        </div>
      </div>
    </nav>
  );
}
