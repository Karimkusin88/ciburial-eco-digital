"use client";
import { useState, useEffect, useCallback } from "react";
import { Home, Users, Recycle, Baby, Loader, Radio, BarChart2 } from "lucide-react";
import Counter from "@/components/ui/Counter";
import { Skeleton } from "@/components/ui/Skeleton";

/* ─── SVG Area Chart ─── */
function SvgArea({ data, color = "var(--warna-aksi)", h = 80, labels = [] }: { data: number[]; color?: string; h?: number; labels?: string[] }) {
  if (data.length < 2) return (
    <div style={{ height: h, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-teks-lembut)", fontSize: 12, fontFamily: "'Inter',system-ui,sans-serif" }}>
      Belum ada data cukup
    </div>
  );
  const W = 300, P = 14;
  const max = Math.max(...data) * 1.2 || 1;
  const xs = data.map((_, i) => P + (i / (data.length - 1)) * (W - P * 2));
  const ys = data.map(v => h - P - (v / max) * (h - P * 2));
  const line = xs.map((x, i) => `${i === 0 ? "M" : "L"}${x},${ys[i]}`).join(" ");
  const area = `${line} L${xs[xs.length - 1]},${h - P} L${P},${h - P} Z`;
  const gid = `g${color.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <div>
      <svg width="100%" height={h} viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gid})`} />
        <path d={line} fill="none" stroke={color} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {xs.map((x, i) => <circle key={i} cx={x} cy={ys[i]} r={3.5} fill={color} stroke="var(--warna-permukaan)" strokeWidth={1.5} />)}
      </svg>
      {labels.length > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
          {labels.map((l, i) => <span key={i} style={{ fontSize: 10, color: "var(--warna-teks-lembut)", fontFamily: "'Inter',system-ui,sans-serif", fontWeight: 500 }}>{l}</span>)}
        </div>
      )}
    </div>
  );
}

/* ─── Donut Chart ─── */
function Donut({ segs, jiwa }: { segs: { label: string; value: number; color: string }[]; jiwa: number }) {
  const total = segs.reduce((s, x) => s + x.value, 0) || 1;
  const R = 40, CX = 50, CY = 50, SW = 14, circ = 2 * Math.PI * R;
  let off = circ * 0.25;
  const arcs = segs.map((seg) => {
    const dash = circ * (seg.value / total);
    const el = { ...seg, dash, off };
    off += dash;
    return el;
  });
  return (
    <svg width={100} height={100} style={{ overflow: "visible" }}>
      {arcs.map((a, i) => (
        <circle key={i} cx={CX} cy={CY} r={R} fill="none" stroke={a.color} strokeWidth={SW}
          strokeDasharray={`${a.dash} ${circ - a.dash}`} strokeDashoffset={-a.off + circ * 0.25} />
      ))}
      {/* Center menampilkan total jiwa, bukan sum segment (balita/lansia adalah subset dari jiwa) */}
      <text x={CX} y={CY - 5} textAnchor="middle" fontSize={13} fontWeight="900" fill="var(--warna-utama)" fontFamily="Inter,system-ui,sans-serif">{jiwa}</text>
      <text x={CX} y={CY + 10} textAnchor="middle" fontSize={9} fill="var(--warna-teks-lembut)" fontFamily="Inter,system-ui,sans-serif">jiwa</text>
    </svg>
  );
}

function HBar({ value, max, color, label, count }: { value: number; max: number; color: string; label: string; count: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div style={{ marginBottom: 14, fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 6 }}>
        <div style={{ fontSize: 12, color: "var(--warna-utama)", fontWeight: 600 }}>{label}</div>
        <div style={{ fontSize: 14, fontWeight: 800, color }}>{count}</div>
      </div>
      <div style={{ width: "100%", background: "var(--warna-permukaan-lembut)", borderRadius: 99, height: 10, overflow: "hidden", boxShadow: "inset 0 1px 2px rgba(0,0,0,.02)" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 99, transition: "width 1s cubic-bezier(.34,1.56,.64,1)" }} />
      </div>
    </div>
  );
}

/* ─── State ─── */
interface D {
  kk: number; jiwa: number; laki: number; perempuan: number; belumTercatat: number; balita: number; lansia: number;
  totKg: number; sampah6Kg: number;
  anakTotal: number; anakNormal: number; anakRisiko: number; anakStunting: number; anakLebih: number; anakBelumDitimbang: number;
  sampahKg: number[]; sampahLbl: string[];
  updated: string;
}

const EMPTY: D = { kk:0,jiwa:0,laki:0,perempuan:0,belumTercatat:0,balita:0,lansia:0,totKg:0,sampah6Kg:0,anakTotal:0,anakNormal:0,anakRisiko:0,anakStunting:0,anakLebih:0,anakBelumDitimbang:0,sampahKg:[],sampahLbl:[],updated:"" };

export default function CommunityDashboard() {
  const [d, setD] = useState<D>(EMPTY);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState(false);

  const refresh = useCallback(async () => {
    try {
      // Agregat dari server saja; browser tidak menyentuh tabel warga.
      const res = await fetch("/api/komunitas/ringkasan");
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error("ringkasan gagal");
      setD({
        kk: data.kk, jiwa: data.jiwa, laki: data.laki, perempuan: data.perempuan,
        belumTercatat: data.belumTercatat ?? 0,
        balita: data.balita, lansia: data.lansia, totKg: data.totKg, sampah6Kg: data.sampah6Kg ?? 0,
        anakTotal: data.anakTotal ?? 0,
        anakNormal: data.anakNormal, anakRisiko: data.anakRisiko, anakStunting: data.anakStunting,
        anakLebih: data.anakLebih ?? 0, anakBelumDitimbang: data.anakBelumDitimbang ?? 0,
        sampahKg: data.sampahKg, sampahLbl: data.sampahLbl,
        updated: new Date().toLocaleTimeString("id-ID"),
      });
      setLive(true);
      setGagal(false);
    } catch (e) { console.error("Dashboard err:", e); setLive(false); setGagal(true); }
    setLoading(false);
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 30000);
    return () => clearInterval(t);
  }, [refresh]);

  const C = { green: "var(--warna-aksi)", bright: "var(--warna-aksi-terang)", gold: "var(--warna-aksen)", red: "var(--warna-bahaya)", blue: "var(--warna-aksi-terang)", pink: "var(--warna-aksen)", dark: "var(--warna-utama)", cream: "var(--warna-latar)" };

  // Donut hanya jenis kelamin (jumlahnya = jiwa). Balita/lansia adalah
  // bagian dari jiwa, jadi ditampilkan sebagai keterangan, bukan irisan.
  const donutSegs = [
    { label: "Laki-laki", value: d.laki, color: "var(--warna-aksi)" },
    { label: "Perempuan", value: d.perempuan, color: "var(--warna-aksen)" },
    ...(d.belumTercatat > 0 ? [{ label: "Belum tercatat", value: d.belumTercatat, color: "var(--warna-tanah-lembut)" }] : []),
  ];
  const stunMax = Math.max(d.anakNormal, d.anakRisiko, d.anakStunting, d.anakLebih, d.anakBelumDitimbang, 1);
  const sudahDitimbang = d.anakTotal - d.anakBelumDitimbang;

  return (
    <section style={{ padding: "clamp(40px,6vw,80px) clamp(12px,3vw,32px)", background: "var(--warna-latar)", position: "relative", overflow: "hidden", fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif", borderTop: "1px solid var(--warna-garis)" }}>

      <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 99, padding: "6px 14px", marginBottom: 14 }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: live ? "var(--warna-aksi)" : "var(--warna-teks-samar)", animation: "none" }} />
            <span style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 9, color: live ? "var(--warna-aksi)" : "var(--warna-teks-samar)", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
              {live ? <><Radio size={10} strokeWidth={2} /> Diperbarui {d.updated}</> : gagal ? "Data belum bisa dimuat" : <><Loader size={10} strokeWidth={2} /> Memuat…</>}
            </span>
          </div>
          <h2 className="fnt" style={{ margin: "0 0 10px", fontSize: "clamp(26px,4.5vw,42px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.1, letterSpacing: "-0.03em" }}>Denyut Nadi Ciburial</h2>
          <p style={{ color: "var(--warna-teks-lembut)", fontSize: 13, maxWidth: 420, margin: "0 auto", lineHeight: 1.6, fontWeight: 500 }}>
            Angka kampung dari catatan warga, diperbarui otomatis setiap 30 detik.
          </p>
        </div>

        {gagal && (
          <div role="alert" style={{ marginBottom: 20, padding: "12px 16px", borderRadius: 12, background: "var(--warna-peringatan-latar)", color: "var(--warna-peringatan)", fontSize: 13, fontWeight: 600, textAlign: "center" }}>
            Data kampung belum bisa dimuat. Angka di bawah bukan angka terbaru — coba muat ulang halaman ini.
          </div>
        )}

        {/* Big stats */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "clamp(4px, 1.5vw, 12px)", marginBottom: "clamp(20px, 4vw, 32px)" }} className="dash-stats-grid">
          {([
            { icon: <Home size={22} strokeWidth={1.5} />, val: d.kk,                                               suffix: "",    decimals: 0, label: "KK", color: "var(--warna-aksi)" },
            { icon: <Users size={22} strokeWidth={1.5} />, val: d.jiwa,                                             suffix: "",    decimals: 0, label: "Jiwa",     color: "var(--warna-aksi-terang)" },
            { icon: <Recycle size={22} strokeWidth={1.5} />, val: d.totKg,                                          suffix: "kg", decimals: 0, label: "Sampah terkumpul",color: "var(--warna-aksi)" },
            { icon: <Baby size={22} strokeWidth={1.5} />, val: d.anakTotal,        suffix: "",    decimals: 0, label: "Anak Posyandu",  color: "var(--warna-aksen)" },
          ] as const).map((s, i) => (
            <div key={i} style={{ minWidth: 0, overflow: "hidden", background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)", borderRadius: 12, padding: "clamp(12px, 3vw, 20px) clamp(6px, 1.5vw, 12px)", textAlign: "center", transition: "all 0.35s cubic-bezier(.22,1,.36,1)" }}>
              <div style={{ display: "flex", justifyContent: "center", marginBottom: 6, color: s.color }}>{s.icon}</div>
              <div style={{ fontSize: "clamp(18px, 4vw, 26px)", fontWeight: 300, color: s.color, lineHeight: 1, letterSpacing: "-0.02em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                {loading ? (
                  <Skeleton width={40} height={22} radius={5} />
                ) : (
                  <Counter value={s.val} suffix={s.suffix ? ` ${s.suffix}` : ""} decimals={s.decimals} duration={1300} />
                )}
              </div>
              <div style={{ fontSize: "clamp(8px, 2vw, 10px)", color: "var(--warna-teks-lembut)", marginTop: 4, textTransform: "uppercase", letterSpacing: "0.06em", fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* 3 chart cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 200px),1fr))", gap: "clamp(8px, 2vw, 18px)" }} className="dash-charts-grid">

          {/* Demografi Donut */}
          <div style={{ background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)", borderRadius: 14, padding: "clamp(14px, 4vw, 24px) clamp(12px, 3vw, 20px)", transition: "all 0.35s cubic-bezier(.22,1,.36,1)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--warna-aksi)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}><BarChart2 size={14} strokeWidth={2} /> Komposisi Jiwa</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, flexWrap: "wrap", justifyContent: "center" }}>
              <Donut segs={donutSegs} jiwa={d.jiwa} />
              <div style={{ flex: 1, minWidth: 100 }}>
                {donutSegs.map((s, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
                    <span style={{ fontSize: 11, color: "var(--warna-utama)", flex: 1, fontWeight: 500 }}>{s.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 800, color: s.color }}>{s.value}</span>
                  </div>
                ))}
                <div style={{ fontSize: 11, color: "var(--warna-teks-lembut)", marginTop: 10, lineHeight: 1.6 }}>
                  Di antaranya {d.balita} balita (≤5 tahun) dan {d.lansia} lansia (≥60 tahun).
                </div>
              </div>
            </div>
          </div>

          {/* Bank Sampah */}
          <div style={{ background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)", borderRadius: 14, padding: "clamp(14px, 4vw, 24px) clamp(12px, 3vw, 20px)", transition: "all 0.35s cubic-bezier(.22,1,.36,1)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--warna-aksi)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 6 }}><Recycle size={14} strokeWidth={2} /> Bank Sampah — 6 Bulan Terakhir</div>
            <div style={{ fontSize: 22, fontWeight: 300, color: "var(--warna-aksi)", marginBottom: 14, letterSpacing: "-0.02em" }}>{d.sampah6Kg.toFixed(1)} <span style={{ fontSize: "0.5em", opacity: 0.7 }}>kg</span></div>
            <SvgArea data={d.sampahKg} color={C.bright} h={70} labels={d.sampahLbl} />
            <div style={{ fontSize: 11, color: "var(--warna-teks-lembut)", marginTop: 10 }}>
              Total sejak awal tercatat: {d.totKg.toFixed(1)} kg.
            </div>
          </div>

          {/* Gizi Balita */}
          <div style={{ background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)", borderRadius: 14, padding: "clamp(14px, 4vw, 24px) clamp(12px, 3vw, 20px)", transition: "all 0.35s cubic-bezier(.22,1,.36,1)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 10, color: "var(--warna-aksi)", fontWeight: 800, textTransform: "uppercase", letterSpacing: "0.1em", marginBottom: 16 }}><Baby size={14} strokeWidth={2} /> Status Gizi Balita</div>
            <HBar value={d.anakNormal} max={stunMax} color={C.bright} label="Gizi baik" count={d.anakNormal} />
            <HBar value={d.anakRisiko} max={stunMax} color={C.gold} label="Gizi kurang" count={d.anakRisiko} />
            <HBar value={d.anakStunting} max={stunMax} color={C.red} label="Gizi buruk" count={d.anakStunting} />
            <HBar value={d.anakLebih} max={stunMax} color="var(--warna-info)" label="Gizi lebih" count={d.anakLebih} />
            <HBar value={d.anakBelumDitimbang} max={stunMax} color="var(--warna-tanah-lembut)" label="Belum ditimbang" count={d.anakBelumDitimbang} />
            <div style={{ fontSize: 11, color: "var(--warna-teks-lembut)", marginTop: 4 }}>
              Dari timbangan terakhir tiap anak ({sudahDitimbang} dari {d.anakTotal} anak sudah ditimbang).
            </div>
            <div style={{ marginTop: 14, padding: "10px 12px", background: d.anakStunting === 0 && sudahDitimbang > 0 ? "var(--warna-sukses-latar)" : "var(--warna-peringatan-latar)", borderRadius: 10, fontSize: 11, color: d.anakStunting === 0 && sudahDitimbang > 0 ? "var(--warna-sukses)" : "var(--warna-peringatan)", fontWeight: 600 }}>
              {sudahDitimbang === 0
                ? "Belum ada catatan timbangan, jadi status gizi belum bisa disimpulkan."
                : d.anakStunting === 0
                  ? "Tidak ada anak bergizi buruk pada timbangan terakhir."
                  : `${d.anakStunting} anak bergizi buruk dan perlu perhatian kader.`}
            </div>
          </div>
        </div>

        <div style={{ textAlign: "center", marginTop: 32, fontSize: 11, color: "var(--warna-teks-samar)", letterSpacing: "0.05em" }}>
          Catatan Kampung Ciburial RW 08 · diperbarui tiap 30 detik
        </div>
      </div>

      <style>{`
        @keyframes dashPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.2)}}
        @media(max-width:640px){
          .dash-stats-grid{
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 6px !important;
          }
          .dash-charts-grid{
            grid-template-columns: 1fr !important;
            gap: 10px !important;
          }
        }
        @media(max-width:380px){
          .dash-stats-grid{
            gap: 4px !important;
          }
        }
      `}</style>
    </section>
  );
}
