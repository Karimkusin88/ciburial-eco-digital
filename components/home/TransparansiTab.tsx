"use client";
import { useState, useEffect, useCallback } from "react";
import { Home, TreePine, Wheat, Soup, Recycle, Leaf, QrCode, Heart, Landmark, CheckCircle, Package, Truck, PartyPopper, XCircle, Search, MapPin, Zap, Eye, ShoppingCart, MessageSquare, Loader, Smartphone, FileText, CreditCard, Lock, ArrowRight, CornerDownRight, AlertCircle, BarChart2, Coins, Crypto, TrendingUp, TrendingDown, Target, Building, BookOpen, Lightbulb, Wifi, PenTool, Globe, Radio } from "@/components/ui/IkonTangan";
import { Transaksi, ALOKASI, fRp } from "./types";
import { SEABANK_REKENING } from "@/lib/konstanta";
import { kunciTahunBulan, labelBulan } from "@/lib/angka";
import { useBahasa } from "@/lib/bahasa";

// ─── RAB target tahap 1 ─────────────────────────────────────────────────────
const RAB_TARGET = 12_955_000;

// Progress RAB hanya menghitung dana yang memang untuk RAB tahap 1,
// yaitu pemasukan donasi. Pemasukan lain (Marketplace, Bank Sampah,
// Infak/Sedekah DKM, Lainnya) tetap tampil di total masuk/saldo, tetapi
// tidak menggelembungkan capaian RAB.
const KATEGORI_DANA_RAB = new Set([
  "Donasi Warga", "Donasi Online", "Donasi Institusi", "Donasi Perantau",
]);

// ─── Warna kategori alokasi ────────────────────────────────────────────────
const ALOKASI_COLORS = ["#2D5A40","#4A7C59","#B8943F","#1C3A2B","#6B4F3A","#8A7065"];

/* ══════════════════════════ CHART COMPONENTS ══════════════════════════════ */

// Area + Line chart – masuk vs keluar per bulan (6 bln terakhir)
function DanaFlowChart({ transaksi }: { transaksi: Transaksi[] }) {
  const W = 540, H = 160, PX = 48, PY = 20;

  // Kumpulkan per bulan dengan kunci "YYYY-MM" (label nama bulan saja
  // ambigu antar-tahun dan urutan sisipnya mengikuti urutan data yang
  // menurun, sehingga slice(-6) lama menampilkan bulan paling tua).
  const byMonth: Record<string, { masuk: number; keluar: number }> = {};
  transaksi.forEach(t => {
    const key = kunciTahunBulan(t.tanggal);
    if (!key) return;
    if (!byMonth[key]) byMonth[key] = { masuk: 0, keluar: 0 };
    byMonth[key][t.tipe] += t.jumlah;
  });

  // 6 bulan terbaru yang ada datanya, urut kronologis lama → baru.
  const entries = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([kunci, v]) => [labelBulan(kunci), v] as [string, { masuk: number; keluar: number }]);
  if (entries.length < 2) {
    return (
      <div style={{ height: H, display: "flex", alignItems: "center", justifyContent: "center", color: "#9A8C85", fontSize: 13 }}>
        Butuh min. 2 bulan data untuk chart
      </div>
    );
  }

  const maxV = Math.max(...entries.flatMap(([, v]) => [v.masuk, v.keluar])) * 1.15 || 1;
  const n = entries.length;
  const xStep = (W - PX * 2) / (n - 1);
  const yFn = (v: number) => PY + (H - PY * 2) * (1 - v / maxV);
  const pts = (key: "masuk" | "keluar") => entries.map(([, v], i) => ({ x: PX + i * xStep, y: yFn(v[key]), v: v[key] }));

  const masukPts = pts("masuk");
  const keluarPts = pts("keluar");
  const linePath = (ps: typeof masukPts) => ps.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");
  const areaPath = (ps: typeof masukPts) => `${linePath(ps)} L${ps[ps.length - 1].x},${H - PY} L${PX},${H - PY} Z`;

  return (
    <div>
      <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
        <defs>
          <linearGradient id="gMasuk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6FAF87" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#6FAF87" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="gKeluar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#C4533A" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#C4533A" stopOpacity="0.01" />
          </linearGradient>
        </defs>
        {/* Grid lines */}
        {[0.25, 0.5, 0.75, 1].map(f => (
          <line key={f} x1={PX} y1={yFn(maxV * (1 - f))} x2={W - PX} y2={yFn(maxV * (1 - f))}
            stroke="rgba(46,125,79,0.08)" strokeWidth={1} strokeDasharray="4 3" />
        ))}
        {/* Area masuk */}
        <path d={areaPath(masukPts)} fill="url(#gMasuk)" />
        <path d={linePath(masukPts)} fill="none" stroke="#6FAF87" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
        {/* Area keluar */}
        <path d={areaPath(keluarPts)} fill="url(#gKeluar)" />
        <path d={linePath(keluarPts)} fill="none" stroke="#C4533A" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="6 3" />
        {/* Dots + tooltip data */}
        {masukPts.map((p, i) => (
          <g key={`m${i}`}>
            <circle cx={p.x} cy={p.y} r={4} fill="#6FAF87" stroke="rgba(0,0,0,.4)" strokeWidth={1.5} />
          </g>
        ))}
        {keluarPts.map((p, i) => (
          <g key={`k${i}`}>
            <circle cx={p.x} cy={p.y} r={3.5} fill="#C4533A" stroke="rgba(0,0,0,.4)" strokeWidth={1.5} />
          </g>
        ))}
        {/* X labels */}
        {entries.map(([label], i) => (
          <text key={i} x={PX + i * xStep} y={H - 4} textAnchor="middle"
            fontSize={9} fill="rgba(46,125,79,0.45)" fontFamily="Inter,system-ui,sans-serif">
            {label}
          </text>
        ))}
        {/* Y label (max) */}
        <text x={PX - 6} y={PY + 4} textAnchor="end" fontSize={8} fill="rgba(46,125,79,0.35)" fontFamily="Inter,system-ui,sans-serif">
          {(maxV / 1e6).toFixed(1)}jt
        </text>
      </svg>
      {/* Legend */}
      <div style={{ display: "flex", gap: 20, justifyContent: "center", marginTop: 6 }}>
        {[{ color: "#6FAF87", label: "Dana Masuk" }, { color: "#C4533A", label: "Dana Keluar" }].map(l => (
          <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, color: "#5A4A40" }}>
            <div style={{ width: 22, height: 2.5, background: l.color, borderRadius: 99 }} />
            {l.label}
          </div>
        ))}
      </div>
    </div>
  );
}

// Donut chart – distribusi pengeluaran per kategori RAB
function AlokasiDonut({ transaksi }: { transaksi: Transaksi[] }) {
  const labelAlokasi = new Set(ALOKASI.map(a => a.label));
  const keluar = ALOKASI.map((a, i) => ({
    label: a.label,
    used: transaksi.filter(t => t.tipe === "keluar" && t.kategori === a.label).reduce((s, t) => s + t.jumlah, 0),
    color: ALOKASI_COLORS[i],
  })).filter(a => a.used > 0);
  // Pengeluaran kategori "Lainnya" (dan kategori tak dikenal) tetap
  // tampil sebagai satu irisan, bukan hilang dari distribusi.
  const lainUsed = transaksi
    .filter(t => t.tipe === "keluar" && !labelAlokasi.has(t.kategori))
    .reduce((s, t) => s + t.jumlah, 0);
  if (lainUsed > 0) keluar.push({ label: "Lainnya", used: lainUsed, color: "var(--warna-tanah-lembut)" });

  const totalUsed = keluar.reduce((s, a) => s + a.used, 0);
  if (totalUsed === 0) {
    return (
      <div style={{ height: 140, display: "flex", alignItems: "center", justifyContent: "center", color: "#9A8C85", fontSize: 13, textAlign: "center" }}>
        Belum ada pengeluaran<br />yang tercatat
      </div>
    );
  }

  const R = 50, CX = 70, CY = 70, SW = 18;
  const circ = 2 * Math.PI * R;
  let off = -circ * 0.25;
  const arcs = keluar.map(a => {
    const dash = circ * (a.used / totalUsed);
    const el = { ...a, dash, off };
    off += dash;
    return el;
  });

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
      <svg width={140} height={140} style={{ flexShrink: 0, overflow: "visible" }}>
        {/* Track */}
        <circle cx={CX} cy={CY} r={R} fill="none" stroke="rgba(46,125,79,0.08)" strokeWidth={SW} />
        {arcs.map((a, i) => (
          <circle key={i} cx={CX} cy={CY} r={R} fill="none" stroke={a.color} strokeWidth={SW}
            strokeDasharray={`${a.dash} ${circ - a.dash}`}
            strokeDashoffset={-a.off}
            style={{ transition: "stroke-dasharray 0.8s ease" }} />
        ))}
        <text x={CX} y={CY - 6} textAnchor="middle" fontSize={12} fontWeight="900" fill="#173D29" fontFamily="Inter,system-ui,sans-serif">
          {fRp(totalUsed).replace("Rp ", "")}
        </text>
        <text x={CX} y={CY + 9} textAnchor="middle" fontSize={8} fill="rgba(46,125,79,0.4)" fontFamily="Inter,system-ui,sans-serif">
          total keluar
        </text>
      </svg>
      <div style={{ flex: 1, minWidth: 160 }}>
        {keluar.map((a, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: a.color, flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 11, color: "#5A4A40", lineHeight: 1.3 }}>{a.label}</span>
            <span style={{ fontSize: 12, fontWeight: 800, color: a.color, whiteSpace: "nowrap" }}>
              {Math.round((a.used / totalUsed) * 100)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════ MAIN COMPONENT ════════════════════════════════ */

export default function TransparansiTab() {
  const [bahasa] = useBahasa();
  // Hanya data database; tidak ada transaksi contoh bawaan.
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [statusData, setStatusData] = useState<"memuat" | "ok" | "gagal">("memuat");
  const [live, setLive] = useState(false);
  const [updated, setUpdated] = useState("");
  const [fTipe, setFTipe] = useState<"semua" | "masuk" | "keluar">("semua");

  // ── Fetch & real-time subscribe ──────────────────────────────────────────
  const fetchData = useCallback(async () => {
    // Buku kas lewat API server: tabel transaksi tidak bisa dibaca
    // anon lagi sejak audit RLS.
    try {
      const res = await fetch("/api/transparansi");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) { setStatusData("gagal"); setLive(false); return; }
      // Kosong dari database berarti memang belum ada transaksi tercatat.
      setTransaksi((json.transaksi ?? []) as Transaksi[]);
    } catch { setStatusData("gagal"); setLive(false); return; }
    setStatusData("ok");
    setLive(true);
    setUpdated(new Date().toLocaleTimeString("id-ID"));
  }, []);

  useEffect(() => {
    fetchData();
    // Polling berkala menggantikan realtime anon yang tertutup RLS.
    const t = setInterval(fetchData, 15000);
    return () => clearInterval(t);
  }, [fetchData]);

  // ── Computed ─────────────────────────────────────────────────────────────
  const totMasuk  = transaksi.filter(t => t.tipe === "masuk").reduce((s, t) => s + t.jumlah, 0);
  const totKeluar = transaksi.filter(t => t.tipe === "keluar").reduce((s, t) => s + t.jumlah, 0);
  const saldo     = totMasuk - totKeluar;
  const danaRab   = transaksi
    .filter(t => t.tipe === "masuk" && KATEGORI_DANA_RAB.has(t.kategori))
    .reduce((s, t) => s + t.jumlah, 0);
  const pctTarget = Math.min(100, (danaRab / RAB_TARGET) * 100);
  const txFil     = fTipe === "semua" ? transaksi : transaksi.filter(t => t.tipe === fTipe);

  // Style helpers - Heroic colors
  const C = { green: "#178A4C", bright: "#7FC79B", gold: "#A9761F", red: "#C4533A", dark: "#173D29", cream: "#FAF6EC" };
  const card = (bg: string): React.CSSProperties => ({
    background: bg, border: "1.5px solid rgba(46,125,79,.15)",
    borderRadius: 16, padding: "clamp(16px, 4vw, 24px) clamp(16px, 4vw, 20px)", transition: "all 0.35s cubic-bezier(.22,1,.36,1)", cursor: "pointer"
  });

  return (
    <div className="pi" style={{ paddingTop: "clamp(60px,8vw,100px)", paddingBottom: "clamp(60px,8vw,100px)", background: "linear-gradient(135deg,rgba(250,248,243,.5) 0%,rgba(255,254,249,.8) 100%)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 56 }}>
          <div style={{ display: "inline-flex", alignItems: "center", gap: 8, background: "rgba(111,175,135,.1)", border: "1.5px solid rgba(46,125,79,.2)", borderRadius: 99, padding: "clamp(4px, 1vw, 6px) clamp(12px, 3vw, 16px)", marginBottom: 20 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: live ? "#178A4C" : "#9A8C85", animation: live ? "pulse-glow 2s infinite" : "none", boxShadow: live ? "0 0 12px rgba(46,125,79,.6)" : "none" }} />
            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 10, fontWeight: 700, color: live ? "#178A4C" : "#9A8C85", letterSpacing: ".15em", textTransform: "uppercase" }}>
              {statusData === "gagal"
                ? <div style={{display:"flex", alignItems:"center", gap:6}}><AlertCircle size={14} strokeWidth={2}/> Data gagal dimuat</div>
                : live ? <><Radio size={12} strokeWidth={2} /> Live · {updated}</>
                : <div style={{display:"flex", alignItems:"center", gap:6}}><Loader size={14} strokeWidth={2}/> Memuat data…</div>}
            </span>
          </div>
          <div style={{ display: "inline-block", width: "44px", height: "3px", background: "linear-gradient(90deg, #178A4C, #7FC79B)", borderRadius: "99px", boxShadow: "0 0 16px rgba(46,125,79,.4)", marginBottom: "20px" }} />
          <h1 className="fnt" style={{ fontSize: "clamp(32px,5vw,56px)", fontWeight: 300, background: "linear-gradient(135deg,#173D29,#178A4C)", backgroundClip: "text", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", lineHeight: 1.1, letterSpacing: "-.03em", marginBottom: 12 }}>
            {bahasa === "en" ? <>Village Fund<br />Transparency</> : <>Transparansi<br />Dana Kampung</>}
          </h1>
        </div>

        {statusData !== "ok" && (
          <div role="status" style={{ marginBottom: 20, padding: "14px 18px", borderRadius: 14, fontSize: 14, lineHeight: 1.6,
            background: statusData === "gagal" ? "rgba(184,72,48,.08)" : "rgba(46,125,79,.07)",
            border: `1.5px solid ${statusData === "gagal" ? "rgba(184,72,48,.3)" : "rgba(46,125,79,.2)"}`,
            color: statusData === "gagal" ? "#8B3A24" : "#2D5A40" }}>
            {statusData === "gagal"
              ? "Data transaksi gagal dimuat dari server, jadi angka di bawah belum bisa dipercaya. Muat ulang halaman ini sebentar lagi."
              : "Memuat data transaksi dari server…"}
          </div>
        )}
        {statusData === "ok" && transaksi.length === 0 && (
          <div role="status" style={{ marginBottom: 20, padding: "14px 18px", borderRadius: 14, fontSize: 14, lineHeight: 1.6, background: "rgba(46,125,79,.07)", border: "1.5px solid rgba(46,125,79,.2)", color: "#2D5A40" }}>
            Belum ada transaksi yang tercatat di database. Angka nol di bawah adalah keadaan sebenarnya, bukan data contoh.
          </div>
        )}

        {/* KPI Cards - Heroic */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "clamp(8px, 2vw, 18px)", marginBottom: 28 }} className="kpi-grid">
          {[
            { label: "Total Masuk", val: fRp(totMasuk), icon: <TrendingUp size={18} strokeWidth={1.5} />, color: "#173D29", valColor: "#178A4C", bg: "linear-gradient(135deg,rgba(111,175,135,.08) 0%,rgba(46,125,79,.04) 100%)", border: "rgba(46,125,79,.2)" },
            { label: "Total Keluar", val: fRp(totKeluar), icon: <TrendingDown size={18} strokeWidth={1.5} />, color: "#173D29", valColor: "#B8472F", bg: "linear-gradient(135deg,rgba(248,113,113,.08) 0%,rgba(248,113,113,.02) 100%)", border: "rgba(248,113,113,.2)" },
            { label: "Saldo Dana", val: fRp(saldo), icon: <Coins size={18} strokeWidth={1.5} color="currentColor" />, color: "#173D29", valColor: "#178A4C", bg: "linear-gradient(135deg,rgba(255,254,249,.8) 0%,rgba(232,245,238,.4) 100%)", border: "rgba(46,125,79,.15)" },
            { label: "Target RAB", val: fRp(RAB_TARGET), icon: <Target size={18} strokeWidth={1.5} color="currentColor" />, color: "#173D29", valColor: "#9B7D4C", bg: "linear-gradient(135deg,rgba(184,148,63,.1) 0%,rgba(184,148,63,.04) 100%)", border: "rgba(184,148,63,.2)" },
          ].map((c, i) => (
            <div key={i} style={{ 
              minWidth: 0,
              background: c.bg, 
              border: `1.5px solid ${c.border}`,
              borderRadius: 12, 
              padding: "clamp(12px, 3vw, 28px) clamp(10px, 2.5vw, 22px)", 
              position: "relative", 
              overflow: "hidden",
              transition: "all 0.35s cubic-bezier(.22,1,.36,1)",
              cursor: "pointer",
              transform: "translateY(0)"
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.transform = "translateY(-4px)";
              (e.currentTarget as HTMLElement).style.boxShadow = "0 12px 36px rgba(46,125,79,.1)";
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
              (e.currentTarget as HTMLElement).style.boxShadow = "0 0 0 transparent";
            }}
            >
              <div style={{ fontSize: "clamp(7px, 1.8vw, 10px)", fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", color: "#173D29", marginBottom: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.label}</div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 4 }}>
                <div className="fnt" style={{ fontSize: "clamp(12px,3vw,24px)", fontWeight: 700, color: c.valColor || c.color, lineHeight: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.val}</div>
                <span style={{ fontSize: "clamp(14px, 3vw, 24px)", opacity: 0.7, flexShrink: 0 }}>{c.icon}</span>
              </div>
            </div>
          ))}
        </div>

        {/* ── Progress RAB Tahap 1 - Heroic ── */}
        <div style={{ background: "linear-gradient(135deg,rgba(255,254,249,.9),rgba(232,245,238,.5))", border: "1.5px solid rgba(46,125,79,.15)", borderRadius: 16, padding: "clamp(24px, 6vw, 32px) clamp(20px, 5vw, 28px)", marginBottom: 32, transition: "all 0.35s ease" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 20, flexWrap: "wrap", gap: 16 }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", color: "#178A4C", marginBottom: 6 }}><Target size={24} strokeWidth={1.5} />Target RAB Tahap 1 (20 Titik PJU)</div>
              <div style={{ fontSize: 14, color: "#5A4A40", fontWeight: 500 }}>
                Terkumpul dari donasi RAB <strong style={{ color: "#178A4C" }}>{fRp(danaRab)}</strong> dari <strong>{fRp(RAB_TARGET)}</strong>
              </div>
            </div>
            <div className="fnt" style={{ fontSize: "clamp(32px,5vw,48px)", fontWeight: 300, color: "#178A4C", letterSpacing: "-.02em", lineHeight: 1 }}>
              {pctTarget.toFixed(1)}<span style={{ fontSize: "0.4em", opacity: 0.7 }}>%</span>
            </div>
          </div>
          
          {/* Progress bar with glow */}
          <div style={{ background: "rgba(46,125,79,.1)", borderRadius: 99, height: 10, overflow: "hidden", position: "relative", marginBottom: 20, boxShadow: "inset 0 1px 3px rgba(46,125,79,.1)" }}>
            <div style={{
              width: `${pctTarget}%`, 
              height: "100%", 
              borderRadius: 99,
              background: `linear-gradient(90deg, #178A4C 0%, #7FC79B 100%)`,
              transition: "width 1.2s cubic-bezier(.22,1,.36,1)",
              boxShadow: `0 0 16px rgba(46,125,79,.5), inset 0 1px 2px rgba(46,125,79,.2)`,
            }} />
          </div>
          
          {/* Milestones */}
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
            {[25, 50, 75, 100].map(m => (
              <div key={m} style={{ textAlign: "center", flex: 1 }}>
                <div style={{ width: "100%", height: 3, background: "rgba(46,125,79,.1)", margin: "0 auto 6px", borderRadius: 2 }} />
                <span style={{ fontSize: 10, color: pctTarget >= m ? "#178A4C" : "#9A8C85", fontWeight: 700, letterSpacing: ".05em" }}>{m}%</span>
              </div>
            ))}
          </div>
          
          {/* Sisa target info */}
          {danaRab < RAB_TARGET && (
            <div style={{ padding: "clamp(8px, 2vw, 12px) clamp(12px, 3vw, 16px)", background: "linear-gradient(135deg,rgba(184,148,63,.1) 0%,rgba(184,148,63,.05) 100%)", border: "1.5px solid rgba(184,148,63,.2)", borderRadius: 12, fontSize: 13, color: "#178A4C", fontWeight: 500, display: "flex", alignItems: "center", gap: 10 }}>
              <span><PartyPopper size={16} /></span>
              <span>Masih butuh <strong>{fRp(RAB_TARGET - danaRab)}</strong> untuk tahap 1</span>
            </div>
          )}
        </div>

        {/* ── 2-col: Flow Chart + Alokasi Donut ── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 200px),1fr))", gap: "clamp(12px, 2.5vw, 20px)", marginBottom: 24 }} className="chart-grid">

          {/* Area chart: performa aliran dana */}
          <div style={{ ...card("linear-gradient(135deg,rgba(255,254,249,.9),rgba(232,245,238,.5))") }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", color: "#178A4C", marginBottom: 20 }}><TrendingUp size={24} strokeWidth={1.5} />Performa Aliran Dana (Per Bulan)</div>
            <DanaFlowChart transaksi={transaksi} />
          </div>

          {/* Donut: distribusi pengeluaran RAB */}
          <div style={{ ...card("linear-gradient(135deg,rgba(255,254,249,.9),rgba(232,245,238,.5))") }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", color: "#178A4C", marginBottom: 20 }}>Distribusi Pengeluaran per Program</div>
            <AlokasiDonut transaksi={transaksi} />
          </div>
        </div>

        {/* ── Rincian Alokasi RAB Tahap 1 ── */}
        <div style={{ marginBottom: 24 }}>
          <div style={{ fontSize: 11, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", color: "#178A4C", marginBottom: 14 }}>Rincian Alokasi Dana Tahap 1</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 160px),1fr))", gap: "clamp(10px, 2vw, 20px)" }} className="alokasi-grid">
            {ALOKASI.map((item, i) => {
              const used = transaksi.filter(t => t.tipe === "keluar" && t.kategori === item.label).reduce((s, t) => s + t.jumlah, 0);
              const pct = Math.min(100, (used / item.target) * 100);
              const sisa = item.target - used;
              const col = ALOKASI_COLORS[i];
              return (
                <div key={i} style={{ minWidth: 0, ...card("linear-gradient(135deg,rgba(255,254,249,.9),rgba(232,245,238,.5))"), padding: "clamp(12px, 3vw, 20px)", borderRadius: 12 }}>
                  <div style={{ display: "flex", gap: 8, alignItems: "flex-start", marginBottom: 10 }}>
                    <span style={{ fontSize: "clamp(16px, 4vw, 22px)", lineHeight: 1, marginTop: 1 }}>{item.icon}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "clamp(10px, 2.5vw, 12px)", fontWeight: 700, color: "#173D29", lineHeight: 1.3, marginBottom: 2 }}>{item.label}</div>
                      <div style={{ fontSize: "clamp(9px, 2.2vw, 10px)", color: "#5A4A40", lineHeight: 1.3 }}>{item.desc}</div>
                    </div>
                    <span style={{ fontSize: "clamp(12px, 3vw, 16px)", fontWeight: 900, color: col, whiteSpace: "nowrap", lineHeight: 1 }}>{Math.round(pct)}%</span>
                  </div>
                  {/* Progress */}
                  <div style={{ background: "rgba(46,125,79,.08)", borderRadius: 99, height: 6, overflow: "hidden", marginBottom: 8 }}>
                    <div style={{
                      width: `${pct}%`, height: "100%", borderRadius: 99, background: col,
                      transition: "width 1.2s cubic-bezier(.34,1.1,.64,1)",
                      boxShadow: pct > 0 ? `0 0 6px ${col}60` : "none",
                    }} />
                  </div>
                  {/* Angka */}
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "clamp(9px, 2.2vw, 11px)", marginBottom: 2 }}>
                    <span style={{ color: col, fontWeight: 700 }}>{fRp(used)}</span>
                    <span style={{ color: "#5A4A40", fontWeight: 500 }}>{fRp(sisa)} sisa</span>
                  </div>
                  {/* Target */}
                  <div style={{ fontSize: "clamp(8px, 2vw, 10px)", color: "#9A8C85" }}>Target: {fRp(item.target)}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Riwayat Transaksi ── */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, flexWrap: "wrap", gap: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".1em", color: "#178A4C" }}>Riwayat Transaksi ({txFil.length})</div>
            <div style={{ display: "flex", gap: 8 }}>
              {(["semua", "masuk", "keluar"] as const).map(f => (
                <button key={f} onClick={() => setFTipe(f)} style={{
                  padding: "clamp(6px, 2vw, 8px) clamp(12px, 3vw, 16px)", fontSize: 11, fontWeight: 700, letterSpacing: ".07em", textTransform: "uppercase",
                  border: fTipe === f ? "1.5px solid #178A4C" : "1.5px solid rgba(46,125,79,.2)", borderRadius: 8, cursor: "pointer", transition: "all 0.3s",
                  background: fTipe === f ? "linear-gradient(135deg,#178A4C,#7FC79B)" : "rgba(255,254,249,.8)",
                  color: fTipe === f ? "#FFF" : "#173D29",
                  boxShadow: fTipe === f ? "0 4px 12px rgba(46,125,79,.2)" : "none",
                }}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div style={{ background: "linear-gradient(135deg,rgba(255,254,249,.95),rgba(232,245,238,.5))", border: "1.5px solid rgba(46,125,79,.12)", borderRadius: 16, overflow: "hidden" }}>
            {/* Mobile: kartu per transaksi, keterangan lega tidak kepotong */}
            <div className="tx-kartu-mobile">
              {txFil.map(t => (
                <article key={t.id} style={{ padding: "14px 16px", borderBottom: "1px solid rgba(46,125,79,.1)", display: "flex", gap: 12, alignItems: "flex-start" }}>
                  <span aria-hidden style={{ flexShrink: 0, width: 34, height: 34, borderRadius: "50%", display: "grid", placeItems: "center", fontSize: 15, fontWeight: 800,
                    background: t.tipe === "masuk" ? "rgba(111,175,135,.18)" : "rgba(184,72,48,.14)",
                    color: t.tipe === "masuk" ? "#178A4C" : "#B8472F" }}>{t.tipe === "masuk" ? "↓" : "↑"}</span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}>
                      <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: "#173D29", lineHeight: 1.45, overflowWrap: "anywhere" }}>{t.keterangan}</p>
                      <strong style={{ flexShrink: 0, fontSize: 14, whiteSpace: "nowrap", color: t.tipe === "masuk" ? "#178A4C" : "#B8472F" }}>
                        {t.tipe === "masuk" ? "+" : "−"}{fRp(t.jumlah)}
                      </strong>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginTop: 7 }}>
                      <span style={{ fontSize: 11.5, color: "#5A4A40" }}>
                        {new Date(t.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                      <span style={{ padding: "2px 9px", background: "rgba(46,125,79,.08)", borderRadius: 99, fontSize: 11, fontWeight: 600, color: "#178A4C" }}>{t.kategori}</span>
                      <span style={{ padding: "2px 9px", borderRadius: 99, fontSize: 11, fontWeight: 700,
                        background: t.tipe === "masuk" ? "rgba(111,175,135,.15)" : "rgba(184,72,48,.15)",
                        color: t.tipe === "masuk" ? "#178A4C" : "#B8472F" }}>{t.tipe === "masuk" ? "Masuk" : "Keluar"}</span>
                    </div>
                  </div>
                </article>
              ))}
              {txFil.length === 0 && (
                <p style={{ margin: 0, padding: "32px 16px", textAlign: "center", color: "#9A8C85", fontSize: 13 }}>{statusData === "memuat" ? "Memuat transaksi…" : statusData === "gagal" ? "Transaksi gagal dimuat. Coba muat ulang halaman." : "Belum ada transaksi tercatat."}</p>
              )}
            </div>
            <div className="tx-tabel-desktop" style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'Inter',system-ui,sans-serif" }}>
                <thead>
                  <tr style={{ borderBottom: "1.5px solid rgba(46,125,79,.12)" }}>
                    {["Tanggal", "Keterangan", "Kategori", "Tipe", "Jumlah"].map((h, i) => (
                      <th key={h} style={{ padding: "clamp(10px, 3vw, 14px) clamp(12px, 3vw, 16px)", fontSize: 10, fontWeight: 800, letterSpacing: ".1em", textTransform: "uppercase", color: "#178A4C", textAlign: i === 4 ? "right" : "left", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {txFil.map((t, i) => (
                    <tr key={t.id} style={{ borderBottom: i < txFil.length - 1 ? "1px solid rgba(46,125,79,.1)" : "none", transition: "background .15s" }}
                      onMouseEnter={e => (e.currentTarget.style.background = "rgba(46,125,79,.05)")}
                      onMouseLeave={e => (e.currentTarget.style.background = "transparent")}>
                      <td style={{ padding: "clamp(10px, 3vw, 13px) clamp(12px, 3vw, 16px)", fontSize: 12, color: "#5A4A40", whiteSpace: "nowrap", fontWeight: 500 }}>
                        {new Date(t.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                      </td>
                      <td style={{ padding: "clamp(10px, 3vw, 13px) clamp(12px, 3vw, 16px)", fontSize: 13, color: "#173D29", maxWidth: 240, fontWeight: 500 }}>{t.keterangan}</td>
                      <td style={{ padding: "clamp(10px, 3vw, 13px) clamp(12px, 3vw, 16px)" }}>
                        <span style={{ padding: "clamp(4px, 1vw, 4px) clamp(8px, 2vw, 12px)", background: "rgba(46,125,79,.08)", borderRadius: 8, fontSize: 11, fontWeight: 600, color: "#178A4C", whiteSpace: "nowrap" }}>
                          {t.kategori}
                        </span>
                      </td>
                      <td style={{ padding: "clamp(10px, 3vw, 13px) clamp(12px, 3vw, 16px)" }}>
                        <span style={{
                          padding: "clamp(4px, 1vw, 4px) clamp(8px, 2vw, 12px)", borderRadius: 8, fontSize: 11, fontWeight: 700, whiteSpace: "nowrap",
                          background: t.tipe === "masuk" ? "rgba(111,175,135,.15)" : "rgba(184,72,48,.15)",
                          color: t.tipe === "masuk" ? "#178A4C" : "#B8472F",
                        }}>
                          {t.tipe === "masuk" ? "↑ Masuk" : "↓ Keluar"}
                        </span>
                      </td>
                      <td style={{ padding: "clamp(10px, 3vw, 13px) clamp(12px, 3vw, 16px)", textAlign: "right", fontWeight: 700, whiteSpace: "nowrap", fontSize: 13, color: t.tipe === "masuk" ? "#178A4C" : "#B8472F" }}>
                        {t.tipe === "masuk" ? "+" : "−"}{fRp(t.jumlah)}
                      </td>
                    </tr>
                  ))}
                  {txFil.length === 0 && (
                    <tr><td colSpan={5} style={{ padding: "clamp(24px, 6vw, 40px)", textAlign: "center", color: "#9A8C85", fontSize: 13 }}>{statusData === "memuat" ? "Memuat transaksi…" : statusData === "gagal" ? "Transaksi gagal dimuat. Coba muat ulang halaman." : "Belum ada transaksi tercatat."}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {/* Footer */}
            <div style={{ padding: "clamp(10px, 3vw, 14px) clamp(16px, 4vw, 22px)", borderTop: "1px solid rgba(46,125,79,.12)", display: "flex", justifyContent: "flex-end", gap: 24, flexWrap: "wrap" }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#178A4C" }}>Masuk: {fRp(totMasuk)}</span>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#B8472F" }}>Keluar: {fRp(totKeluar)}</span>
              <span style={{ fontSize: 13, fontWeight: 900, color: "#173D29" }}>Saldo: {fRp(saldo)}</span>
            </div>
          </div>

          <div style={{ marginTop: 16, padding: "clamp(10px, 3vw, 13px) clamp(14px, 4vw, 18px)", background: "rgba(184,148,63,.08)", border: "1px solid rgba(184,148,63,.2)", borderRadius: 13, display: "flex", gap: 10, alignItems: "flex-start" }}>
            <span style={{ fontSize: 16 }}>ℹ️</span>
            <div style={{ fontSize: 12, lineHeight: 1.7, color: "#7A6B5D" }}>
              Pertanyaan terkait keuangan: <strong>ciburial.smarthub@gmail.com</strong>
            </div>
          </div>

          {/* METODE DONASI & WALLET */}
          <div style={{ marginTop: 40, padding: 0 }}>
            <h3 className="fnt" style={{ fontSize: 24, fontWeight: 300, color: "#173D29", marginBottom: 24, borderBottom: "2px solid rgba(46,125,79,.2)", paddingBottom: "clamp(8px, 2vw, 12px)" }}>Metode Donasi & Penerima</h3>
            
            <div className="donasi-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 260px), 1fr))", gap: "clamp(14px, 3vw, 20px)" }}>
              {[
                { 
                  icon: <Smartphone size={24} strokeWidth={1.5} />, 
                  title: "QRIS & E-Wallet", 
                  desc: "Donasi instan melalui Midtrans (dukungan semua e-wallet populer)",
                  detail: "Klik tombol 'Donasi' di halaman utama"
                },
                { 
                  icon: <Landmark size={24} strokeWidth={1.5} />, 
                  title: "Transfer Bank", 
                  desc: "Rekening resmi untuk donasi melalui perbankan",
                  detail: `SeaBank: ${SEABANK_REKENING}\na.n Ubay Rahmat H`,
                  copyText: SEABANK_REKENING
                },
                { 
                  icon: <Crypto size={24} strokeWidth={1.5} />, 
                  title: "Crypto (EVM)", 
                  desc: "Donasi via jaringan blockchain (Ethereum, BSC, Polygon, dll)",
                  detail: "0x71723715478b344164e992b49ae1fceb6467888b",
                  copyText: "0x71723715478b344164e992b49ae1fceb6467888b"
                },
                { 
                  icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/a4/Paypal_2014_logo.png" alt="PayPal" width={24} height={24} style={{ objectFit: "contain" }} />, 
                  title: "PayPal", 
                  desc: "Donasi internasional via PayPal Checkout, tercatat otomatis di buku kas (rupiah perkiraan, saldo tetap dolar)",
                  detail: "Klik PayPal di bagian donasi halaman utama atau Proposal"
                }
              ].map((m, i) => (
                <div key={i} style={{ padding: "clamp(16px, 4vw, 20px)", background: "rgba(46,125,79,.04)", border: "1.5px solid rgba(46,125,79,.12)", borderRadius: 14, display: "flex", flexDirection: "column", gap: 12 }}>
                  <div style={{ fontSize: 32 }}>{m.icon}</div>
                  <div>
                    <h4 style={{ fontSize: 14, fontWeight: 700, color: "#173D29", marginBottom: 6 }}>{m.title}</h4>
                    <p style={{ fontSize: 12, color: "#5A4A40", lineHeight: 1.6, marginBottom: 10 }}>{m.desc}</p>
                    <div style={{ padding: "clamp(8px, 2vw, 12px)", background: "rgba(255,255,255,.6)", borderRadius: 8, border: "1px solid rgba(46,125,79,.1)", fontSize: 12, color: "#173D29", fontFamily: "monospace", fontWeight: 500, lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-all" }}>
                      {m.detail}
                    </div>
                    {m.copyText && (
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          navigator.clipboard.writeText(m.copyText!);
                          alert("Disalin: " + m.copyText);
                        }}
                        style={{ marginTop: 8, background: "rgba(46,125,79,.1)", border: "none", color: "#173D29", padding: "6px 12px", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
                      >
                        SALIN
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <style>{`@keyframes dashPulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.5;transform:scale(1.2)}}
        .tx-kartu-mobile{display:none}
        @media (max-width:640px){.tx-kartu-mobile{display:block}.tx-tabel-desktop{display:none}}`}</style>
    </div>
  );
}
