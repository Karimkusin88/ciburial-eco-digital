"use client";
import SelipanInfo from "@/components/SelipanInfo";
import { useState, useCallback } from "react";
import { KioskStyles } from "@/components/learning-hub/KioskStyles";
import { Dashboard } from "@/components/learning-hub/Dashboard";

// Learning Hub terbuka untuk umum atas arahan Ubay 15 Des 2026:
// tanpa login, tanpa tap NFC. Hanya akses belajar publik;
// data warga tetap terkunci di server.
const TAMU = { id: "tamu", nama: "Tamu", kk_id: "", saldo_poin: 0, tipe: "external" as const };

export default function LearningHubPage() {
  const [toast, setToast] = useState({ msg: "", ok: true });
  const showToast = useCallback((msg: string, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast({ msg: "", ok: true }), 4000);
  }, []);
  return (
    <div className="lh-page">
      <KioskStyles />
      {toast.msg && (
        <div style={{
          position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
          background: toast.ok ? "var(--warna-utama-pekat)" : "var(--warna-bahaya)",
          color: "#fff", padding: "12px 28px", borderRadius: 12, zIndex: 9999,
          fontSize: 13, fontWeight: 600, letterSpacing: ".02em",
          animation: "fadeInUp 0.3s ease", maxWidth: "90vw", textAlign: "center",
          boxShadow: "var(--bayangan-angkat)",
        }}>{toast.msg}</div>
      )}
      <Dashboard user={TAMU} onLogout={() => {}} showToast={showToast} />
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 clamp(16px, 4vw, 20px) 48px" }}>
        <SelipanInfo topik="ruang-belajar" judul="Info Belajar & Pendidikan" />
      </div>
    </div>
  );
}
