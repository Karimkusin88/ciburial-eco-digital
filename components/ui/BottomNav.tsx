"use client";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { Home, ShoppingBag, LayoutGrid, Wallet } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks } from "@/lib/bahasa";

/**
 * Navigasi bawah (HP saja), fokus empat pintu:
 * Beranda, Layanan, Marketplace, Transparansi, Menu.
 * Menu membuka palet tambahan (Galeri, Proposal, Tentang,
 * Info, AI, pencarian). Warna lewat token --warna-*.
 */
interface Item {
  key: string;
  label: string;
  href?: string;
  icon: React.ReactNode;
  matchTab?: string;
  special?: boolean;
}

export default function BottomNav() {
  // Semua hooks dipanggil dulu, baru early-return (aturan hooks).
  const pathname = usePathname();
  const search = useSearchParams();
  const router = useRouter();
  const activeTab = search?.get("tab");
  const [bahasa] = useBahasa();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/seller")) return null;

  const ikonMenu = (
    <span aria-hidden="true" style={{ display: "inline-flex", flexDirection: "column", gap: 4, alignItems: "center" }}>
      <span style={{ width: 19, height: 2, borderRadius: 2, background: "currentColor" }} />
      <span style={{ width: 13, height: 2, borderRadius: 2, background: "currentColor" }} />
      <span style={{ width: 19, height: 2, borderRadius: 2, background: "currentColor" }} />
    </span>
  );
  const items: Item[] = [
    { key: "home", label: teks(bahasa, "Beranda", "Home"), href: "/", icon: <Home size={20} strokeWidth={1.7} /> },
    { key: "layanan", label: teks(bahasa, "Layanan", "Services"), href: "/layanan", icon: <LayoutGrid size={21} strokeWidth={1.7} />, special: true },
    { key: "market", label: "Marketplace", href: "/?tab=marketplace", icon: <ShoppingBag size={20} strokeWidth={1.7} />, matchTab: "marketplace" },
    { key: "transparansi", label: teks(bahasa, "Transparansi", "Transparency"), href: "/?tab=transparansi", icon: <Wallet size={20} strokeWidth={1.7} />, matchTab: "transparansi" },
    { key: "menu", label: teks(bahasa, "Menu", "Menu"), icon: ikonMenu },
  ];

  const isActive = (it: Item) => {
    if (it.matchTab) return pathname === "/" && activeTab === it.matchTab;
    if (it.key === "home") return pathname === "/" && !activeTab;
    if (it.key === "layanan") return pathname === "/layanan";
    return false;
  };

  const onClick = (e: React.MouseEvent, it: Item) => {
    if (it.key === "menu") {
      e.preventDefault();
      window.dispatchEvent(new Event("ciburial:open-palette"));
      return;
    }
    // Beranda: paksa navigasi bersih dari parameter tab
    if (it.key === "home" && pathname === "/" && activeTab) {
      e.preventDefault();
      router.push("/");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const itemStyle = (active: boolean, special?: boolean): React.CSSProperties => ({
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: special ? 1 : 3,
    minHeight: 52, padding: special ? "0" : "6px 0",
    textDecoration: "none", background: "none", border: "none", cursor: "pointer",
    fontFamily: "inherit", width: "100%",
    color: active ? "var(--warna-aksi)" : "var(--warna-teks-samar)",
    fontWeight: active ? 700 : 500,
    transition: "color .2s",
    position: "relative",
  });

  return (
    <>
      <nav
        aria-label={teks(bahasa, "Navigasi bawah", "Bottom navigation")}
        className="ciburial-bottom-nav"
        style={{
          position: "fixed",
          bottom: 0, left: 0, right: 0,
          zIndex: 45,
          paddingBottom: "env(safe-area-inset-bottom, 0)",
          background: "color-mix(in srgb, var(--warna-latar) 94%, transparent)",
          backdropFilter: "blur(14px)",
          borderTop: "1px solid var(--warna-garis)",
          boxShadow: "0 -4px 20px rgba(28,58,43,.06)",
        }}
      >
        <ul style={{
          margin: 0, padding: "5px 4px 7px",
          display: "grid", gridTemplateColumns: "repeat(5, 1fr)",
          listStyle: "none",
        }}>
          {items.map((it) => {
            const active = isActive(it);
            const isi = (
              <>
                <span
                  style={it.special ? {
                    width: 40, height: 40, borderRadius: "50%",
                    background: "var(--warna-utama-pekat)",
                    color: "#FAF7F1",
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "var(--bayangan-kartu)",
                    transform: "translateY(-3px)",
                    border: "3px solid var(--warna-latar)",
                  } : {
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  {it.icon}
                </span>
                <span style={{ fontSize: 9.5, letterSpacing: ".015em", whiteSpace: "nowrap" }}>
                  {it.label}
                </span>
                {active && !it.special && (
                  <span style={{
                    position: "absolute", top: 0, left: "50%", transform: "translateX(-50%)",
                    width: 24, height: 2, borderRadius: 99,
                    background: "var(--warna-aksen)",
                  }} />
                )}
              </>
            );
            return (
              <li key={it.key}>
                {it.href ? (
                  <Link
                    href={it.href}
                    onClick={(e) => onClick(e, it)}
                    aria-current={active ? "page" : undefined}
                    style={itemStyle(active, it.special)}
                  >
                    {isi}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => onClick(e, it)}
                    aria-label={teks(bahasa, "Buka menu tambahan", "Open more menu")}
                    style={itemStyle(active, it.special)}
                  >
                    {isi}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Spacer supaya nav tetap tidak menimpa isi halaman di HP */}
      <div className="ciburial-bottom-nav-spacer" aria-hidden="true" />

      <style>{`
        .ciburial-bottom-nav, .ciburial-bottom-nav-spacer { display: none; }
        @media (max-width: 767px) {
          .ciburial-bottom-nav { display: block; }
          .ciburial-bottom-nav-spacer { display: block; height: calc(74px + env(safe-area-inset-bottom, 0px)); }
        }
      `}</style>
    </>
  );
}
