"use client";
import { useState, useEffect, useCallback } from "react";
import { Users, Recycle, KasKampung } from "@/components/ui/IkonTangan";

/* Strip statistik ringkas model Kiva: satu baris terang,
   3 angka berjajar dengan ikon kecil.
   Angka hanya dari agregat server /api/komunitas/ringkasan;
   browser tidak menyentuh tabel warga. Kosong/gagal tampil "—". */

// Sementara: data warga belum diinput, jumlah jiwa ditampilkan tetap.
// Ganti angka ini, atau hapus dan pakai d?.jiwa lagi bila data sudah lengkap.
const JIWA_SEMENTARA = 473;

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
    } catch {
      setGagal(true);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(() => { if (!document.hidden) refresh(); }, 180000);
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
    { icon: <Users size={15.5} strokeWidth={2} />, teks: `${JIWA_SEMENTARA.toLocaleString("id-ID")} jiwa warga` },
    { icon: <Recycle size={15.5} strokeWidth={2} />, teks: `${angka(d?.totKg, 1)} kg bank sampah` },
    { icon: <KasKampung size={16.5} strokeWidth={2} />, teks: `Saldo kas Rp ${angka(d?.saldoKas)}` },
  ];

  return (
    <section
      id="content-start"
      aria-label="Data kampung"
      style={{
        background: "var(--warna-permukaan-lembut)",
        boxShadow:
          "inset 0 14px 18px -14px rgba(14,77,46,0.38), inset 0 -14px 18px -14px rgba(14,77,46,0.30)",
        fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "clamp(6px,1.2vw,10px) clamp(6px,3vw,32px)" }}>
        <div className="strip-fakta">
          {fakta.map((f) => (
            <span key={f.teks} className="strip-fakta-item">
              <span style={{ display: "inline-flex", color: "var(--warna-aksi)", flexShrink: 0 }}>{f.icon}</span>
              {f.teks}
            </span>
          ))}
        </div>

        {gagal && (
          <div style={{ textAlign: "center", marginTop: 12, fontSize: 11.5, color: "var(--warna-teks-samar)" }}>
            Data kampung belum bisa dimuat — coba muat ulang halaman ini.
          </div>
        )}
      </div>

      <style>{`
        .strip-fakta{
          display:grid;grid-template-columns:0.82fr 1.12fr 1.12fr;
          align-items:center;justify-items:center;
          column-gap:clamp(8px,3vw,32px);
          max-width:900px;margin:0 auto;
        }
        .strip-fakta-item{
          display:inline-flex;align-items:center;justify-content:center;gap:7px;
          font-size:calc(clamp(12px,2vw,15px) + 0.5px);font-weight:600;text-align:center;
          color:var(--warna-utama);white-space:nowrap;line-height:1.2;
        }
        @media(max-width:640px){
          .strip-fakta{column-gap:5px}
          .strip-fakta-item{
            gap:4px;text-align:left;letter-spacing:-0.01em;
            white-space:nowrap;font-size:calc(clamp(8.5px,2.72vw,11px) + 0.5px);
          }
          .strip-fakta-item svg{width:13.5px;height:13.5px}
        }
      `}</style>
    </section>
  );
}
