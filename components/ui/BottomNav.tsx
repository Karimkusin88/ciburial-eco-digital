"use client";
import Link from "next/link";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import { Home, ShoppingBag, LayoutGrid, Image as ImageIcon, Info } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks } from "@/lib/bahasa";

/**
 * Navigasi bawah (HP saja). Label jujur sesuai isi tujuan:
 * - "Galeri" → tab galeri foto kegiatan warga
 * - "Tentang"  → /tentang, halaman profil kampung (bukan akun warga)
 * - "Layanan"  → tombol tengah membuka palet layanan warga
 *   (voting, posyandu, ronda, zakat, aduan, tukar poin, belajar,
 *   Ciburial AI) supaya layanan utama mudah dijangkau satu ketuk.
 * Warna lewat token --warna-* (lihat DESAIN-CIBURIAL.md).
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

  const items: Item[] = [
    { key: "home", label: teks(bahasa, "Beranda", "Home"), href: "/", icon: <Home size={20} strokeWidth={1.7} /> },
    { key: "market", label: teks(bahasa, "Produk", "Products"), href: "/?tab=marketplace", icon: <ShoppingBag size={20} strokeWidth={1.7} />, matchTab: "marketplace" },
    { key: "layanan", label: teks(bahasa, "Layanan", "Services"), icon: <LayoutGrid size={21} strokeWidth={1.7} />, special: true },
    { key: "kegiatan", label: teks(bahasa, "Galeri", "Gallery"), href: "/?tab=kegiatan", icon: <ImageIcon size={20} strokeWidth={1.7} />, matchTab: "kegiatan" },
    { key: "tentang", label: teks(bahasa, "Tentang", "About"), href: "/tentang", icon: <Info size={20} strokeWidth={1.7} /> },
  ];

  const isActive = (it: Item) => {
    if (it.matchTab) return pathname === "/" && activeTab === it.matchTab;
    if (it.key === "home") return pathname === "/" && !activeTab;
    if (it.key === "tentang") return pathname === "/tentang";
    return false;
  };

  const onClick = (e: React.MouseEvent, it: Item) => {
    if (it.key === "layanan") {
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
    display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 3,
    minHeight: 52, padding: special ? "2px 0" : "6px 0",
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
          margin: 0, padding: "6px 4px 8px",
          display: "grid", gridTemplateColumns: "repeat(5, 1fr)",
          listStyle: "none",
        }}>
          {items.map((it) => {
            const active = isActive(it);
            const isi = (
              <>
                <span
                  style={it.special ? {
                    width: 44, height: 44, borderRadius: "50%",
                    background: "var(--warna-utama-pekat)",
                    color: "#FAF7F1",
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                    boxShadow: "var(--bayangan-kartu)",
                    transform: "translateY(-6px)",
                    border: "3px solid var(--warna-latar)",
                  } : {
                    display: "inline-flex", alignItems: "center", justifyContent: "center",
                  }}
                >
                  {it.icon}
                </span>
                <span style={{ fontSize: 10, letterSpacing: ".04em" }}>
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
                    aria-label="Buka daftar layanan warga"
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
