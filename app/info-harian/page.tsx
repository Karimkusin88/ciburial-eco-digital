import { metadataHalaman } from "@/lib/seo";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { Newspaper } from "@/components/ui/IkonTangan";
import { ambilBerita, type Berita } from "@/lib/berita";

// Berita — judul dan ringkasan pendek dari RSS ANTARA, Republika,
// dan Detik; membaca selengkapnya di situs sumbernya.
export const metadata = metadataHalaman({
  path: "/info-harian",
  title: "Berita Ciburial Garut dan Sekitarnya",
  description: "Berita terkini dari ANTARA, Republika, dan Detik untuk warga Kampung Ciburial, Garut, dengan tautan ke sumber aslinya.",
  titleEn: "Ciburial Garut News",
  descriptionEn: "Latest news from ANTARA, Republika, and Detik for Kampung Ciburial, Garut residents, linked to the original sources.",
});

export const revalidate = 1800;

function waktuTerbit(epoch: number): string {
  if (!epoch) return "";
  const selisihMenit = Math.floor((Date.now() - epoch) / 60000);
  if (selisihMenit < 1) return "baru saja";
  if (selisihMenit < 60) return `${selisihMenit} menit lalu`;
  const jam = Math.floor(selisihMenit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
  }).format(epoch);
}

function KartuBerita({ b }: { b: Berita }) {
  return (
    <a
      href={b.tautan}
      target="_blank"
      rel="noopener noreferrer"
      className="kartu-tenang"
      style={{
        display: "flex", flexDirection: "column", overflow: "hidden",
        textDecoration: "none", color: "inherit",
      }}
    >
      {b.gambar && (
        // Gambar dari situs sumber berita; img biasa agar tidak perlu
        // mendaftarkan tiap domain media ke next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={b.gambar}
          alt={`Foto berita: ${b.judul}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          style={{ width: "100%", aspectRatio: "16 / 9", objectFit: "cover", display: "block", background: "var(--warna-permukaan-lembut)" }}
        />
      )}
      <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", gap: 8, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase" }}>
          <span style={{ color: "var(--warna-aksen)" }}>{b.sumber}</span>
          <span style={{ color: "var(--warna-teks-samar)", fontWeight: 600, letterSpacing: 0, textTransform: "none" }}>
            {waktuTerbit(b.terbit)}
          </span>
        </div>
        <h2 className="fnt" style={{ margin: 0, fontSize: 20.5, fontWeight: 560, lineHeight: 1.3, color: "var(--warna-utama)" }}>
          {b.judul}
        </h2>
        {b.ringkasan && (
          <p style={{ margin: 0, fontSize: 15.5, lineHeight: 1.65, color: "var(--warna-teks-lembut)", flex: 1 }}>
            {b.ringkasan}
          </p>
        )}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 14.5, fontWeight: 700, color: "var(--warna-aksi)" }}>
          Baca di {b.sumber} <ArrowUpRight size={16.5} />
        </span>
      </div>
    </a>
  );
}

export default async function BeritaPage() {
  const berita = await ambilBerita();

  return (
    <div className="latar-terrazzo" style={{ minHeight: "100vh" }}>
      <header style={{
        borderBottom: "1px solid var(--warna-garis)",
        padding: "10px clamp(16px, 4vw, 20px)", position: "sticky", top: 0, zIndex: 10,
        display: "flex", alignItems: "center", gap: 12,
        background: "var(--warna-latar)",
      }}>
        <a href="/" style={{ color: "var(--warna-teks-lembut)", textDecoration: "none", fontSize: 14.5, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, minHeight: 44 }}>
          <ArrowLeft size={16.5} /> Beranda
        </a>
        <div style={{ fontWeight: 800, fontSize: 17.5, color: "var(--warna-utama)" }}>Berita</div>
      </header>

      <main style={{ maxWidth: 1080, margin: "0 auto", padding: "clamp(24px, 5vw, 40px) clamp(16px, 4vw, 20px) 72px" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{
            width: 64, height: 64, margin: "0 auto 14px", background: "#F7EEDD",
            borderRadius: "55% 45% 64% 36% / 42% 58% 42% 58%", transform: "rotate(-2deg)",
            display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-aksi)",
          }}>
            <Newspaper size={39.5} />
          </div>
          <h1 className="fnt" style={{ margin: 0, fontSize: "calc(clamp(30px,6vw,44px) + 1.5px)", fontWeight: 560, color: "var(--warna-utama)", letterSpacing: "-.02em", lineHeight: 1.1 }}>
            Berita
          </h1>
        </div>

        {berita.length === 0 ? (
          <p role="alert" style={{ textAlign: "center", color: "var(--warna-teks-lembut)", fontSize: 15.5, fontWeight: 600 }}>
            Berita belum bisa dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(min(320px, 100%), 1fr))",
            gap: 16,
          }}>
            {berita.map((b) => (
              <KartuBerita key={b.tautan} b={b} />
            ))}
          </div>
        )}

        <p style={{ textAlign: "center", margin: "32px 0 0", fontSize: 13.5, color: "var(--warna-teks-samar)" }}>
          Judul dan ringkasan dari ANTARA, Republika, dan Detik. Isi selengkapnya di situs sumbernya.
        </p>
      </main>
    </div>
  );
}
