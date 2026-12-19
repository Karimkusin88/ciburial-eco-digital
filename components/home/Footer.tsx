"use client";
import { BookOpen, FileText, Image as ImageIcon, Newspaper, Info, Bot } from "@/components/ui/IkonTangan";
import { useBahasa, t as teks } from "@/lib/bahasa";

interface FooterProps {
  onNavigate?: (t: never) => void;
}

// Token ukuran biar konsisten di semua kolom
const HEADING_SIZE = 10;     // h4 semua kolom
const BODY_SIZE = 10;        // p / a / button semua kolom
const MUTED_COLOR = "var(--warna-teks-lembut)";
const HOVER_COLOR = "var(--warna-utama)";
const ICON_SIZE = 13;

export default function Footer(_props: FooterProps = {}) {
  const [bahasa] = useBahasa();
  return (
    <footer style={{ background: "var(--warna-permukaan)", borderTop: "1px solid var(--warna-garis)" }}>
      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "clamp(20px, 5vw, 40px) clamp(12px, 3vw, 24px) clamp(16px, 4vw, 32px)", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 140px),1fr))", gap: "clamp(12px, 3vw, 24px)" }}>
        {/* Brand */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo-ciburial.svg" alt="" width={30} height={30} aria-hidden="true" style={{ display: "block", flexShrink: 0 }} />
            <div>
              <div className="fnt" style={{ fontSize: 21, fontWeight: 600, color: "var(--warna-utama)", letterSpacing: "-.02em", marginBottom: 2, lineHeight: 1 }}>Karang Taruna</div>
              <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: ".15em", textTransform: "uppercase", color: "var(--warna-tanah)" }}>Ciburial</div>
              <div style={{ fontSize: 10, lineHeight: 1.5, color: MUTED_COLOR, marginTop: 8 }}>{teks(bahasa, "Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut.", "Kampung Ciburial RW 08, Hanjuang Village, Bungbulang, Garut.")}</div>
            </div>
          </div>
        </div>

        {/* Lokasi */}
        <div>
          <h4 style={{ fontSize: HEADING_SIZE, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--warna-utama-sedang)", marginBottom: 10, margin: "0 0 10px 0" }}>{teks(bahasa, "Lokasi", "Location")}</h4>
          <p style={{ fontSize: BODY_SIZE, lineHeight: 1.7, color: MUTED_COLOR, margin: 0 }}>
            Kp Ciburial<br />
            Desa Hanjuang, Kec. Bungbulang<br />
            Kab. Garut 44165
          </p>
        </div>

        {/* Navigasi */}
        <div>
          <h4 style={{ fontSize: HEADING_SIZE, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--warna-utama-sedang)", marginBottom: 10, margin: "0 0 10px 0" }}>{teks(bahasa, "Navigasi", "Navigation")}</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            {[
              { href: "/tentang", id: "Tentang Ciburial", en: "About Ciburial", icon: <Info size={ICON_SIZE} strokeWidth={1.5} /> },
              { href: "/galeri", id: "Galeri", en: "Gallery", icon: <ImageIcon size={ICON_SIZE} strokeWidth={1.5} /> },
              { href: "/proposal", id: "Proposal", en: "Proposal", icon: <FileText size={ICON_SIZE} strokeWidth={1.5} /> },
              { href: "/info-harian", id: "Info", en: "Info", icon: <Newspaper size={ICON_SIZE} strokeWidth={1.5} /> },
              { href: "/learning-hub", id: "Ruang Belajar", en: "Learning Space", icon: <BookOpen size={ICON_SIZE} strokeWidth={1.5} /> },
              { href: "/layanan", id: "Layanan", en: "Services", icon: null },
              { href: "/marketplace", id: "Marketplace", en: "Marketplace", icon: null },
              { href: "/transparansi", id: "Transparansi", en: "Transparency", icon: null },
              { href: "/ai", id: "Ciburial AI", en: "Ciburial AI", icon: <Bot size={ICON_SIZE} strokeWidth={1.5} /> },
            ].map((item) => (
              <a key={item.href} href={item.href}
                style={{ display: "flex", alignItems: "center", gap: 6, fontSize: BODY_SIZE, fontWeight: 600, color: MUTED_COLOR, textDecoration: "none", transition: "color .2s", lineHeight: 1.2 }}
                onMouseEnter={e => (e.currentTarget.style.color = HOVER_COLOR)}
                onMouseLeave={e => (e.currentTarget.style.color = MUTED_COLOR)}
              >
                {item.icon} {teks(bahasa, item.id, item.en)}
              </a>
            ))}
            <a
              href="/#dukung-ciburial"
              onClick={e => {
                if (window.location.pathname === "/") {
                  e.preventDefault();
                  document.getElementById("dukung-ciburial")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
              style={{ fontSize: BODY_SIZE, fontWeight: 700, color: "var(--warna-utama-sedang)", textDecoration: "none", transition: "color .2s", lineHeight: 1.2 }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--warna-aksi)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--warna-utama-sedang)")}
            >
              {teks(bahasa, "Dukung Ciburial", "Support Ciburial")}
            </a>
          </div>
        </div>

        {/* Kontak */}
        <div>
          <h4 style={{ fontSize: HEADING_SIZE, fontWeight: 700, letterSpacing: ".12em", textTransform: "uppercase", color: "var(--warna-utama-sedang)", marginBottom: 10, margin: "0 0 10px 0" }}>{teks(bahasa, "Kontak", "Contact")}</h4>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {["halo@ciburial.org", "info@ciburial.org"].map(e => (
              <a
                key={e}
                href={`mailto:${e}`}
                style={{ fontSize: BODY_SIZE, fontWeight: 500, color: MUTED_COLOR, textDecoration: "none", transition: "color .2s", wordBreak: "break-all", lineHeight: 1.4 }}
                onMouseEnter={ev => (ev.currentTarget.style.color = HOVER_COLOR)}
                onMouseLeave={ev => (ev.currentTarget.style.color = MUTED_COLOR)}
              >
                {e}
              </a>
            ))}
            
            <a
              href="https://wa.me/6285520934340"
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: "flex", alignItems: "center", gap: 6, fontSize: BODY_SIZE, fontWeight: 500, color: "var(--warna-aksi-gelap)", textDecoration: "none", transition: "color .2s", marginTop: 4 }}
              onMouseEnter={ev => (ev.currentTarget.style.color = "var(--warna-aksi)")}
              onMouseLeave={ev => (ev.currentTarget.style.color = "var(--warna-aksi-gelap)")}
            >
              <svg style={{ width: 14, height: 14 }} viewBox="0 0 24 24" fill="currentColor">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
              </svg>
              0855-2093-4340
            </a>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div style={{ borderTop: "1px solid var(--warna-garis)", padding: "clamp(12px, 3vw, 20px) clamp(12px, 3vw, 24px)", maxWidth: 1320, margin: "0 auto", textAlign: "center" }}>
        <p style={{ fontSize: 10, fontWeight: 600, color: "var(--warna-teks-samar)", letterSpacing: ".06em", textTransform: "uppercase", margin: 0, lineHeight: 1.4 }}>
          © {new Date().getFullYear()} Karang Taruna Ciburial
        </p>
      </div>
    </footer>
  );
}
