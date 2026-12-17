"use client";
// Badge pemberitahuan merah menu admin. Angka diambil dari
// /api/admin/badge (dihitung + dikunci peran di server), disegarkan
// berkala dan tiap pindah halaman. Menu Buku Kas/Zakat ditandai sudah
// dilihat saat halamannya dibuka (tidak punya status baca).
import {
  createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { formatBadge, type BadgeAdmin } from "@/lib/admin-badge";

const Ctx = createContext<BadgeAdmin>({});

export function AdminBadgeProvider({ children }: { children: ReactNode }) {
  const [badge, setBadge] = useState<BadgeAdmin>({});
  const pathname = usePathname() ?? "";
  const tab = useSearchParams().get("tab");
  const ditandai = useRef<string>("");

  const muat = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/badge", { cache: "no-store" });
      const j = await res.json().catch(() => null);
      if (res.ok && j?.ok && j.badge && typeof j.badge === "object") setBadge(j.badge);
    } catch { /* badge lama tetap tampil */ }
  }, []);

  useEffect(() => { void muat(); }, [muat, pathname, tab]);
  useEffect(() => {
    const id = window.setInterval(() => { void muat(); }, 60_000);
    return () => window.clearInterval(id);
  }, [muat]);

  // Tandai sudah dilihat untuk menu tanpa status baca.
  useEffect(() => {
    const menu =
      pathname === "/admin/zakat" || pathname.endsWith("/apps/bendahara/zakat") ? "zakat"
      : (pathname === "/admin" || /\/admin\/apps\/[^/]+\/panel$/.test(pathname)) && tab === "transaksi" ? "transaksi"
      : null;
    if (!menu) { ditandai.current = ""; return; }
    if (ditandai.current === menu) return;
    ditandai.current = menu;
    void (async () => {
      try {
        await fetch("/api/admin/badge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ menu }),
        });
        await muat();
      } catch { /* penanda dicoba lagi kunjungan berikutnya */ }
    })();
  }, [pathname, tab, muat]);

  return <Ctx.Provider value={badge}>{children}</Ctx.Provider>;
}

export function useAdminBadge(): BadgeAdmin {
  return useContext(Ctx);
}

/** Lencana merah berangka; tidak tampil bila 0. */
export function BadgeMerah({ jumlah, label }: { jumlah: number; label?: string }) {
  const teks = formatBadge(jumlah);
  if (!teks) return null;
  return (
    <span
      className="admin-badge-merah"
      role="status"
      aria-label={label ?? `${jumlah} perlu ditangani`}
    >
      {teks}
    </span>
  );
}
