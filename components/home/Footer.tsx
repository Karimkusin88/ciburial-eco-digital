"use client";
import { useBahasa, t as teks } from "@/lib/bahasa";

interface FooterProps {
  onNavigate?: (t: never) => void;
}

const NAVIGASI = [
  { href: "/tentang", id: "Tentang Ciburial", en: "About Ciburial" },
  { href: "/layanan", id: "Layanan", en: "Services" },
  { href: "/galeri", id: "Galeri", en: "Gallery" },
  { href: "/marketplace", id: "Marketplace", en: "Marketplace" },
  { href: "/proposal", id: "Proposal", en: "Proposal" },
  { href: "/transparansi", id: "Transparansi", en: "Transparency" },
  { href: "/info-harian", id: "Info", en: "Info" },
  { href: "/ai", id: "Ciburial AI", en: "Ciburial AI" },
  { href: "/learning-hub", id: "Ruang Belajar", en: "Learning Space" },
];

export default function Footer(_props: FooterProps = {}) {
  const [bahasa] = useBahasa();

  return (
    <footer className="footer-ciburial">
      <div className="footer-ciburial-isi">
        <div className="footer-ciburial-brand">
          <div className="fnt footer-ciburial-nama">Ciburial</div>
          <div className="footer-ciburial-eco">Eco Digital</div>
          <p className="footer-ciburial-program">
            {teks(
              bahasa,
              "Program digital Karang Taruna Ciburial.",
              "A digital program of Karang Taruna Ciburial.",
            )}
          </p>
        </div>

        <div className="footer-ciburial-kontak">
          <h4>{teks(bahasa, "Kontak", "Contact")}</h4>
          <div className="footer-ciburial-kontak-grid">
            <a href="mailto:halo@ciburial.org">halo@ciburial.org</a>
            <a href="mailto:info@ciburial.org">info@ciburial.org</a>
            <a
              className="footer-ciburial-telepon"
              href="https://wa.me/6285520934340"
              target="_blank"
              rel="noopener noreferrer"
            >
              0855-2093-4340
            </a>
          </div>
        </div>

        <nav
          className="footer-ciburial-navigasi"
          aria-label={teks(bahasa, "Navigasi footer", "Footer navigation")}
        >
          <h4>{teks(bahasa, "Navigasi", "Navigation")}</h4>
          <div className="footer-ciburial-navigasi-grid">
            {NAVIGASI.map((item) => (
              <a key={item.href} href={item.href}>
                {teks(bahasa, item.id, item.en)}
              </a>
            ))}
            <a
              className="footer-ciburial-dukung"
              href="/#dukung-ciburial"
              onClick={(e) => {
                if (window.location.pathname === "/") {
                  e.preventDefault();
                  document
                    .getElementById("dukung-ciburial")
                    ?.scrollIntoView({ behavior: "smooth", block: "start" });
                }
              }}
            >
              {teks(bahasa, "Dukung Ciburial", "Support Ciburial")}
            </a>
          </div>
        </nav>
      </div>

      <div className="footer-ciburial-bawah">
        <p>© {new Date().getFullYear()} Karang Taruna Ciburial</p>
      </div>
    </footer>
  );
}
