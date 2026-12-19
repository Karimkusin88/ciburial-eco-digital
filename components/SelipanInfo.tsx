"use client";
// Selipan info online di bawah halaman layanan: judul + ringkasan
// pendek dari RSS media terpercaya, diperbarui otomatis dari server.
// Dimuat malas saat mendekati layar supaya performa halaman utama
// tidak terbebani; bila kosong/gagal, selipan tidak tampil.
import { useEffect, useRef, useState } from "react";

interface Info {
  judul: string;
  ringkasan: string;
  tautan: string;
  sumber: string;
  terbit: number;
}

function waktuTerbit(epoch: number): string {
  if (!epoch) return "";
  const menit = Math.floor((Date.now() - epoch) / 60000);
  if (menit < 1) return "baru saja";
  if (menit < 60) return `${menit} menit lalu`;
  const jam = Math.floor(menit / 60);
  if (jam < 24) return `${jam} jam lalu`;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta",
  }).format(epoch);
}

export default function SelipanInfo({ topik, judul }: { topik: string; judul: string }) {
  const [info, setInfo] = useState<Info[] | null>(null);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let selesai = false;
    const muat = () => {
      if (selesai) return;
      selesai = true;
      fetch(`/api/info-layanan?topik=${encodeURIComponent(topik)}`)
        .then((r) => r.json())
        .then((d) => setInfo(Array.isArray(d?.info) ? d.info : []))
        .catch(() => setInfo([]));
    };
    const pengamat = new IntersectionObserver(
      (entri) => { if (entri.some((e) => e.isIntersecting)) { pengamat.disconnect(); muat(); } },
      { rootMargin: "400px" },
    );
    pengamat.observe(el);
    return () => pengamat.disconnect();
  }, [topik]);

  if (info !== null && info.length === 0) return null;

  return (
    <section ref={ref} aria-label={judul} style={{ margin: "36px 0 8px", textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <h2 className="fnt" style={{ margin: 0, fontSize: 23.5, fontWeight: 560, color: "var(--warna-utama)" }}>{judul}</h2>
        <span style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: ".05em", textTransform: "uppercase", color: "var(--warna-teks-samar)" }}>
          Dari ANTARA, Republika, dan Detik
        </span>
      </div>
      <div style={{ display: "grid", gap: 12 }}>
        {(info ?? [null, null, null]).map((b, i) =>
          b ? (
            <a
              key={b.tautan}
              href={b.tautan}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "block", padding: "16px 18px", borderRadius: 18,
                background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)",
                textDecoration: "none", color: "inherit",
              }}
            >
              <div style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 12.5, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", marginBottom: 6 }}>
                <span style={{ color: "var(--warna-aksen)" }}>{b.sumber}</span>
                <span style={{ color: "var(--warna-teks-samar)", fontWeight: 600, letterSpacing: 0, textTransform: "none" }}>{waktuTerbit(b.terbit)}</span>
              </div>
              <div style={{ fontSize: 17.5, fontWeight: 700, lineHeight: 1.4, color: "var(--warna-teks)" }}>{b.judul}</div>
              {b.ringkasan && (
                <p style={{ margin: "6px 0 0", fontSize: 15, lineHeight: 1.55, color: "var(--warna-teks-lembut)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                  {b.ringkasan}
                </p>
              )}
              <span style={{ display: "inline-block", marginTop: 8, fontSize: 14.5, fontWeight: 700, color: "var(--warna-aksi)" }}>
                Baca di sumbernya →
              </span>
            </a>
          ) : (
            <div key={i} aria-hidden style={{ height: 118, borderRadius: 18, background: "var(--warna-permukaan-lembut)", opacity: 0.55 }} />
          ),
        )}
      </div>
    </section>
  );
}
