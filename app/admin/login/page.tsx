"use client";
import { useState } from "react";

// Tujuan kembali setelah login: hanya path internal /admin (boleh query).
// URL eksternal / protocol-relative ditolak. Aturan sama dengan
// safeAdminNext di lib/admin-auth.ts (file itu khusus server, jadi
// logika kecil ini diduplikasi di sisi client).
function tujuanAman(): string {
  // Di dalam aplikasi portal, tujuan bawaan adalah scope portal itu.
  const app = /^\/admin\/apps\/(utama|bendahara|layanan|marketplace|konten)\//.exec(window.location.pathname);
  const bawaan = app ? `/admin/apps/${app[1]}` : "/admin";
  try {
    const v = (new URLSearchParams(window.location.search).get("next") ?? "").trim();
    if (!v || v.length > 512 || /[\s\\]/.test(v)) return bawaan;
    if (!v.startsWith("/admin")) return bawaan;
    const rest = v.slice("/admin".length);
    if (rest !== "" && !rest.startsWith("/") && !rest.startsWith("?") && !rest.startsWith("#"))
      return bawaan;
    if (rest.startsWith("//")) return bawaan;
    const pathOnly = v.split(/[?#]/)[0];
    if (pathOnly === "/admin/login" || pathOnly === "/admin/atur-password") return bawaan;
    if (/^\/admin\/apps\/[^/]+\/(login|atur-password)$/.test(pathOnly)) return bawaan;
    return v;
  } catch { return bawaan; }
}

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
      if (res.ok && j?.ok) { window.location.href = tujuanAman(); return; }
      setErr(j?.error ?? "Email atau password salah.");
    } catch { setErr("Gagal menghubungi server. Coba lagi."); }
    setLoading(false);
  }

  const input: React.CSSProperties = {
    width: "100%", minHeight: 48, padding: "13px 14px", borderRadius: 12,
    border: "1px solid #d8d2c4", fontSize: 17.5, marginBottom: 12,
    boxSizing: "border-box", background: "#fff",
  };
  const label: React.CSSProperties = {
    display: "block", fontSize: 14.5, fontWeight: 700, color: "#1a2e1f", marginBottom: 6,
  };
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "#f5f0e8", fontFamily: "'Inter','DM Sans',system-ui,sans-serif", padding: 24 }}>
      <form onSubmit={masuk} style={{ width: "100%", maxWidth: 400, background: "#fff", borderRadius: 24,
        padding: "40px 36px", boxShadow: "0 20px 50px rgba(26,46,31,.12)", color: "#1a2e1f" }}>
        <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: ".2em", color: "#2d5a40", marginBottom: 12 }}>
          PANEL ADMIN CIBURIAL
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 27.5, fontWeight: 900 }}>Masuk Admin</h1>
        <p style={{ margin: "0 0 24px", fontSize: 15.5, lineHeight: 1.7, color: "#4a5a4e" }}>
          Hanya untuk pengelola resmi Ciburial.
        </p>
        <label style={label} htmlFor="admin-email">Email admin</label>
        <input id="admin-email" style={input} type="email" required autoComplete="username"
          placeholder="nama@contoh.id"
          value={email} onChange={(e) => setEmail(e.target.value)} />
        <label style={label} htmlFor="admin-password">Kata sandi</label>
        <input id="admin-password" style={input} type="password" required autoComplete="current-password"
          placeholder="Kata sandi"
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {err && <p role="alert" style={{ color: "#8B2020", fontSize: 14.5, fontWeight: 700, margin: "4px 0 12px" }}>{err}</p>}
        <button type="submit" disabled={loading} style={{ width: "100%", minHeight: 48, padding: "14px", border: 0,
          borderRadius: 12, background: "#2d5a40", color: "#fff", fontSize: 16.5, fontWeight: 800,
          cursor: loading ? "wait" : "pointer" }}>
          {loading ? "Memeriksa…" : "Masuk"}
        </button>
      </form>
    </main>
  );
}
