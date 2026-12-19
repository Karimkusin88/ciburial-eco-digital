"use client";

/**
 * Animasi tempel e-KTP ke belakang HP untuk semua halaman tap NFC Ciburial.
 * Kartu melayang saat menunggu, meluncur menempel + gelombang NFC saat
 * pemindai aktif, centang hijau saat berhasil. Murni tampilan.
 */
export default function AnimasiTempelKartu({
  scanning,
  berhasil = false,
  label = "Ciburial",
}: {
  scanning: boolean;
  berhasil?: boolean;
  label?: string;
}) {
  const aktif = scanning && !berhasil;
  return (
    <div aria-hidden="true" style={{ position: "relative", width: "min(280px, 78vw)", height: 196, margin: "0 auto" }}>
      <style>{`
        @keyframes ektp-tempel {
          0%, 16% { transform: translate(48px, 12px) rotate(7deg); }
          42%, 70% { transform: translate(0, 0) rotate(1.5deg); }
          100% { transform: translate(48px, 12px) rotate(7deg); }
        }
        @keyframes ektp-melayang {
          0%, 100% { transform: translate(48px, 8px) rotate(7deg); }
          50% { transform: translate(48px, 0) rotate(5.5deg); }
        }
        @keyframes ektp-gelombang {
          0%, 38% { transform: scale(.5); opacity: 0; }
          54% { opacity: .9; }
          82%, 100% { transform: scale(1.55); opacity: 0; }
        }
        @keyframes ektp-hp-goyang {
          0%, 40%, 62%, 100% { transform: rotate(0); }
          46% { transform: rotate(-1.1deg); }
          52% { transform: rotate(1.1deg); }
          58% { transform: rotate(-.6deg); }
        }
        @keyframes ektp-centang {
          0% { transform: scale(.4); opacity: 0; }
          60% { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ektp-anim, .ektp-gelombang-anim, .ektp-hp-anim { animation: none !important; }
        }
      `}</style>

      {aktif &&
        [0, 1].map((i) => (
          <div
            key={i}
            className="ektp-gelombang-anim"
            style={{
              position: "absolute", left: 94, top: 60, width: 76, height: 76,
              borderRadius: "50%", border: "1.5px solid var(--warna-utama-lembut, #6FAF87)",
              animation: `ektp-gelombang 2.4s ease-out ${i * 0.45}s infinite`,
              pointerEvents: "none",
            }}
          />
        ))}

      {/* HP */}
      <div
        className={aktif ? "ektp-hp-anim" : undefined}
        style={{
          position: "absolute", left: 56, top: 14, width: 92, height: 168,
          borderRadius: 20, background: "var(--warna-utama-pekat, #1C3A2B)",
          boxShadow: "var(--bayangan-kartu, 0 12px 32px rgba(28,58,43,.22))",
          padding: 7, boxSizing: "border-box", transformOrigin: "50% 85%",
          animation: aktif ? "ektp-hp-goyang 2.4s ease-in-out infinite" : "none",
        }}
      >
        <div style={{
          height: "100%", borderRadius: 14, background: "var(--warna-latar, #FAF6EC)",
          display: "flex", flexDirection: "column", alignItems: "center",
          paddingTop: 16, boxSizing: "border-box",
        }}>
          <div style={{ width: 26, height: 4, borderRadius: 99, background: "var(--warna-garis, #D9E2D5)", marginBottom: 18 }} />
          <div className="fnt" style={{ fontSize: 14.5, fontWeight: 560, color: "var(--warna-utama, #2D5A40)", letterSpacing: "-.01em", textAlign: "center", padding: "0 6px" }}>
            {label}
          </div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".14em", color: "var(--warna-utama-lembut, #6FAF87)", marginTop: 3 }}>
            CIBURIAL
          </div>
          {berhasil ? (
            <div style={{
              marginTop: 22, width: 34, height: 34, borderRadius: "50%",
              background: "var(--warna-aksi, #2E7D4F)", color: "#fff",
              display: "flex", alignItems: "center", justifyContent: "center",
              animation: "ektp-centang .45s ease-out both",
            }}>
              <svg width="19.5" height="19.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M4.5 12.5 10 18 19.5 6.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
          ) : (
            <div style={{
              marginTop: 26, width: 12, height: 12, borderRadius: "50%",
              background: aktif ? "var(--warna-aksi, #2E7D4F)" : "var(--warna-garis, #D9E2D5)",
              boxShadow: aktif ? "0 0 0 6px var(--warna-sukses-latar, #E4F0E6)" : "none",
              transition: "background .4s, box-shadow .4s",
            }} />
          )}
          <div style={{
            marginTop: 14, fontSize: 10.5, fontWeight: 600,
            color: berhasil ? "var(--warna-aksi, #2E7D4F)" : "var(--warna-teks-samar, #7A8A7E)",
            textAlign: "center", lineHeight: 1.45, padding: "0 10px",
          }}>
            {berhasil ? "Berhasil" : aktif ? "Menunggu e-KTP…" : "Pemindai belum aktif"}
          </div>
        </div>
      </div>

      {/* e-KTP */}
      <div
        className="ektp-anim"
        style={{
          position: "absolute", left: 116, top: 56, width: 132, height: 84,
          borderRadius: 10,
          background: "linear-gradient(135deg, #BFD9E8 0%, #8FB8CC 55%, #A9C9B8 100%)",
          boxShadow: "var(--bayangan-angkat, 0 16px 36px rgba(28,58,43,.28))",
          padding: "9px 11px", boxSizing: "border-box", color: "#17384A",
          animation: berhasil
            ? "none"
            : aktif
              ? "ektp-tempel 2.4s ease-in-out infinite"
              : "ektp-melayang 3.2s ease-in-out infinite",
          transform: berhasil ? "translate(0,0) rotate(1.5deg)" : undefined,
          opacity: aktif || berhasil ? 1 : 0.92,
          transition: "opacity .4s",
          overflow: "hidden",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 8, fontWeight: 800, letterSpacing: ".12em", lineHeight: 1.3 }}>
              KARTU TANDA PENDUDUK
            </div>
            <div className="fnt" style={{ fontSize: 16.5, fontWeight: 650, lineHeight: 1.1, marginTop: 2 }}>
              e-KTP
            </div>
          </div>
          <svg width="18.5" height="18.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M7 8.5a5 5 0 0 1 0 7M10.5 6a8.5 8.5 0 0 1 0 12M14 3.5a12 12 0 0 1 0 17"
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" opacity="0.85" />
          </svg>
        </div>
        <div style={{ display: "flex", gap: 8, marginTop: 9, alignItems: "flex-end" }}>
          <div style={{
            width: 26, height: 32, borderRadius: 3, flexShrink: 0,
            background: "rgba(255,255,255,.55)", border: "1px solid rgba(23,56,74,.25)",
            display: "flex", alignItems: "flex-end", justifyContent: "center", overflow: "hidden",
          }}>
            <svg width="21.5" height="25.5" viewBox="0 0 24 24" fill="rgba(23,56,74,.45)" aria-hidden="true">
              <circle cx="12" cy="8" r="4.2" />
              <path d="M3 24c.8-5 4.4-7.5 9-7.5S20.2 19 21 24Z" />
            </svg>
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ width: 30, height: 19, borderRadius: 4, border: "1.5px solid rgba(23,56,74,.5)", background: "rgba(255,255,255,.25)", marginBottom: 6 }} />
            {[0.92, 0.7, 0.8].map((w, i) => (
              <div key={i} style={{ height: 3, borderRadius: 99, background: "rgba(23,56,74,.35)", width: `${w * 100}%`, marginTop: 3 }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
