"use client";
import { useEffect, useMemo, useRef, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  Search, CalendarDays, Newspaper, Info, Bot, Vote, Stethoscope, ShieldCheck, HandHeart,
  Megaphone, HandCoins, BookOpen, Recycle, Home, ShoppingBag, Wallet, FileText, Image as ImageIcon,
  Package, Sparkles, History, LayoutGrid,
} from "@/components/ui/IkonTangan";
import { useBahasa, t as teks } from "@/lib/bahasa";

interface CommandItem {
  id: string;
  title: string;
  subtitle?: string;
  group: string;
  icon: React.ReactNode;
  action: () => void;
  keywords?: string;
}

export default function CommandPalette({ awalTerbuka = false }: { awalTerbuka?: boolean }) {
  const [open, setOpen] = useState(awalTerbuka);
  const [q, setQ] = useState("");
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();
  const [bahasa] = useBahasa();
  // Palet layanan publik: mati total di panel admin
  // (Ctrl+K dan event pembuka tidak bereaksi di sana).
  const diAdmin = pathname?.startsWith("/admin") ?? false;

  // Global keyboard shortcut: Cmd/Ctrl + K
  useEffect(() => {
    if (diAdmin) { setOpen(false); return; }
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [diAdmin]);

  // Listen to custom event so other buttons can open the palette
  useEffect(() => {
    if (diAdmin) return;
    const h = () => setOpen(true);
    window.addEventListener("ciburial:open-palette", h);
    return () => window.removeEventListener("ciburial:open-palette", h);
  }, [diAdmin]);

  useEffect(() => {
    if (open) {
      setQ("");
      setActiveIdx(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [open]);

  const go = useCallback((href: string) => {
    setOpen(false);
    router.push(href);
  }, [router]);

  const items: CommandItem[] = useMemo(() => [
    // Empat pintu utama
    { id: "home", group: teks(bahasa, "Pintu utama", "Main doors"), title: teks(bahasa, "Beranda", "Home"), subtitle: teks(bahasa, "Kampung Ciburial Eco Digital", "Kampung Ciburial Eco Digital"), icon: <Home size={16} strokeWidth={1.7} />, action: () => go("/"), keywords: "tentang hero utama ciburial" },
    { id: "layanan", group: teks(bahasa, "Pintu utama", "Main doors"), title: teks(bahasa, "Layanan", "Services"), subtitle: teks(bahasa, "Semua layanan warga", "All resident services"), icon: <LayoutGrid size={16} strokeWidth={1.7} />, action: () => go("/layanan"), keywords: "layanan warga services smart hub" },
    { id: "marketplace", group: teks(bahasa, "Pintu utama", "Main doors"), title: "Marketplace", subtitle: teks(bahasa, "Produk warga", "Resident products"), icon: <ShoppingBag size={16} strokeWidth={1.7} />, action: () => go("/?tab=marketplace") },
    { id: "transparansi", group: teks(bahasa, "Pintu utama", "Main doors"), title: teks(bahasa, "Transparansi", "Transparency"), subtitle: teks(bahasa, "Dana dan laporan terbuka", "Open funds and reports"), icon: <Wallet size={16} strokeWidth={1.7} />, action: () => go("/?tab=transparansi") },

    // Layanan warga
    { id: "voting", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: "E-Voting", subtitle: teks(bahasa, "Musyawarah digital", "Digital deliberation"), icon: <Vote size={16} strokeWidth={1.7} />, action: () => go("/voting") },
    { id: "posyandu", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: "Posyandu", subtitle: teks(bahasa, "Gizi dan kesehatan balita", "Toddler nutrition and health"), icon: <Stethoscope size={16} strokeWidth={1.7} />, action: () => go("/posyandu") },
    { id: "ronda", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Ronda", "Night Patrol"), subtitle: teks(bahasa, "Jadwal dan kehadiran regu", "Roster and attendance"), icon: <ShieldCheck size={16} strokeWidth={1.7} />, action: () => go("/ronda") },
    { id: "zakat", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: "Zakat", subtitle: teks(bahasa, "Kewajiban dan hak", "Obligation and rights"), icon: <HandHeart size={16} strokeWidth={1.7} />, action: () => go("/zakat") },
    { id: "pengaduan", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Pengaduan", "Resident Reports"), subtitle: teks(bahasa, "Lapor masalah kampung", "Report a village issue"), icon: <Megaphone size={16} strokeWidth={1.7} />, action: () => go("/pengaduan") },
    { id: "tukar-poin", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Tukar Poin", "Point Exchange"), subtitle: teks(bahasa, "Poin Warga", "Resident points"), icon: <HandCoins size={16} strokeWidth={1.7} />, action: () => go("/tukar-poin") },
    { id: "bank-sampah", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Bank Sampah", "Waste Bank"), subtitle: teks(bahasa, "Setoran dan poin warga", "Deposits and resident points"), icon: <Recycle size={16} strokeWidth={1.7} />, action: () => go("/bank-sampah") },
    { id: "learning", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Ruang Belajar", "Learning Space"), subtitle: teks(bahasa, "Buku, video, dan dokumen warga", "Books, videos, and resident documents"), icon: <BookOpen size={16} strokeWidth={1.7} />, action: () => go("/learning-hub") },
    { id: "kalender", group: teks(bahasa, "Layanan Warga", "Resident Services"), title: teks(bahasa, "Kalender", "Calendar"), subtitle: teks(bahasa, "Agenda dan jadwal kampung", "Village agenda and schedule"), icon: <CalendarDays size={16} strokeWidth={1.7} />, action: () => go("/kalender") },

    // Menu tambahan
    { id: "kegiatan", group: teks(bahasa, "Menu tambahan", "More"), title: teks(bahasa, "Galeri", "Gallery"), subtitle: teks(bahasa, "Foto kegiatan warga", "Resident activity photos"), icon: <ImageIcon size={16} strokeWidth={1.7} />, action: () => go("/?tab=kegiatan") },
    { id: "proposal", group: teks(bahasa, "Menu tambahan", "More"), title: "Proposal", subtitle: teks(bahasa, "Program dan RAB", "Programs and budget"), icon: <FileText size={16} strokeWidth={1.7} />, action: () => go("/?tab=proposal") },
    { id: "tentang", group: teks(bahasa, "Menu tambahan", "More"), title: teks(bahasa, "Tentang", "About"), subtitle: teks(bahasa, "Profil Kampung Ciburial", "Kampung Ciburial profile"), icon: <Info size={16} strokeWidth={1.7} />, action: () => go("/tentang") },
    { id: "info-harian", group: teks(bahasa, "Menu tambahan", "More"), title: "Info", subtitle: teks(bahasa, "Berita terkini", "Latest news"), icon: <Newspaper size={16} strokeWidth={1.7} />, action: () => go("/info-harian"), keywords: "berita news rss info harian" },
    { id: "ai", group: teks(bahasa, "Menu tambahan", "More"), title: "Ciburial AI", subtitle: teks(bahasa, "Asisten Ciburial", "Ciburial assistant"), icon: <Bot size={16} strokeWidth={1.7} />, action: () => go("/ai"), keywords: "chatbot assistant ai" },

    // Pesanan
    { id: "cek-pesanan", group: teks(bahasa, "Pesanan", "Orders"), title: teks(bahasa, "Cek Pesanan", "Check Order"), subtitle: teks(bahasa, "Status pesanan marketplace", "Marketplace order status"), icon: <Package size={16} strokeWidth={1.7} />, action: () => go("/cek-pesanan") },
    { id: "riwayat-pembelian", group: teks(bahasa, "Pesanan", "Orders"), title: teks(bahasa, "Riwayat Pembelian", "Purchase History"), subtitle: teks(bahasa, "Semua pesananmu, masuk pakai nomor WA + OTP", "All your orders, sign in with WhatsApp number + OTP"), icon: <History size={16} strokeWidth={1.7} />, action: () => go("/riwayat-pembelian"), keywords: "riwayat pembelian pesanan saya history" },
  ], [go, bahasa]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((it) => {
      const hay = `${it.title} ${it.subtitle ?? ""} ${it.group} ${it.keywords ?? ""}`.toLowerCase();
      return hay.includes(s);
    });
  }, [q, items]);

  // Group rendering
  const grouped = useMemo(() => {
    const map = new Map<string, CommandItem[]>();
    filtered.forEach((it) => {
      const arr = map.get(it.group) ?? [];
      arr.push(it);
      map.set(it.group, arr);
    });
    return Array.from(map.entries());
  }, [filtered]);

  // Flat list for keyboard nav
  const flat = filtered;

  useEffect(() => { setActiveIdx(0); }, [q]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIdx((i) => Math.min(flat.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIdx((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      flat[activeIdx]?.action();
    }
  };

  // Scroll active into view
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [activeIdx]);

  if (diAdmin || !open) return null;

  let flatIdx = -1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
      onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
      style={{
        position: "fixed", inset: 0, zIndex: 10000,
        background: "rgba(18, 28, 22, .5)",
        backdropFilter: "blur(6px)",
        display: "flex", alignItems: "flex-start", justifyContent: "center",
        padding: "clamp(40px, 10vh, 120px) 16px 16px",
        animation: "cpFade .18s ease",
      }}
    >
      <div
        style={{
          width: "100%", maxWidth: 640,
          background: "var(--warna-permukaan)",
          border: "1px solid var(--warna-garis)",
          borderRadius: 16,
          boxShadow: "var(--bayangan-angkat)",
          overflow: "hidden",
          animation: "cpPop .22s cubic-bezier(.22,1,.36,1)",
        }}
      >
        {/* Input */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 18px", borderBottom: "1px solid var(--warna-garis)" }}>
          <Search size={18} strokeWidth={1.7} color="var(--warna-aksi)" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={teks(bahasa, "Cari halaman, layanan, atau aksi...", "Search pages, services, or actions...")}
            style={{
              flex: 1, border: "none", outline: "none",
              background: "transparent", color: "var(--warna-teks)",
              fontSize: 15, fontWeight: 500,
              fontFamily: "inherit",
            }}
          />
          <kbd style={{
            fontSize: 10, fontWeight: 700, letterSpacing: ".08em",
            padding: "3px 7px", borderRadius: 6,
            background: "var(--warna-permukaan-lembut)", color: "var(--warna-teks-samar)",
            border: "1px solid var(--warna-garis)",
          }}>ESC</kbd>
        </div>

        {/* Results */}
        <div ref={listRef} style={{ maxHeight: "min(60vh, 420px)", overflowY: "auto", padding: "8px 0" }}>
          {flat.length === 0 ? (
            <div style={{ padding: "36px 20px", textAlign: "center" }}>
              <Sparkles size={22} strokeWidth={1.5} color="var(--warna-teks-samar)" />
              <div style={{ marginTop: 10, fontSize: 13, color: "var(--warna-teks-samar)", fontWeight: 500 }}>
                {teks(bahasa, "Tidak ada hasil untuk", "No results for")} <strong style={{ color: "var(--warna-teks)" }}>"{q}"</strong>
              </div>
            </div>
          ) : grouped.map(([group, list]) => (
            <div key={group} style={{ marginBottom: 4 }}>
              <div style={{
                fontSize: 9, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase",
                color: "var(--warna-teks-samar)", padding: "8px 18px 4px",
              }}>{group}</div>
              {list.map((it) => {
                flatIdx++;
                const isActive = flatIdx === activeIdx;
                const idx = flatIdx;
                return (
                  <button
                    key={it.id}
                    data-idx={idx}
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={it.action}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", gap: 12,
                      padding: "10px 18px", textAlign: "left", border: "none",
                      background: isActive ? "var(--warna-permukaan-lembut)" : "transparent",
                      color: "var(--warna-teks)", cursor: "pointer",
                      transition: "background .15s",
                      borderLeft: isActive ? "3px solid var(--warna-aksen)" : "3px solid transparent",
                    }}
                  >
                    <span style={{
                      width: 30, height: 30, borderRadius: 8,
                      background: isActive ? "var(--warna-sukses-latar)" : "var(--warna-permukaan-lembut)",
                      display: "inline-flex", alignItems: "center", justifyContent: "center",
                      color: isActive ? "var(--warna-aksi)" : "var(--warna-teks-lembut)", flexShrink: 0,
                      transition: "all .2s",
                    }}>{it.icon}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: 13, fontWeight: 600, color: "var(--warna-teks)", lineHeight: 1.3 }}>{it.title}</span>
                      {it.subtitle && (
                        <span style={{ display: "block", fontSize: 11, color: "var(--warna-teks-samar)", marginTop: 2, lineHeight: 1.3 }}>{it.subtitle}</span>
                      )}
                    </span>
                    {isActive && (
                      <kbd style={{
                        fontSize: 10, fontWeight: 700,
                        padding: "3px 7px", borderRadius: 6,
                        background: "var(--warna-permukaan)", color: "var(--warna-aksi)",
                        border: "1px solid var(--warna-garis)",
                      }}>↵</kbd>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </div>

        {/* Footer */}
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "space-between",
          padding: "10px 18px", borderTop: "1px solid var(--warna-garis)",
          background: "var(--warna-latar)", fontSize: 10.5, color: "var(--warna-teks-samar)",
          letterSpacing: ".04em",
        }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <ImageIcon size={12} strokeWidth={1.7} />
            <strong style={{ color: "var(--warna-teks-lembut)", fontWeight: 700 }}>Ciburial</strong> Command
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
            <span><kbd style={kbdS}>↑</kbd><kbd style={kbdS}>↓</kbd> navigasi</span>
            <span><kbd style={kbdS}>↵</kbd> pilih</span>
          </span>
        </div>
      </div>

      <style>{`
        @keyframes cpFade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes cpPop { from { opacity: 0; transform: translateY(-10px) scale(.98) } to { opacity: 1; transform: translateY(0) scale(1) } }
      `}</style>
    </div>
  );
}

const kbdS: React.CSSProperties = {
  fontSize: 10, fontWeight: 700, padding: "1px 5px", margin: "0 2px",
  borderRadius: 4, background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", color: "var(--warna-teks-lembut)",
};
