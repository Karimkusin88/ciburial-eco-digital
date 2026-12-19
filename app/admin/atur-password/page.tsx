"use client";
import { useEffect, useRef, useState } from "react";

// Halaman atur password dari tautan undangan/pemulihan Supabase Auth.
// Hanya tautan bertipe invite/recovery yang diterima; access_token
// dibaca dari hash URL, disimpan hanya di memori halaman ini (tidak
// localStorage, tidak ditampilkan), hash langsung dibersihkan dari
// bilah alamat. Password diganti di server lewat /api/admin/atur-password,
// yang memeriksa ulang tipe tautan dan klaim tokennya.
export default function AturPasswordPage() {
  const tokenRef = useRef<string>("");
  const typeRef = useRef<string>("");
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
    const type = params.get("type") ?? "";
    if (token && (type === "invite" || type === "recovery")) {
      tokenRef.current = token;
      typeRef.current = type;
    } else {
      // Tanpa token, atau token bukan dari tautan undangan/pemulihan
      // (mis. sisa sesi login biasa): jangan tampilkan formulir.
      setTautanRusak(true);
    }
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
        body: JSON.stringify({ access_token: tokenRef.current, type: typeRef.current, password }),
      });
      const j = await res.json().catch(() => null);
      if (res.ok && j?.ok) { window.location.href = "/admin/login"; return; }
      if (res.status === 401) setTautanRusak(true);
      setErr(j?.error ?? "Gagal mengatur password. Coba lagi.");
    } catch { setErr("Gagal menghubungi server. Coba lagi."); }
    setLoading(false);
  }

  const input: React.CSSProperties = {
    width: "100%", minHeight: 48, padding: "13px 14px", borderRadius: 12,
    border: "1px solid var(--warna-garis)", fontSize: 16.5, marginBottom: 12,
    boxSizing: "border-box", background: "var(--warna-permukaan)",
    color: "var(--warna-teks)", fontFamily: "inherit",
  };
  return (
    <main style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: "var(--warna-latar)", padding: 24 }}>
      <div style={{ width: "100%", maxWidth: 400, background: "var(--warna-permukaan)",
        border: "1px solid var(--warna-garis)", borderRadius: "var(--radius-kartu)",
        padding: "36px 32px", boxShadow: "var(--bayangan-kartu)", color: "var(--warna-teks)" }}>
        <div style={{ fontSize: 13.5, fontWeight: 800, letterSpacing: ".08em", color: "var(--warna-utama-sedang)", marginBottom: 10 }}>
          PANEL ADMIN CIBURIAL
        </div>
        <h1 style={{ margin: "0 0 8px", fontSize: 25.5, fontWeight: 800, color: "var(--warna-utama)" }}>Atur password admin</h1>
        {!siap ? (
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.7, color: "var(--warna-teks-lembut)" }}>Memeriksa tautan undangan…</p>
        ) : tautanRusak ? (
          <>
            <p style={{ margin: "0 0 16px", fontSize: 15.5, lineHeight: 1.7, color: "var(--warna-teks-lembut)" }}>
              Tautan ini tidak bisa dipakai untuk mengatur password — mungkin sudah
              kedaluwarsa, sudah pernah dibuka, atau bukan tautan undangan.
              Minta undangan baru ke pengelola, lalu buka tautan terbarunya sekali saja.
            </p>
            <a href="/admin/login" style={{ fontSize: 15.5, fontWeight: 800, color: "var(--warna-aksi)", display: "inline-flex", alignItems: "center", minHeight: 44 }}>
              Ke halaman masuk admin
            </a>
          </>
        ) : (
          <>
            <p style={{ margin: "0 0 24px", fontSize: 15.5, lineHeight: 1.7, color: "var(--warna-teks-lembut)" }}>
              Buat password untuk akun adminmu, minimal 8 karakter. Setelah tersimpan,
              kamu akan diarahkan ke halaman masuk.
            </p>
            <form onSubmit={simpan}>
              <input style={input} type="password" required autoComplete="new-password"
                placeholder="Password baru" value={password}
                onChange={(e) => setPassword(e.target.value)} />
              <input style={input} type="password" required autoComplete="new-password"
                placeholder="Ulangi password baru" value={konfirmasi}
                onChange={(e) => setKonfirmasi(e.target.value)} />
              {err && <p role="alert" style={{ color: "var(--warna-bahaya)", fontSize: 14.5, fontWeight: 700, margin: "4px 0 12px" }}>{err}</p>}
              <button type="submit" disabled={loading} style={{ width: "100%", minHeight: 48, padding: "14px", border: 0,
                borderRadius: 12, background: "var(--warna-aksi)", color: "#FFFDF8", fontSize: 16.5, fontWeight: 800,
                cursor: loading ? "wait" : "pointer" }}>
                {loading ? "Menyimpan…" : "Simpan password"}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
