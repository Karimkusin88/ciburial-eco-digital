"use client";
// PWA Admin Ciburial: registrasi satu service worker scope /admin +
// tombol Pasang. Manifest yang terpasang mengikuti halaman ini
// (umum di /admin, per portal di /admin/portal/<portal>).
import { useEffect, useState } from "react";

interface PromptPasang extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let promptTersimpan: PromptPasang | null = null;

export function RegistrasiAdminPwa() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/admin-sw.js", { scope: "/admin" })
        .catch(() => undefined);
    }
    const tangkap = (e: Event) => {
      e.preventDefault();
      promptTersimpan = e as PromptPasang;
      window.dispatchEvent(new Event("admin-pwa-siap-pasang"));
    };
    window.addEventListener("beforeinstallprompt", tangkap);
    return () => window.removeEventListener("beforeinstallprompt", tangkap);
  }, []);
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
            maxWidth: 320, fontSize: 13, lineHeight: 1.6,
            color: "var(--warna-teks-lembut)",
          }}
        >
          Android/Chrome: menu titik tiga → <strong>Pasang aplikasi</strong> atau
          <strong> Tambahkan ke layar utama</strong>. iPhone/Safari: tombol Bagikan →
          <strong> Tambahkan ke Layar Utama</strong>.
        </span>
      )}
    </span>
  );
}
