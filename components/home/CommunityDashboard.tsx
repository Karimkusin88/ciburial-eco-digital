"use client";
import { useState, useEffect, useCallback } from "react";
import { Home, Users, Recycle, Coins, Baby } from "lucide-react";

/* Denyut Nadi Ciburial — strip statistik ringkas model Kiva:
   satu baris terang, 4 fakta kampung berjajar dengan ikon kecil.
   Angka hanya dari agregat server /api/komunitas/ringkasan;
   browser tidak menyentuh tabel warga. Kosong/gagal tampil "—". */

interface D {
  kk: number;
  jiwa: number;
  totKg: number;
  saldoKas: number;
  anakTotal: number;
  updated: string;
}

export default function CommunityDashboard() {
  const [d, setD] = useState<D | null>(null);
  const [gagal, setGagal] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/komunitas/ringkasan");
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error("ringkasan gagal");
      setD({
        kk: data.kk ?? 0,
        jiwa: data.jiwa ?? 0,
        totKg: data.totKg ?? 0,
        saldoKas: data.saldoKas ?? 0,
        anakTotal: data.anakTotal ?? 0,
        updated: new Date().toLocaleTimeString("id-ID"),
      });
      setGagal(false);
    } catch (e) {
      console.error("Dashboard err:", e);
      setGagal(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30000);
    return () => clearInterval(t);
  }, [refresh]);

  const angka = (v: number | undefined, desimal = 0) =>
    d === null || v === undefined
      ? "—"
      : v.toLocaleString("id-ID", {
          minimumFractionDigits: desimal,
          maximumFractionDigits: desimal,
        });

  // Hanya angka terpenting kampung di strip; sisanya tidak ditampilkan.
  const fakta = [
    { icon: <Users size={17} strokeWidth={2} />, teks: `${angka(d?.jiwa)} jiwa warga` },
    { icon: <Home size={17} strokeWidth={2} />, teks: `${angka(d?.kk)} KK tercatat` },
    { icon: <Recycle size={17} strokeWidth={2} />, teks: `${angka(d?.totKg, 1)} kg bank sampah` },
    { icon: <Coins size={17} strokeWidth={2} />, teks: `Saldo kas Rp ${angka(d?.saldoKas)}` },
    { icon: <Baby size={17} strokeWidth={2} />, teks: `${angka(d?.anakTotal)} anak posyandu` },
  ];

  return (
    <section
      id="content-start"
      aria-label="Denyut Nadi Ciburial"
      style={{
        background: "var(--warna-permukaan-lembut)",
        borderBottom: "1px solid var(--warna-garis)",
        fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "clamp(18px,3vw,26px) clamp(12px,3vw,32px)" }}>
        <h2
          className="fnt"
          style={{
            margin: "0 0 14px",
            textAlign: "center",
            fontSize: "clamp(22px,3.5vw,32px)",
            fontWeight: 560,
            color: "var(--warna-utama)",
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}
        >
          Denyut Nadi Ciburial
        </h2>

        <div className="strip-fakta">
          {fakta.map((f) => (
            <span key={f.teks} className="strip-fakta-item">
              <span style={{ display: "inline-flex", color: "var(--warna-aksi)", flexShrink: 0 }}>{f.icon}</span>
              {f.teks}
            </span>
          ))}
        </div>

        <div style={{ textAlign: "center", marginTop: 12, fontSize: 11, color: "var(--warna-teks-samar)" }}>
          {gagal
            ? "Data kampung belum bisa dimuat — coba muat ulang halaman ini."
            : d
              ? `Diperbarui ${d.updated} · otomatis tiap 30 detik`
              : "Memuat data kampung…"}
        </div>
      </div>

      <style>{`
        .strip-fakta{
          display:flex;flex-wrap:wrap;justify-content:center;align-items:center;
          column-gap:clamp(18px,4vw,44px);row-gap:10px;
        }
        .strip-fakta-item{
          display:inline-flex;align-items:center;gap:8px;
          font-size:clamp(13px,2vw,15px);font-weight:600;
          color:var(--warna-utama);white-space:nowrap;
        }
        @media(max-width:640px){
          .strip-fakta{
            display:grid;grid-template-columns:1fr 1fr;
            justify-items:start;column-gap:14px;row-gap:12px;
            max-width:420px;margin:0 auto;
          }
          .strip-fakta-item{white-space:normal;font-size:13px}
        }
      `}</style>
    </section>
  );
}
