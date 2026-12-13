"use client";
import { useState } from "react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function masuk(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true); setErr("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const j = await res.json().catch(() => null);
      if (res.ok && j?.ok) { window.location.href = "/admin"; return; }
      setErr(j?.error ?? "Email atau password salah.");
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
      <form onSubmit={masuk} style={{ width: "100%", maxWidth: 400, background: "#fff", borderRadius: 24,
        padding: "40px 36px", boxShadow: "0 20px 50px rgba(26,46,31,.12)", color: "#1a2e1f" }}>
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".2em", color: "#2d5a40", marginBottom: 12 }}>
          PANEL ADMIN CIBURIAL
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 900 }}>Masuk Admin</h1>
        <p style={{ margin: "0 0 24px", fontSize: 14, lineHeight: 1.7, color: "#4a5a4e" }}>
          Hanya untuk pengelola resmi Ciburial.
        </p>
        <input style={input} type="email" required autoComplete="username" placeholder="Email admin"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <input style={input} type="password" required autoComplete="current-password" placeholder="Password"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p style={{ color: "#8B2020", fontSize: 13, fontWeight: 700, margin: "4px 0 12px" }}>{err}</p>}
        <button type="submit" disabled={loading} style={{ width: "100%", padding: "14px", border: 0,
          borderRadius: 12, background: "#2d5a40", color: "#fff", fontSize: 15, fontWeight: 800,
          cursor: loading ? "wait" : "pointer" }}>
          {loading ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
    </main>
  );
}
