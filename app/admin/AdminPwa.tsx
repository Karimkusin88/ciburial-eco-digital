"use client";
// PWA Admin Ciburial: lima aplikasi portal terpisah, scope sibling
// /admin/apps/<portal>/. Worker tiap portal hanya mengendalikan
// scope-nya sendiri. Worker lama scope /admin dibersihkan agar tidak
// menghalangi pemasangan aplikasi baru.
import { useEffect, useState } from "react";
import type { AdminRole } from "@/lib/admin-portal";
import { hrefDalamPortal, portalDariPath, scopePortal, swPortalUrl } from "@/lib/admin-pwa";

interface PromptPasang extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let promptTersimpan: PromptPasang | null = null;

/** Hapus registrasi worker lama scope persis /admin (bukan portal). */
async function bersihkanWorkerLama() {
  if (!("serviceWorker" in navigator)) return;
  try {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter((r) => {
          try { return new URL(r.scope).pathname === "/admin"; } catch { return false; }
        })
        .map((r) => r.unregister())
    );
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith("admin-ciburial-ikon")).map((k) => caches.delete(k))
      );
    }
  } catch { /* pembersihan dicoba lagi kunjungan berikutnya */ }
}

export function RegistrasiAdminPwa({ portal }: { portal?: AdminRole | null }) {
  useEffect(() => {
    const appPortal = portal ?? portalDariPath(window.location.pathname);
    void (async () => {
      await bersihkanWorkerLama();
      if (appPortal && "serviceWorker" in navigator) {
        await navigator.serviceWorker
          .register(swPortalUrl(appPortal), { scope: scopePortal(appPortal) })
          .catch(() => undefined);
      }
    })();
    const tangkap = (e: Event) => {
      e.preventDefault();
      promptTersimpan = e as PromptPasang;
      window.dispatchEvent(new Event("admin-pwa-siap-pasang"));
    };
    window.addEventListener("beforeinstallprompt", tangkap);

    // Penjaga tautan: klik tautan admin existing dari dalam aplikasi
    // portal ditulis ulang ke scope portal ini, supaya navigasi tidak
    // keluar aplikasi (standalone) ke bilah browser. Tautan pasang
    // portal lain dan tautan publik dibiarkan.
    const jagaKlik = (e: MouseEvent) => {
      const kini = portalDariPath(window.location.pathname);
      if (!kini || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as HTMLElement | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const tujuan = new URL(a.href, window.location.href);
      if (tujuan.origin !== window.location.origin) return;
      if (!tujuan.pathname.startsWith("/admin")) return;
      if (tujuan.pathname.startsWith("/admin/apps/")) return;
      e.preventDefault();
      window.location.href = hrefDalamPortal(tujuan.pathname + tujuan.search + tujuan.hash, kini);
    };
    document.addEventListener("click", jagaKlik, true);
    return () => {
      window.removeEventListener("beforeinstallprompt", tangkap);
      document.removeEventListener("click", jagaKlik, true);
    };
  }, [portal]);
  return null;
}

export function TombolPasangAdmin({ nama = "Admin Ciburial" }: { nama?: string }) {
  const [siap, setSiap] = useState(false);
  const [terpasang, setTerpasang] = useState(false);
  const [petunjuk, setPetunjuk] = useState(false);

  useEffect(() => {
    const cek = () => {
      setSiap(Boolean(promptTersimpan));
      setTerpasang(
        window.matchMedia("(display-mode: standalone)").matches ||
          // iOS Safari
          (navigator as unknown as { standalone?: boolean }).standalone === true
      );
    };
    cek();
    window.addEventListener("admin-pwa-siap-pasang", cek);
    window.addEventListener("appinstalled", cek);
    return () => {
      window.removeEventListener("admin-pwa-siap-pasang", cek);
      window.removeEventListener("appinstalled", cek);
    };
  }, []);

  if (terpasang) return null;

  async function pasang() {
    if (promptTersimpan) {
      await promptTersimpan.prompt();
      const hasil = await promptTersimpan.userChoice.catch(() => null);
      if (hasil?.outcome === "accepted") setTerpasang(true);
      promptTersimpan = null;
      setSiap(false);
    } else {
      setPetunjuk((v) => !v);
    }
  }

  return (
    <span style={{ display: "inline-flex", flexDirection: "column", gap: 8 }}>
      <button
        type="button"
        onClick={pasang}
        className="admin-nav-btn"
        aria-expanded={petunjuk}
      >
        Pasang {nama}
      </button>
      {petunjuk && !siap && (
        <span
          role="note"
          style={{
            maxWidth: 340, fontSize: 14.5, lineHeight: 1.6,
            color: "var(--warna-teks-lembut)",
          }}
        >
          Android/Chrome: menu titik tiga → <strong>Pasang aplikasi</strong> atau
          <strong> Tambahkan ke layar utama</strong>. iPhone/Safari: tombol Bagikan →
          <strong> Tambahkan ke Layar Utama</strong>. Bila tombol pasang tidak muncul
          dan aplikasi admin lama masih ada di layar utama, hapus dulu aplikasi
          lama itu, lalu buka halaman ini lagi.
        </span>
      )}
    </span>
  );
}
