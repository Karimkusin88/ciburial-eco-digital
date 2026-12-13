"use client";
import { useEffect, useRef, useState } from "react";

// Halaman atur password dari undangan Supabase Auth.
// access_token dibaca dari hash URL, disimpan hanya di memori halaman ini
// (tidak localStorage, tidak ditampilkan), hash langsung dibersihkan dari
// bilah alamat. Password diganti di server lewat /api/admin/atur-password.
export default function AturPasswordPage() {
  const tokenRef = useRef<string>("");
  const [siap, setSiap] = useState(false);
  const [tautanRusak, setTautanRusak] = useState(false);
  const [password, setPassword] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const token = params.get("access_token") ?? "";
    if (token) tokenRef.current = token;
    else setTautanRusak(true);
    // Bersihkan token dari bilah alamat/history tampilan.
    window.history.replaceState(null, "", window.location.pathname);
    setSiap(true);
  }, []);

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    if (password.length < 8) { setErr("Password minimal 8 karakter."); return; }
    if (password !== konfirmasi) { setErr("Konfirmasi password tidak sama."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/admin/atur-password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: tokenRef.current, password }),
      });
      const j = await res.json().catch(() => null);
      if (res.ok && j?.ok) { window.location.href = "/admin/login"; return; }
      if (res.status === 401) setTautanRusak(true);
      setErr(j?.error ?? "Gagal mengatur password. Coba lagi.");
    } catch { setErr("Gagal menghubungi server. Coba lagi."); }
    setLoading(false);
  }

  const input: React.CSSProperties = {
    width: "100%", padding: "13px 14px", borderRadius: 12, border: "1px solid #d8d2c4",
    fontSize: 15, marginBottom: 12, boxSizing: "border-box", background: "#fff",
  };
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#f5f0e8", fontFamily: "'Inter','DM Sans',system-ui,sans-serif", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 400, background: "#fff", borderRadius: 24,
        padding: "40px 36px", boxShadow: "0 20px 50px rgba(26,46,31,.12)", color: "#1a2e1f" }}>
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".2em", color: "#2d5a40", marginBottom: 12 }}>
          PANEL ADMIN CIBURIAL
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 900 }}>Atur Password Admin</h1>
        {!siap ? (
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.7, color: "#4a5a4e" }}>Memeriksa tautan undangan…</p>
        ) : tautanRusak ? (
          <>
            <p style={{ margin: "0 0 16px", fontSize: 14, lineHeight: 1.7, color: "#4a5a4e" }}>
              Tautan undangan tidak ditemukan, tidak valid, atau sudah kedaluwarsa.
              Minta undangan baru ke pengelola, lalu buka tautan terbarunya.
            </p>
            <a href="/admin/login" style={{ fontSize: 14, fontWeight: 800, color: "#2d5a40" }}>
              Ke halaman masuk admin
            </a>
          </>
        ) : (
          <>
            <p style={{ margin: "0 0 24px", fontSize: 14, lineHeight: 1.7, color: "#4a5a4e" }}>
              Buat password baru untuk akun admin Anda, minimal 8 karakter.
            </p>
            <form onSubmit={simpan}>
              <input style={input} type="password" required autoComplete="new-password"
                placeholder="Password baru" value={password}
                onChange={(e) => setPassword(e.target.value)} />
              <input style={input} type="password" required autoComplete="new-password"
                placeholder="Ulangi password baru" value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)} />
              {err && <p style={{ color: "#8B2020", fontSize: 13, fontWeight: 700, margin: "4px 0 12px" }}>{err}</p>}
              <button type="submit" disabled={loading} style={{ width: "100%", padding: "14px", border: 0,
                borderRadius: 12, background: "#2d5a40", color: "#fff", fontSize: 15, fontWeight: 800,
                cursor: loading ? "wait" : "pointer" }}>
                {loading ? "Menyimpan…" : "Simpan Password"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
