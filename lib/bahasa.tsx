"use client";
import { useEffect, useState } from "react";

/* Opsi bahasa Ciburial: prioritas utama Indonesia (bawaan),
   Inggris tinggal klik tombol ID | EN di header. Pilihan
   tersimpan di perangkat (localStorage), tanpa library i18n
   supaya muatan awal tetap ringan. Konten data warga
   (produk, kegiatan, transaksi) tetap apa adanya; yang
   diterjemahkan teks antarmuka utama. */

export type Bahasa = "id" | "en";

const KUNCI = "ciburial-bahasa";
const ACARA = "ciburial:bahasa";

export function useBahasa(): [Bahasa, (b: Bahasa) => void] {
  const [bahasa, setBahasa] = useState<Bahasa>("id");

  useEffect(() => {
    const baca = () => {
      try {
        const s = window.localStorage.getItem(KUNCI);
        const b = s === "en" ? "en" : "id";
        document.documentElement.lang = b;
        setBahasa(b);
      } catch { /* abaikan */ }
    };
    baca();
    window.addEventListener(ACARA, baca);
    window.addEventListener("storage", baca);
    return () => {
      window.removeEventListener(ACARA, baca);
      window.removeEventListener("storage", baca);
    };
  }, []);

  const ganti = (b: Bahasa) => {
    try { window.localStorage.setItem(KUNCI, b); } catch { /* abaikan */ }
    document.documentElement.lang = b;
    window.dispatchEvent(new Event(ACARA));
    setBahasa(b);
  };

  return [bahasa, ganti];
}

/** Pilih teks sesuai bahasa aktif. */
export function t(bahasa: Bahasa, id: string, en: string): string {
  return bahasa === "en" ? en : id;
}

/** Tombol bahasa ID | EN untuk header. */
export function TombolBahasa() {
  const [bahasa, ganti] = useBahasa();
  const gaya = (aktif: boolean): React.CSSProperties => ({
    padding: "5px 9px", fontSize: 11, fontWeight: 700, letterSpacing: ".04em",
    border: "none", borderRadius: 99, cursor: "pointer", lineHeight: 1,
    background: aktif ? "var(--warna-utama-pekat)" : "transparent",
    color: aktif ? "#FAF7F1" : "var(--warna-teks-lembut)",
    transition: "all .25s",
  });
  return (
    <div
      role="group"
      aria-label={t(bahasa, "Pilih bahasa", "Choose language")}
      style={{
        display: "flex", alignItems: "center", gap: 2, flexShrink: 0,
        border: "1px solid var(--warna-garis)", borderRadius: 99,
        padding: 2, background: "var(--cw)",
      }}
    >
      <button type="button" onClick={() => ganti("id")} aria-pressed={bahasa === "id"} style={gaya(bahasa === "id")}>ID</button>
      <button type="button" onClick={() => ganti("en")} aria-pressed={bahasa === "en"} style={gaya(bahasa === "en")}>EN</button>
    </div>
  );
}
