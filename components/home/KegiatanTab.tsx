"use client";
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { Kegiatan } from "./types";
import { Image as ImageIcon, X, ChevronLeft, ChevronRight } from "@/components/ui/IkonTangan";
import { t as teks, useBahasa, type Bahasa } from "@/lib/bahasa";

/* Galeri sebagai arsip kampung: judul rata kiri satu sistem, satu foto
   unggulan besar, kartu foto penuh dengan judul menempel, kelompok per
   tahun. Deskripsi di kartu cukup ringkasan dua baris; cerita lengkapnya
   tampil di lightbox bersama tanggalnya. */

function fotoDari(k: Kegiatan): string[] {
  if (k.fotos && k.fotos.length) return k.fotos.filter(Boolean);
  return k.foto ? k.foto.split(",").map(s => s.trim()).filter(Boolean) : [];
}

function adalahVideo(url: string): boolean {
  const u = url.toLowerCase();
  return u.includes(".mp4") || u.includes(".webm");
}

function formatTanggal(tanggal: string, bahasa: Bahasa): string {
  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return tanggal;
  return d.toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function tahunDari(tanggal: string): string {
  const d = new Date(tanggal);
  return Number.isNaN(d.getTime()) ? "" : String(d.getFullYear());
}

/* ─── LIGHTBOX ─── */
interface LightboxProps {
  kegiatan: Kegiatan;
  fotos: string[];
  startIdx: number;
  bahasa: Bahasa;
  onClose: () => void;
}

function Lightbox({ kegiatan, fotos, startIdx, bahasa, onClose }: LightboxProps) {
  const [cur, setCur] = useState(startIdx);
  const sentuhX = useRef<number | null>(null);
  const geserTerakhir = useRef(0);
  const tanganiGeser = (xAkhir: number) => {
    if (sentuhX.current === null || fotos.length < 2) return;
    const dx = xAkhir - sentuhX.current;
    sentuhX.current = null;
    if (Math.abs(dx) < 40) return;
    const kini = Date.now();
    if (kini - geserTerakhir.current < 500) return;
    geserTerakhir.current = kini;
    if (dx < 0) next(); else prev();
  };

  const prev = useCallback(() => setCur(i => (i - 1 + fotos.length) % fotos.length), [fotos.length]);
  const next = useCallback(() => setCur(i => (i + 1) % fotos.length), [fotos.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, prev, next]);

  const url = fotos[cur];

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(10,24,17,0.94)",
        backdropFilter: "blur(12px)",
        display: "flex", flexDirection: "column",
        animation: "lbFadeIn .2s ease",
      }}
    >
      {/* Header */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          padding: "14px 18px 10px",
          display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12,
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--warna-aksi-terang)" }}>
            {formatTanggal(kegiatan.tanggal, bahasa)}
          </div>
          <div className="fnt" style={{ fontSize: "calc(clamp(19px,4.5vw,26px) + 0.5px)", fontWeight: 400, color: "#FAF7F1", lineHeight: 1.2, marginTop: 3 }}>
            {kegiatan.judul}
          </div>
        </div>
        <button
          onClick={onClose}
          aria-label={teks(bahasa, "Tutup", "Close")}
          style={{
            flex: "0 0 auto",
            width: 44, height: 44, borderRadius: "50%",
            background: "rgba(250,247,241,0.72)",
            backdropFilter: "blur(6px)",
            border: "1px solid rgba(250,247,241,0.35)",
            boxShadow: "0 3px 12px rgba(0,0,0,0.35)",
            color: "var(--warna-utama-pekat)", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <X size={21.5} strokeWidth={2.5} />
        </button>
      </div>

      {/* Media — bisa digeser pakai jari */}
      <div
        onClick={e => e.stopPropagation()}
        onTouchStart={e => { sentuhX.current = e.touches[0].clientX; }}
        onTouchEnd={e => tanganiGeser(e.changedTouches[0].clientX)}
        onPointerDown={e => { sentuhX.current = e.clientX; }}
        onPointerUp={e => tanganiGeser(e.clientX)}
        style={{
          position: "relative", flex: 1, minHeight: 0,
          display: "flex", alignItems: "center", justifyContent: "center",
          padding: "4px 14px",
          touchAction: "pan-y",
        }}
      >
        {adalahVideo(url) ? (
          <video
            key={url}
            src={url}
            controls
            autoPlay
            playsInline
            style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 12, boxShadow: "0 32px 80px rgba(0,0,0,0.6)" }}
          />
        ) : (
          <img
            key={url}
            src={url}
            alt={kegiatan.judul}
            draggable={false}
            style={{
              maxWidth: "100%", maxHeight: "100%",
              objectFit: "contain",
              borderRadius: 12,
              boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
              userSelect: "none",
            }}
          />
        )}

        {fotos.length > 1 && (
          <>
            <button
              onClick={prev}
              aria-label={teks(bahasa, "Foto sebelumnya", "Previous photo")}
              style={{
                position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)",
                width: 46, height: 46, borderRadius: "50%", zIndex: 2,
                background: "rgba(250,247,241,0.72)",
                backdropFilter: "blur(6px)",
                border: "1px solid rgba(250,247,241,0.35)",
                boxShadow: "0 3px 12px rgba(0,0,0,0.35)",
                color: "var(--warna-utama-pekat)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <ChevronLeft size={25.5} strokeWidth={2.5} />
            </button>
            <button
              onClick={next}
              aria-label={teks(bahasa, "Foto berikutnya", "Next photo")}
              style={{
                position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)",
                width: 46, height: 46, borderRadius: "50%", zIndex: 2,
                background: "rgba(250,247,241,0.72)",
                backdropFilter: "blur(6px)",
                border: "1px solid rgba(250,247,241,0.35)",
                boxShadow: "0 3px 12px rgba(0,0,0,0.35)",
                color: "var(--warna-utama-pekat)", cursor: "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
              }}
            >
              <ChevronRight size={25.5} strokeWidth={2.5} />
            </button>
          </>
        )}
      </div>

      {/* Cerita lengkap + strip thumbnail */}
      <div
        onClick={e => e.stopPropagation()}
        style={{ padding: "10px 18px calc(16px + env(safe-area-inset-bottom, 0px))" }}
      >
        {kegiatan.deskripsi && (
          <p style={{
            margin: "0 auto", maxWidth: 680, textAlign: "center",
            fontSize: 14, lineHeight: 1.65, color: "rgba(250,247,241,0.85)",
            maxHeight: "18vh", overflowY: "auto",
          }}>
            {kegiatan.deskripsi}
          </p>
        )}
        {fotos.length > 1 && (
          <div
            className="galeri-thumb-strip"
            style={{
              marginTop: kegiatan.deskripsi ? 12 : 2,
              display: "flex", gap: 8, justifyContent: "center",
              overflowX: "auto", padding: "2px 2px 4px",
            }}
          >
            {fotos.map((f, i) => (
              <button
                key={i}
                onClick={() => setCur(i)}
                aria-label={`${teks(bahasa, "Foto", "Photo")} ${i + 1} / ${fotos.length}`}
                style={{
                  flex: "0 0 auto", width: 54, height: 40, padding: 0,
                  borderRadius: 8, overflow: "hidden", cursor: "pointer",
                  border: i === cur ? "2px solid var(--warna-aksi-terang)" : "2px solid rgba(255,255,255,0.18)",
                  opacity: i === cur ? 1 : 0.55,
                  background: "rgba(255,255,255,0.08)",
                  transition: "opacity .2s, border-color .2s",
                }}
              >
                {adalahVideo(f) ? (
                  <video src={f} muted playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                ) : (
                  <img src={f} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                )}
              </button>
            ))}
          </div>
        )}
        {fotos.length > 1 && (
          <div style={{ textAlign: "center", fontSize: 11.5, color: "rgba(255,255,255,0.5)", marginTop: 6 }}>
            {cur + 1} / {fotos.length}
          </div>
        )}
      </div>

      <style>{`
        @keyframes lbFadeIn { from { opacity:0 } to { opacity:1 } }
        .galeri-thumb-strip::-webkit-scrollbar { display: none; }
        .galeri-thumb-strip { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>,
    document.body
  );
}

/* ─── MEDIA KARTU (geser dalam kartu) ─── */
function MediaKartu({
  fotos, judul, unggulan, onOpen,
}: {
  fotos: string[];
  judul: string;
  unggulan?: boolean;
  onOpen: (idx: number) => void;
}) {
  const [act, setAct] = useState(0);
  if (fotos.length === 0) {
    return (
      <div style={{ width: "100%", height: "100%", background: "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-lembut)" }}>
        <ImageIcon size={40.5} strokeWidth={1.5} />
      </div>
    );
  }
  return (
    <>
      <div
        className="galeri-media-scroll"
        onScroll={e => {
          const w = e.currentTarget.clientWidth;
          if (!w) return;
          const idx = Math.round(e.currentTarget.scrollLeft / w);
          if (idx !== act) setAct(idx);
        }}
        style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", width: "100%", height: "100%" }}
      >
        {fotos.map((url, idx) => (
          <div
            key={idx}
            onClick={() => onOpen(idx)}
            style={{ scrollSnapAlign: "center", flex: "0 0 100%", height: "100%", cursor: "zoom-in" }}
          >
            {adalahVideo(url) ? (
              <video src={url} playsInline preload="metadata" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            ) : (
              <img
                src={url}
                alt={idx === 0 ? judul : `${judul} ${idx + 1}`}
                loading={unggulan && idx === 0 ? "eager" : "lazy"}
                decoding="async"
                draggable={false}
                style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
              />
            )}
          </div>
        ))}
      </div>
      {fotos.length > 1 && (
        <div style={{
          position: "absolute", top: 12, right: 12, zIndex: 3,
          background: "rgba(10,24,17,0.55)", color: "#FAF7F1",
          padding: "3px 9px", borderRadius: 99, fontSize: 11, fontWeight: 700,
          letterSpacing: ".06em", backdropFilter: "blur(4px)", pointerEvents: "none",
        }}>
          {act + 1} / {fotos.length}
        </div>
      )}
    </>
  );
}

/* ─── KARTU FOTO PENUH ─── */
function KartuGaleri({
  k, bahasa, unggulan, onOpen,
}: {
  k: Kegiatan;
  bahasa: Bahasa;
  unggulan?: boolean;
  onOpen: (k: Kegiatan, idx: number) => void;
}) {
  const fotos = fotoDari(k);
  return (
    <article
      className={unggulan ? "galeri-unggulan" : "galeri-kartu"}
      style={{
        position: "relative", overflow: "hidden",
        borderRadius: unggulan ? 20 : 16,
        background: "var(--warna-pekat)",
        boxShadow: "var(--bayangan-kartu)",
      }}
    >
      <MediaKartu fotos={fotos} judul={k.judul} unggulan={unggulan} onOpen={idx => onOpen(k, idx)} />
      {/* Judul + ringkasan menempel di foto */}
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 0, zIndex: 2,
          padding: unggulan ? "clamp(44px,8vw,72px) clamp(18px,3.5vw,32px) clamp(16px,3vw,26px)" : "44px 14px 13px",
          background: "linear-gradient(to top, rgba(10,24,17,0.82) 0%, rgba(10,24,17,0.45) 55%, transparent 100%)",
          pointerEvents: "none",
        }}
      >
        <div style={{
          fontSize: unggulan ? 12 : 10.5, fontWeight: 700,
          letterSpacing: ".1em", textTransform: "uppercase",
          color: "var(--warna-aksi-terang)",
        }}>
          <span style={{ color: "rgba(250,247,241,0.85)", letterSpacing: ".04em", textTransform: "none", fontWeight: 600 }}>
            {formatTanggal(k.tanggal, bahasa)}
          </span>
        </div>
        <h3
          className="fnt"
          style={{
            margin: unggulan ? "6px 0 0" : "4px 0 0",
            fontSize: unggulan ? "clamp(23px,4.6vw,39px)" : "clamp(14px,2.2vw,18px)",
            fontWeight: 400, lineHeight: 1.18, letterSpacing: "-.01em",
            color: "#FAF7F1",
            display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          }}
        >
          {k.judul}
        </h3>
        {k.deskripsi && (
          <p
            className={unggulan ? undefined : "galeri-ringkas"}
            style={{
              margin: unggulan ? "8px 0 0" : "5px 0 0",
              maxWidth: unggulan ? 620 : undefined,
              fontSize: unggulan ? "clamp(12px,2vw,14px)" : 11,
              lineHeight: 1.55, color: "rgba(250,247,241,0.85)",
              display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
            }}
          >
            {k.deskripsi}
          </p>
        )}
      </div>
    </article>
  );
}

/* ─── MAIN ─── */
interface KegiatanTabProps {
  kegiatan: Kegiatan[];
  dataLoad: boolean;
}

export default function KegiatanTab({ kegiatan, dataLoad }: KegiatanTabProps) {
  const [bahasa] = useBahasa();
  const [lightbox, setLightbox] = useState<{ k: Kegiatan; idx: number } | null>(null);

  const terurut = useMemo(
    () => [...kegiatan].sort((a, b) => new Date(b.tanggal).getTime() - new Date(a.tanggal).getTime()),
    [kegiatan]
  );
  const unggulan = terurut.find(k => fotoDari(k).length > 0) ?? terurut[0];
  const sisanya = terurut.filter(k => k !== unggulan);

  const totalFoto = terurut.reduce((n, k) => n + fotoDari(k).length, 0);
  const tahunList = terurut.map(k => tahunDari(k.tanggal)).filter(Boolean);
  const rentangTahun = tahunList.length
    ? (Math.min(...tahunList.map(Number)) === Math.max(...tahunList.map(Number))
        ? tahunList[0]
        : `${Math.min(...tahunList.map(Number))}–${Math.max(...tahunList.map(Number))}`)
    : "";

  const kelompokTahun = useMemo(() => {
    const peta = new Map<string, Kegiatan[]>();
    for (const k of sisanya) {
      const th = tahunDari(k.tanggal) || teks(bahasa, "Lainnya", "Other");
      const arr = peta.get(th) ?? [];
      arr.push(k);
      peta.set(th, arr);
    }
    return [...peta.entries()].sort((a, b) => b[0].localeCompare(a[0]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sisanya, bahasa]);

  const buka = (k: Kegiatan, idx: number) => {
    if (fotoDari(k).length) setLightbox({ k, idx });
  };

  return (
    <div className="pi latar-terrazzo" style={{ paddingTop: "clamp(40px,6vw,72px)", paddingBottom: "clamp(52px,7vw,88px)", minHeight: "100vh" }}>
      {lightbox && (
        <Lightbox
          kegiatan={lightbox.k}
          fotos={fotoDari(lightbox.k)}
          startIdx={lightbox.idx}
          bahasa={bahasa}
          onClose={() => setLightbox(null)}
        />
      )}

      <div style={{ maxWidth: 1240, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>
        {/* Header rata kiri satu sistem */}
        <div style={{ marginBottom: "clamp(22px,4vw,36px)" }}>
          <h1 className="fnt" style={{ margin: 0, fontSize: "calc(clamp(36px,6vw,56px) + 0.5px)", fontWeight: 300, color: "var(--warna-utama)", lineHeight: 1.05, letterSpacing: "-.03em" }}>
            {teks(bahasa, "Galeri", "Gallery")}
          </h1>
          {!dataLoad && terurut.length > 0 && (
            <div style={{ marginTop: 10, fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>
              {terurut.length} {teks(bahasa, "kegiatan", terurut.length === 1 ? "activity" : "activities")}
              {" · "}{totalFoto} {teks(bahasa, "foto", totalFoto === 1 ? "photo" : "photos")}
              {rentangTahun ? ` · ${rentangTahun}` : ""}
            </div>
          )}
        </div>

        {/* Skeleton */}
        {dataLoad && (
          <div>
            <div className="sk galeri-unggulan" style={{ borderRadius: 20, marginBottom: 24 }} />
            <div className="galeri-grid">
              {[1, 2, 3].map(i => <div key={i} className="sk galeri-kartu" style={{ borderRadius: 16 }} />)}
            </div>
          </div>
        )}

        {!dataLoad && terurut.length === 0 && (
          <div style={{ textAlign: "center", padding: "clamp(32px, 6vw, 60px) clamp(12px, 3vw, 16px)", color: "var(--warna-teks-lembut)" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><ImageIcon size={44.5} strokeWidth={1.5} /></div>
            <div style={{ fontSize: 16.5, fontWeight: 700, color: "var(--warna-utama)", marginBottom: 4 }}>
              {teks(bahasa, "Belum ada foto.", "No photos yet.")}
            </div>
            <div style={{ fontSize: 12.5, color: "var(--warna-teks-lembut)" }}>
              {teks(bahasa, "Foto kegiatan kampung akan diarsipkan di sini.", "Kampung activity photos will be archived here.")}
            </div>
          </div>
        )}

        {!dataLoad && unggulan && (
          <>
            {/* Foto unggulan kegiatan terbaru */}
            <KartuGaleri k={unggulan} bahasa={bahasa} unggulan onOpen={buka} />

            {/* Kelompok per tahun */}
            {kelompokTahun.map(([tahun, daftar]) => (
              <section key={tahun} style={{ marginTop: "clamp(34px,5vw,52px)" }}>
                <div style={{
                  display: "flex", alignItems: "baseline", gap: 12,
                  borderTop: "1px solid var(--warna-garis)",
                  paddingTop: "clamp(16px,3vw,24px)", marginBottom: 18,
                }}>
                  <h2 className="fnt" style={{ margin: 0, fontSize: "calc(clamp(28px,4.5vw,40px) + 0.5px)", fontWeight: 300, lineHeight: 1, letterSpacing: "-.02em", color: "var(--warna-utama)" }}>
                    {tahun}
                  </h2>
                  <span style={{ fontSize: 13, color: "var(--warna-teks-samar)" }}>
                    {daftar.length} {teks(bahasa, "kegiatan", daftar.length === 1 ? "activity" : "activities")}
                  </span>
                </div>
                <div className="galeri-grid">
                  {daftar.map(k => (
                    <KartuGaleri key={k.id} k={k} bahasa={bahasa} onOpen={buka} />
                  ))}
                </div>
              </section>
            ))}

            {/* Penutup: galeri hidup dari warga */}
            <div style={{
              marginTop: "clamp(40px,6vw,64px)",
              borderTop: "1px solid var(--warna-garis)",
              paddingTop: "clamp(22px,4vw,32px)",
              display: "flex", flexWrap: "wrap", alignItems: "center",
              justifyContent: "space-between", gap: 14,
            }}>
              <p style={{ margin: 0, fontSize: 15, lineHeight: 1.6, color: "var(--warna-teks-lembut)", maxWidth: 520 }}>
                {teks(
                  bahasa,
                  "Punya foto kegiatan kampung? Kirim ke admin, biar arsip Ciburial makin lengkap.",
                  "Have photos of village activities? Send them to the admin so the Ciburial archive keeps growing."
                )}
              </p>
              <a
                href={`https://wa.me/6285520934340?text=${encodeURIComponent(teks(bahasa, "Halo admin, saya mau kirim foto kegiatan untuk Galeri Ciburial.", "Hello admin, I would like to send activity photos for the Ciburial Gallery."))}`}
                target="_blank"
                rel="noopener noreferrer"
                style={{
                  display: "inline-flex", alignItems: "center", gap: 8,
                  background: "var(--warna-aksi)", color: "#FFFDF8",
                  fontSize: 13.5, fontWeight: 700, letterSpacing: ".02em",
                  padding: "11px 20px", borderRadius: 99, textDecoration: "none",
                  boxShadow: "var(--bayangan-kartu)",
                }}
              >
                {teks(bahasa, "Kirim foto", "Send photos")}
              </a>
            </div>
          </>
        )}
      </div>

      <style>{`
        .galeri-media-scroll::-webkit-scrollbar { display: none; }
        .galeri-media-scroll { -ms-overflow-style: none; scrollbar-width: none; }
        .galeri-unggulan { aspect-ratio: 16 / 9; }
        .galeri-kartu { aspect-ratio: 4 / 3; }
        .galeri-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
          gap: 22px;
        }
        @media (max-width: 640px) {
          .galeri-unggulan { aspect-ratio: 4 / 3; }
          .galeri-grid { grid-template-columns: repeat(2, 1fr); gap: 12px; }
          .galeri-kartu { aspect-ratio: 3 / 4; border-radius: 14px !important; }
          /* Di dua kolom HP ringkasan bikin sempit; cerita lengkapnya di lightbox. */
          .galeri-ringkas { display: none !important; }
        }
      `}</style>
    </div>
  );
}
