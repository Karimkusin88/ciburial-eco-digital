"use client";
import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Kegiatan, KAT_CFG } from "./types";
import { Image as ImageIcon, X, ChevronLeft, ChevronRight } from "@/components/ui/IkonTangan";

/* ─── LIGHTBOX ─── */
interface LightboxProps {
  fotos: string[];
  judul: string;
  startIdx: number;
  onClose: () => void;
}

function Lightbox({ fotos, judul, startIdx, onClose }: LightboxProps) {
  const [cur, setCur] = useState(startIdx);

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
  const isVideo = url.toLowerCase().includes(".mp4") || url.toLowerCase().includes(".webm");

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed", inset: 0, zIndex: 9999,
        background: "rgba(0,0,0,0.92)",
        backdropFilter: "blur(12px)",
        display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        animation: "lbFadeIn .2s ease",
      }}
    >
      {/* Header */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: "absolute", top: 0, left: 0, right: 0,
          padding: "16px 20px",
          display: "flex", alignItems: "center", justifyContent: "space-between",
          background: "linear-gradient(to bottom, rgba(0,0,0,0.7), transparent)",
          zIndex: 2,
        }}
      >
        <div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#FAF7F1", lineHeight: 1.3 }}>{judul}</div>
          {fotos.length > 1 && (
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginTop: 2 }}>
              {cur + 1} / {fotos.length}
            </div>
          )}
        </div>
        <button
          onClick={onClose}
          style={{
            width: 40, height: 40, borderRadius: "50%",
            background: "rgba(255,255,255,0.12)",
            border: "1px solid rgba(255,255,255,0.2)",
            color: "#FAF7F1", cursor: "pointer",
            display: "flex", alignItems: "center", justifyContent: "center",
            transition: "background .2s",
          }}
          onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.22)")}
          onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
        >
          <X size={18} strokeWidth={2} />
        </button>
      </div>

      {/* Media */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          position: "absolute",
          top: 80, bottom: 60, left: 16, right: 16,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}
      >
        {isVideo ? (
          <video
            src={url}
            controls
            autoPlay
            playsInline
            style={{ maxWidth: "100%", maxHeight: "100%", borderRadius: 12, boxShadow: "0 32px 80px rgba(0,0,0,0.6)" }}
          />
        ) : (
          <img
            src={url}
            alt={judul}
            style={{
              maxWidth: "100%", maxHeight: "100%",
              objectFit: "contain",
              borderRadius: 12,
              boxShadow: "0 32px 80px rgba(0,0,0,0.6)",
              userSelect: "none",
            }}
          />
        )}
      </div>

      {/* Prev / Next */}
      {fotos.length > 1 && (
        <>
          <button
            onClick={e => { e.stopPropagation(); prev(); }}
            style={{
              position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)",
              width: 44, height: 44, borderRadius: "50%",
              background: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#FAF7F1", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background .2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.25)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
          >
            <ChevronLeft size={22} strokeWidth={2} />
          </button>
          <button
            onClick={e => { e.stopPropagation(); next(); }}
            style={{
              position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)",
              width: 44, height: 44, borderRadius: "50%",
              background: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.2)",
              color: "#FAF7F1", cursor: "pointer",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background .2s",
            }}
            onMouseEnter={e => (e.currentTarget.style.background = "rgba(255,255,255,0.25)")}
            onMouseLeave={e => (e.currentTarget.style.background = "rgba(255,255,255,0.12)")}
          >
            <ChevronRight size={22} strokeWidth={2} />
          </button>
        </>
      )}

      {/* Dot indicators */}
      {fotos.length > 1 && (
        <div
          onClick={e => e.stopPropagation()}
          style={{
            position: "absolute", bottom: 24,
            display: "flex", gap: 8,
          }}
        >
          {fotos.map((_, i) => (
            <div
              key={i}
              onClick={() => setCur(i)}
              style={{
                width: i === cur ? 24 : 8, height: 8, borderRadius: 99,
                background: i === cur ? "var(--warna-aksi-terang)" : "rgba(255,255,255,0.35)",
                cursor: "pointer",
                transition: "all .3s cubic-bezier(.22,1,.36,1)",
              }}
            />
          ))}
        </div>
      )}

      <style>{`
        @keyframes lbFadeIn { from { opacity:0 } to { opacity:1 } }
      `}</style>
    </div>,
    document.body
  );
}

/* ─── SLIDER (thumbnail in card) ─── */
interface SliderProps {
  fotos: string[];
  judul: string;
  onOpenLightbox: (idx: number) => void;
}

function KegiatanSlider({ fotos, judul, onOpenLightbox }: SliderProps) {
  const [act, setAct] = useState(0);
  return (
    <div style={{ position: "relative", width: "100%", aspectRatio: "4/3", overflow: "hidden", background: "var(--warna-pekat)", cursor: "zoom-in" }}>
      <div
        className="hide-scroll"
        onScroll={e => {
          const w = e.currentTarget.clientWidth;
          const idx = Math.round(e.currentTarget.scrollLeft / w);
          if (idx !== act) setAct(idx);
        }}
        style={{ display: "flex", overflowX: "auto", scrollSnapType: "x mandatory", width: "100%", height: "100%", scrollBehavior: "smooth" }}
      >
        {fotos.map((url, idx) => (
          <div
            key={idx}
            onClick={() => onOpenLightbox(idx)}
            style={{ scrollSnapAlign: "center", flex: "0 0 100%", height: "100%", position: "relative" }}
          >
            {(url.toLowerCase().includes(".mp4") || url.toLowerCase().includes(".webm")) ? (
              <video src={url} playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            ) : (
              <img src={url} alt={`${judul} ${idx}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
            )}
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", bottom: 12, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 6, background: "rgba(0,0,0,0.5)", padding: "6px 10px", borderRadius: 16, backdropFilter: "blur(4px)" }}>
        {fotos.map((_, idx) => (
          <div key={idx} style={{ width: 6, height: 6, borderRadius: "50%", background: act === idx ? "#FAF7F1" : "rgba(255,255,255,0.4)", transition: "background .3s", boxShadow: act === idx ? "0 0 8px rgba(255,255,255,0.8)" : "none" }} />
        ))}
      </div>
      <div style={{ position: "absolute", top: 12, right: 12, background: "rgba(0,0,0,0.5)", color: "white", padding: "4px 10px", borderRadius: 12, fontSize: 10, fontWeight: 800, backdropFilter: "blur(4px)", letterSpacing: ".1em" }}>
        {act + 1} / {fotos.length}
      </div>
    </div>
  );
}

/* ─── EXPANDABLE TEXT ─── */
function ExpandableText({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = text.length > 120;

  return (
    <div>
      <p style={{ 
        fontSize: "clamp(11px, 2.8vw, 13px)", 
        lineHeight: 1.5, 
        color: "var(--warna-teks-lembut)", 
        marginBottom: isLong && !expanded ? 4 : (isLong && expanded ? 8 : 0),
        display: expanded ? "block" : "-webkit-box",
        WebkitLineClamp: expanded ? "unset" : 3,
        WebkitBoxOrient: "vertical",
        overflow: "hidden"
      }}>
        {text}
      </p>
      {isLong && (
        <button 
          onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }} 
          style={{ 
            background: "none", border: "none", color: "var(--warna-aksi)", 
            fontSize: "clamp(11px, 2.8vw, 12px)", fontWeight: 700, 
            padding: 0, cursor: "pointer", display: "inline-block",
            transition: "color 0.2s"
          }}
          onMouseEnter={e => e.currentTarget.style.color = "var(--warna-utama)"}
          onMouseLeave={e => e.currentTarget.style.color = "var(--warna-aksi)"}
        >
          {expanded ? "Sembunyikan" : "Lihat selengkapnya"}
        </button>
      )}
    </div>
  );
}

/* ─── MAIN ─── */
interface KegiatanTabProps {
  kegiatan: Kegiatan[];
  dataLoad: boolean;
}

export default function KegiatanTab({ kegiatan, dataLoad }: KegiatanTabProps) {
  const [fKat, setFKat] = useState<string>("semua");
  const [lightbox, setLightbox] = useState<{ fotos: string[]; judul: string; idx: number } | null>(null);

  const kegFil = fKat === "semua" ? kegiatan : kegiatan.filter(k => k.kategori === fKat);

  const openLightbox = (fotos: string[], judul: string, idx = 0) => setLightbox({ fotos, judul, idx });
  const closeLightbox = () => setLightbox(null);

  return (
    <div className="pi latar-terrazzo" style={{ paddingTop: "clamp(48px,7vw,84px)", paddingBottom: "clamp(56px,8vw,96px)", minHeight: "100vh" }}>

      {/* Lightbox */}
      {lightbox && (
        <Lightbox
          fotos={lightbox.fotos}
          judul={lightbox.judul}
          startIdx={lightbox.idx}
          onClose={closeLightbox}
        />
      )}

      <div style={{ maxWidth: 1320, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>

        {/* Header */}
        <div style={{ marginBottom: 36, textAlign: "center" }}>
          <div style={{ display: "inline-block", width: "44px", height: "3px", background: "var(--warna-aksen)", borderRadius: "99px", marginBottom: "24px" }} />
          <h1 className="fnt" style={{ fontSize: "clamp(40px,7vw,64px)", fontWeight: 300, color: "var(--warna-utama)", lineHeight: 1.1, letterSpacing: "-.03em", marginBottom: 12 }}>
            Galeri
          </h1>
          <p style={{ maxWidth: 440, fontSize: 14, lineHeight: 1.7, color: "var(--warna-teks-lembut)", margin: "0 auto" }}>Foto pengajian, kerja bakti, posyandu, dan kegiatan warga RW 08.</p>
        </div>

        {/* Filter */}
        <div style={{ display: "flex", gap: "clamp(8px, 2vw, 12px)", flexWrap: "wrap", marginBottom: 32, justifyContent: "center" }}>
          {[{ k: "semua", l: "Semua" }, ...Object.entries(KAT_CFG).map(([k, v]) => ({ k, l: v.label }))].map(item => (
            <button key={item.k} onClick={() => setFKat(item.k)} style={{ padding: "9px 18px", fontSize: 12.5, fontWeight: 600, border: fKat === item.k ? "1.5px solid var(--warna-aksi)" : "1.5px solid var(--warna-garis)", borderRadius: 99, cursor: "pointer", transition: "all 0.3s cubic-bezier(.22,1,.36,1)", background: fKat === item.k ? "var(--warna-aksi)" : "var(--warna-permukaan)", color: fKat === item.k ? "#FAF7F1" : "var(--warna-utama)", boxShadow: "none" }}>
              {item.l}
            </button>
          ))}
        </div>

        {/* Skeleton */}
        {dataLoad && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%, 300px),1fr))", gap: 24 }}>
            {[1, 2, 3].map(i => <div key={i} className="sk" style={{ aspectRatio: "4/3", borderRadius: 16 }} />)}
          </div>
        )}

        {/* Grid */}
        {!dataLoad && (
          kegFil.length === 0 ? (
            <div style={{ textAlign: "center", padding: "clamp(32px, 6vw, 60px) clamp(12px, 3vw, 16px)", color: "var(--warna-teks-lembut)" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}><ImageIcon size={44} strokeWidth={1.5} /></div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--warna-utama)", marginBottom: 4 }}>Belum ada foto di kategori ini.</div>
              <div style={{ fontSize: 12, color: "var(--warna-teks-lembut)" }}>Foto kegiatan berikutnya akan tampil di sini.</div>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%, 300px),1fr))", gap: 24 }} className="kegiatan-grid">
              {kegFil.map((k) => {
                const kat = KAT_CFG[k.kategori] || { label: "Lainnya", bg: "rgba(90,74,64,.08)", color: "var(--warna-teks-lembut)" };
                const d = new Date(k.tanggal);
                const fotoList = k.foto ? k.foto.split(',').filter(Boolean) : [];
                return (
                  <div
                    key={k.id}
                    className="keg-card"
                    style={{
                      background: "var(--warna-permukaan)",
                      border: "1px solid var(--warna-garis)",
                      borderRadius: 16, overflow: "hidden",
                      transition: "all 0.35s cubic-bezier(.22,1,.36,1)",
                      boxShadow: "var(--bayangan-kartu)"
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLElement).style.transform = "translateY(-2px)";
                      (e.currentTarget as HTMLElement).style.boxShadow = "var(--bayangan-angkat)";
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                      (e.currentTarget as HTMLElement).style.boxShadow = "var(--bayangan-kartu)";
                    }}
                  >
                    {/* Media area */}
                    {fotoList.length > 1 ? (
                      <KegiatanSlider fotos={fotoList} judul={k.judul} onOpenLightbox={(idx) => openLightbox(fotoList, k.judul, idx)} />
                    ) : fotoList.length === 1 ? (
                      <div
                        onClick={() => openLightbox(fotoList, k.judul, 0)}
                        style={{ position: "relative", width: "100%", aspectRatio: "4/3", overflow: "hidden", cursor: "zoom-in", background: "var(--warna-permukaan-lembut)" }}
                      >
                        {(fotoList[0].toLowerCase().includes(".mp4") || fotoList[0].toLowerCase().includes(".webm")) ? (
                          <video src={fotoList[0]} playsInline style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        ) : (
                          <img src={fotoList[0]} alt={k.judul} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        )}
                      </div>
                    ) : (
                      <div style={{ aspectRatio: "4/3", background: "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-lembut)" }}><ImageIcon size={40} strokeWidth={1.5} /></div>
                    )}

                    {/* Info */}
                    <div style={{ padding: "16px 18px 18px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10, gap: 8 }}>
                        <span style={{ fontSize: "clamp(9px, 2.5vw, 11px)", fontWeight: 700, letterSpacing: ".08em", padding: "clamp(4px, 1vw, 6px) clamp(8px, 2vw, 13px)", borderRadius: 6, background: kat.bg, color: kat.color }}>{kat.label}</span>
                        <span style={{ fontSize: 11.5, color: "var(--warna-teks-samar)", whiteSpace: "nowrap" }}>{d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</span>
                      </div>
                      <h3 style={{ fontSize: 15.5, fontWeight: 700, color: "var(--warna-utama)", marginBottom: 5, lineHeight: 1.35 }}>{k.judul}</h3>
                      {k.deskripsi && <ExpandableText text={k.deskripsi} />}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}
