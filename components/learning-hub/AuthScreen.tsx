"use client";
import { useState, useRef } from "react";
import { 
  Smartphone, Mail, Lock, User, CheckCircle, XCircle, 
  ArrowLeft, LogIn, UserPlus, Sparkles, Home, Globe, 
  Scan, Info, AlertCircle, Leaf, PartyPopper
} from "lucide-react";

interface AuthUser { id: string; nama: string; kk_id: string; saldo_poin: number; nfc_id?: string; tipe: "warga" | "external" }
interface AuthProps { onLogin: (u: AuthUser) => void; showToast: (m: string, ok?: boolean) => void }

export function AuthScreen({ onLogin, showToast }: AuthProps) {
  const [mode, setMode] = useState<"landing" | "email-login" | "email-register">("landing");
  const [scanning, setScanning] = useState(false);
  const nfcRef = useRef<any>(null);

  // ── NFC untuk Warga Kampung ──
  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("NFC butuh Chrome Android ya", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      ndef.addEventListener("reading", async ({ serialNumber }: any) => {
        const uid = serialNumber.replace(/:/g, "").toUpperCase();
        stopNFC();
        try {
          const res = await fetch("/api/learning-hub/verifikasi", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nfc_id: uid }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data.ok) {
            onLogin({ ...data.user, nfc_id: uid } as AuthUser);
            showToast(`Wilujeng sumping, ${data.user.nama}!`);
          } else showToast(data.error || "Kartu tidak terdaftar di sistem desa!", false);
        } catch { showToast("Koneksi ke server gagal", false); }
      });
    } catch { showToast("Gagal aktifkan NFC", false); setScanning(false); }
  }

  function stopNFC() { try { nfcRef.current?.stop?.(); } catch {} setScanning(false); }

  // ── Email + Password DIMATIKAN ──
  // Password lama tersimpan polos dan dibandingkan di browser; jalur itu
  // ditutup demi keamanan sampai ada autentikasi server yang benar
  // (Supabase Auth). Warga tetap bisa masuk via e-KTP/NFC.

  // ── Email dinonaktifkan: pesan jujur, tanpa form password ──
  if (mode === "email-login" || mode === "email-register") return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "80vh", padding: "clamp(20px, 4vw, 32px) 20px", position: "relative", zIndex: 1 }}>
      <div className="lh-card" style={{ padding: "clamp(24px, 5vw, 40px) clamp(20px, 4vw, 36px)", maxWidth: 420, width: "100%", textAlign: "center", animation: "fadeInUp .5s ease both" }}>
        <div style={{ color: "var(--fo)", marginBottom: 12, display: "flex", justifyContent: "center" }}><Lock size={44} /></div>
        <h2 className="fnt" style={{ fontSize: 24, fontWeight: 600, color: "var(--fo)", marginBottom: 10 }}>Login Email Sedang Ditutup</h2>
        <p style={{ fontSize: 14, color: "var(--tm)", lineHeight: 1.7 }}>
          Demi keamanan, masuk dengan email dan password kami matikan sementara
          sampai sistem akun yang aman siap. Warga Ciburial tetap bisa masuk
          dengan menempelkan e-KTP. Pengguna umum, mohon tunggu kabar berikutnya
          dari pengelola Learning Hub.
        </p>
        <button onClick={() => setMode("landing")} className="lh-btn lh-btn-primary" style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 8, margin: "24px auto 0", padding: "12px 28px" }}><ArrowLeft size={16}/> Kembali</button>
      </div>
    </div>
  );

  // ── Landing — Pilih metode ──
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "100vh", padding: "clamp(24px, 5vw, 40px) 20px", position: "relative", zIndex: 1 }}>
      {/* Hero */}
      <div style={{ textAlign: "center", marginBottom: 40, animation: "fadeInUp .6s ease both" }}>
        <div className="lh-badge lh-badge-green" style={{ marginBottom: 16 }}>
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--gt)", display: "inline-block" }} />
          Platform Pembelajaran Ciburial
        </div>
        <h1 className="fnt lh-hero-title" style={{ fontSize: "clamp(40px,8vw,64px)", fontWeight: 300, letterSpacing: "-.03em", color: "var(--fo)", lineHeight: 1.1, marginBottom: 12 }}>
          Learning Hub
        </h1>
        <p style={{ fontSize: "clamp(14px,2vw,17px)", color: "var(--tm)", maxWidth: 480, margin: "0 auto", lineHeight: 1.7 }}>
          Akses E-Perpustakaan, Lab Komputer, Video Pelatihan, dan materi digital lainnya untuk memajukan Ciburial.
        </p>
      </div>

      {/* Two-column auth */}
      <div className="lh-auth-split" style={{ display: "flex", gap: 48, alignItems: "stretch", maxWidth: 800, width: "100%", animation: "fadeInUp .6s ease .15s both" }}>

        {/* Warga Ciburial — NFC */}
        <div className="lh-card" style={{ flex: 1, padding: "clamp(24px, 5vw, 36px) clamp(20px, 4vw, 28px)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div className="lh-badge lh-badge-green" style={{ display: "flex", alignItems: "center", gap: 6 }}><Home size={14}/> Warga Ciburial</div>
          <h3 className="fnt" style={{ fontSize: 22, fontWeight: 600, color: "var(--fo)" }}>Masuk via e-KTP</h3>
          <p style={{ fontSize: 13, color: "var(--tm)", lineHeight: 1.6, maxWidth: 260 }}>
            Tempel kartu e-KTP di HP untuk login langsung — khusus warga Kampung Ciburial.
          </p>

          <div style={{ position: "relative", margin: "8px 0" }}>
            {scanning && <>
              <div style={{ position: "absolute", inset: -8, borderRadius: "50%", border: "2px solid rgba(47,143,78,.4)", animation: "pulse-ring 2.2s ease-out infinite" }} />
              <div style={{ position: "absolute", inset: -8, borderRadius: "50%", border: "1px solid rgba(47,143,78,.2)", animation: "pulse-ring2 2.2s ease-out infinite .5s" }} />
            </>}
            <button onClick={scanning ? stopNFC : startNFC} className={`nfc-circle ${scanning ? "scanning" : ""}`}>
              <div style={{ color: scanning ? "#2F8F4E" : "var(--tm)", transition: "color .4s" }}>
                <Scan size={44} strokeWidth={1.3} />
              </div>
              <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".1em", color: scanning ? "#2F8F4E" : "var(--tm)" }}>
                {scanning ? "SCANNING..." : "TAP e-KTP"}
              </span>
            </button>
          </div>

          <div style={{ fontSize: 10, color: "var(--tm)", opacity: .6, display: "flex", alignItems: "center", gap: 4 }}><Info size={10}/> Chrome Android · NFC aktif</div>
        </div>

        {/* Divider */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
          <div style={{ width: 1, flex: 1, background: "linear-gradient(to bottom, transparent, var(--bo), transparent)" }} />
          <span style={{ fontSize: 12, color: "var(--tm)", fontWeight: 600, padding: "6px 12px", background: "var(--cr)", borderRadius: 8 }}>atau</span>
          <div style={{ width: 1, flex: 1, background: "linear-gradient(to bottom, transparent, var(--bo), transparent)" }} />
        </div>

        {/* User Luar — Email */}
        <div className="lh-card" style={{ flex: 1, padding: "clamp(24px, 5vw, 36px) clamp(20px, 4vw, 28px)", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
          <div className="lh-badge lh-badge-gold" style={{ display: "flex", alignItems: "center", gap: 6 }}><Globe size={14}/> Pengguna Umum</div>
          <h3 className="fnt" style={{ fontSize: 22, fontWeight: 600, color: "var(--fo)" }}>Login / Daftar</h3>
          <p style={{ fontSize: 13, color: "var(--tm)", lineHeight: 1.6, maxWidth: 260 }}>
            Gunakan email dan password untuk mengakses materi pembelajaran digital.
          </p>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, width: "100%", marginTop: 4 }}>
            <button onClick={() => setMode("email-login")} className="lh-btn lh-btn-primary" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <Mail size={18} /> Login dengan Email
            </button>
            <button onClick={() => setMode("email-register")} className="lh-btn lh-btn-outline" style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <UserPlus size={18} /> Buat Akun Baru
            </button>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div style={{ marginTop: 48, textAlign: "center", animation: "fadeInUp .6s ease .3s both" }}>
        <div style={{ fontSize: 10, color: "var(--tm)", opacity: .4, letterSpacing: ".12em", fontWeight: 600 }}>CIBURIAL ECO-DIGITAL VILLAGE · LEARNING HUB</div>
      </div>
    </div>
  );
}
