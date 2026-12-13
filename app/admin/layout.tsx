// Panel admin sementara ditutup selama pemindahan ke server.
// Halaman-halaman admin lama membaca/menulis tabel warga langsung dari
// browser; sejak RLS dikunci jalur itu tidak aman dan tidak berfungsi.
// Layout ini sengaja TIDAK me-render children, jadi tidak ada query
// tabel warga yang jalan dari browser. Panel dibuka lagi setelah
// autentikasi admin server-side (Supabase Auth) + API admin siap.
import type { ReactNode } from "react";

export default function AdminLayout({ children: _children }: { children: ReactNode }) {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f5f0e8",
        fontFamily: "'Inter','DM Sans',system-ui,sans-serif",
        padding: 24,
      }}
    >
      <div
        style={{
          maxWidth: 520,
          background: "#ffffff",
          borderRadius: 24,
          padding: "40px 36px",
          textAlign: "center",
          boxShadow: "0 20px 50px rgba(26,46,31,.12)",
          color: "#1a2e1f",
        }}
      >
        <div style={{ fontSize: 11, fontWeight: 900, letterSpacing: ".2em", color: "#2d5a40", marginBottom: 12 }}>
          PANEL ADMIN CIBURIAL
        </div>
        <h1 style={{ margin: "0 0 14px", fontSize: 26, fontWeight: 900 }}>
          Sedang Dipindahkan ke Server
        </h1>
        <p style={{ margin: "0 0 14px", fontSize: 15, lineHeight: 1.75, color: "#4a5a4e" }}>
          Demi keamanan data warga, panel admin kami tutup sementara selama
          aksesnya dipindahkan ke server dengan akun admin yang benar.
          Data warga tidak hilang — hanya pintunya yang sedang diganti.
        </p>
        <p style={{ margin: "0 0 28px", fontSize: 14, lineHeight: 1.75, color: "#4a5a4e" }}>
          Layanan warga (voting, posyandu, ronda, zakat) tetap berjalan
          seperti biasa lewat kartu NFC.
        </p>
        <a
          href="/"
          style={{
            display: "inline-block",
            padding: "14px 28px",
            borderRadius: 12,
            background: "#2d5a40",
            color: "#ffffff",
            fontWeight: 800,
            fontSize: 14,
            textDecoration: "none",
          }}
        >
          Kembali ke Beranda
        </a>
      </div>
    </main>
  );
}
