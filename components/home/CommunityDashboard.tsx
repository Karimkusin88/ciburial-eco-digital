"use client";
import { useState, useEffect, useCallback } from "react";
import { Users, Recycle, Coins, Heart } from "lucide-react";

/* Strip statistik ringkas model Kiva: satu baris terang,
   4 item berjajar dengan ikon kecil.
   Angka hanya dari agregat server /api/komunitas/ringkasan;
   browser tidak menyentuh tabel warga. Kosong/gagal tampil "—". */

interface D {
  jiwa: number;
  totKg: number;
  saldoKas: number;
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
        jiwa: data.jiwa ?? 0,
        totKg: data.totKg ?? 0,
        saldoKas: data.saldoKas ?? 0,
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
    { icon: <Recycle size={17} strokeWidth={2} />, teks: `${angka(d?.totKg, 1)} kg bank sampah` },
    { icon: <Coins size={17} strokeWidth={2} />, teks: `Saldo kas Rp ${angka(d?.saldoKas)}` },
    { icon: <Heart size={17} strokeWidth={2} fill="#E4B95C" color="#B98A2E" />, teks: "Support Ciburial" },
  ];

  return (
    <section
      id="content-start"
      aria-label="Data kampung"
      style={{
        background: "var(--warna-permukaan-lembut)",
        borderBottom: "1px solid var(--warna-garis)",
        fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "clamp(18px,3vw,26px) clamp(12px,3vw,32px)" }}>
        <div className="strip-fakta">
          {fakta.map((f) => (
            <span key={f.teks} className="strip-fakta-item">
              <span style={{ display: "inline-flex", color: "var(--warna-aksi)", flexShrink: 0 }}>{f.icon}</span>
              {f.teks}
            </span>
          ))}
        </div>

        {gagal && (
          <div style={{ textAlign: "center", marginTop: 12, fontSize: 11, color: "var(--warna-teks-samar)" }}>
            Data kampung belum bisa dimuat — coba muat ulang halaman ini.
          </div>
        )}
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
