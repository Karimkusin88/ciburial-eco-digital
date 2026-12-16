"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

// Palet pencarian baru diunduh saat pertama kali dibuka (tombol cari
// atau Ctrl+K), bukan ikut muatan awal setiap halaman.
const CommandPalette = dynamic(() => import("@/components/ui/CommandPalette"), { ssr: false });

export default function CommandPaletteWrapper() {
  const [muat, setMuat] = useState(false);

  useEffect(() => {
    if (muat) {
      // Palet baru terpasang dengan keadaan tertutup; picu buka sekali.
      const t = setTimeout(() => window.dispatchEvent(new Event("ciburial:open-palette")), 60);
      return () => clearTimeout(t);
    }
    const buka = () => setMuat(true);
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setMuat(true); }
    };
    window.addEventListener("ciburial:open-palette", buka);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("ciburial:open-palette", buka);
      window.removeEventListener("keydown", onKey);
    };
  }, [muat]);

  if (!muat) return null;
  return <CommandPalette />;
}
