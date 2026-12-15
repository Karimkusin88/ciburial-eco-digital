"use client";
import { useState, useEffect, useRef } from "react";
import { 
  Shield, CreditCard, CheckCircle, Clock, Users, Calendar, 
  Scan, Power, X, Sparkles, Moon, Info, ChevronRight, Zap, Edit2
} from "@/components/ui/IkonTangan";

// Poin ditampilkan dari respons server, bukan angka tetap di layar.

// ─── CARA KERJA ──────────────────────────────────────────────────────────────
function CaraKerja() {
  const steps = [
    { i: "01", t: "Siaga petugas", d: "Petugas ronda bersiap di pos dengan perlengkapan patroli.", icon: <Shield size={16} /> },
    { i: "02", t: "Tempel kartu", d: "Tempelkan Kartu Warga pada sensor NFC di HP.", icon: <CreditCard size={16} /> },
    { i: "03", t: "Tercatat", d: "Sistem mencatat kehadiran & waktu patroli secara real-time.", icon: <CheckCircle size={16} /> },
    { i: "04", t: "Poin ronda", d: "Petugas yang aktif akan mendapatkan poin apresiasi warga.", icon: <Sparkles size={16} /> },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 14, marginTop: 24 }}>
      {steps.map(s => (
        <div key={s.i} className="glass-card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
            <div style={{ fontSize: 9, fontWeight: 900, color: "var(--warna-aksi)", opacity: 0.6 }}>Langkah {s.i}</div>
            <div style={{ color: "var(--warna-aksi)", opacity: 0.8 }}>{s.icon}</div>
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-utama)", marginBottom: 4 }}>{s.t}</div>
          <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>{s.d}</div>
        </div>
      ))}
    </div>
  );
}

export default function RondaKioskPage() {
  const [jadwal, setJadwal] = useState<any[]>([]);
  const [activeJadwal, setActiveJadwal] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<{ nama: string; poin: number; sudah: boolean; waktu: string } | null>(null);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [jam, setJam] = useState(new Date());
  const [hadir, setHadir] = useState<any[]>([]);
  const nfcRef = useRef<any>(null);

  useEffect(() => {
    const t = setInterval(() => setJam(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast({ msg: "", ok: true }), 4000);
  }

  async function fetchAll() {
    try {
      const res = await fetch("/api/ronda");
      const data = await res.json().catch(() => ({}));
      const list = data.jadwal ?? [];
      setJadwal(list);
      if (list.length > 0 && !activeJadwal) {
        const hariIni = new Date().toISOString().split("T")[0];
        const todayJ = list.find((jd: any) => jd.tanggal === hariIni);
        setActiveJadwal(todayJ ? todayJ.id : list[0].id);
      }
    } catch {}
  }

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    if (!activeJadwal) return;
    fetch(`/api/ronda?jadwal_id=${activeJadwal}`)
      .then(r => r.json())
      .then(data => { if (data.hadir) setHadir(data.hadir); })
      .catch(() => {});
  }, [activeJadwal, lastScan]);

  async function catatAbsensi(nfcId: string) {
    if (!activeJadwal) return showToast("Tidak ada jadwal ronda aktif.", false);
    try {
      const res = await fetch("/api/ronda/absensi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcId, jadwal_id: activeJadwal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(data.error || "Kartu warga tidak ditemukan.", false);
      const waktu = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      const poin = Number(data.poin) || 0;
      setLastScan({ nama: data.nama, poin, sudah: !!data.poin_sudah_hari_ini, waktu });
      showToast(data.poin_sudah_hari_ini
        ? `${data.nama} tercatat hadir. Poin ronda hari ini sudah diterima sebelumnya, jadi tidak ditambah lagi.`
        : `${data.nama} tercatat hadir. Poin +${poin}.`);
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Browser ini belum mendukung NFC. Gunakan Chrome Android.", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      ndef.addEventListener("reading", ({ serialNumber }: any) => {
        catatAbsensi(serialNumber.replace(/:/g, "").toUpperCase());
      });
    } catch { showToast("Gagal mengaktifkan NFC.", false); }
  }

  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch {}
    setScanning(false);
  }

  // Selesai: kembali ke layar awal (pemindai mati, nama terakhir dibersihkan).
  function selesai() {
    stopNFC();
    setLastScan(null);
  }

  // Kiosk bersama: nama + poin terakhir hilang sendiri setelah 30 detik,
  // pemindai yang dibiarkan menyala mati setelah 2 menit tanpa absensi.
  useEffect(() => {
    if (!lastScan) return;
    const t = setTimeout(() => setLastScan(null), 30000);
    return () => clearTimeout(t);
  }, [lastScan]);
  useEffect(() => {
    if (!scanning) return;
    const t = setTimeout(() => { stopNFC(); setLastScan(null); }, 120000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning, lastScan]);

  const activeJadwalData = jadwal.find(j => j.id === activeJadwal);

  return (
    <div className="ronda-page" style={{
      minHeight: "100vh",
      fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
      color: "var(--warna-teks)",
      display: "flex",
      flexDirection: "column",
      position: "relative",
    }}>
      <style>{`

        /* --- Ambient background blobs --- */
        @keyframes blob-drift {
          0%, 100% { transform: translate(0,0) scale(1); }
          33% { transform: translate(20px,-30px) scale(1.05); }
          66% { transform: translate(-15px,20px) scale(0.97); }
        }

        /* --- NFC Pulse rings --- */
        @keyframes pulse-ring {
          0%  { transform: scale(0.85); opacity: 0.75; }
          100% { transform: scale(1.7);  opacity: 0; }
        }
        @keyframes pulse-ring2 {
          0%  { transform: scale(0.85); opacity: 0.45; }
          100% { transform: scale(2.3);  opacity: 0; }
        }
        @keyframes pulse-ring3 {
          0%  { transform: scale(0.85); opacity: 0.2; }
          100% { transform: scale(3.0);  opacity: 0; }
        }

        /* --- Micro animations --- */
        @keyframes slide-up   { from { transform:translateY(14px); opacity:0 } to { transform:translateY(0); opacity:1 } }
        @keyframes fade-in    { from { opacity:0 } to { opacity:1 } }
        @keyframes blink      { 0%,100%{opacity:1} 50%{opacity:0.15} }
        @keyframes scan-sweep { 0%{top:0%} 100%{top:100%} }
        @keyframes colon-blink { 0%,100%{opacity:1} 50%{opacity:0.25} }

        .ronda-btn { transition: all 0.22s cubic-bezier(.22,1,.36,1); cursor:pointer; border:none; }
        .ronda-btn:hover  { transform:translateY(-2px); filter:brightness(1.1); }
        .ronda-btn:active { transform:translateY(0) scale(0.97); }

        .glass-card {
          background: var(--warna-permukaan);
          border: 1px solid var(--warna-garis);
          border-radius: 18px;
          box-shadow: var(--bayangan-kartu);
        }
        .glass-card-green {
          background: var(--warna-sukses-latar);
          border: 1px solid var(--warna-garis);
          border-radius: 18px;
        }
        .ronda-page{padding-bottom:96px}
        @media(max-width:640px){
          .ronda-header{display:grid!important;grid-template-columns:1fr auto;align-items:start!important}
          .ronda-jam{grid-column:1/-1;order:3;text-align:left!important;margin-top:6px}
          .ronda-jam>div:last-child{justify-content:flex-start!important}
        }
        @media(min-width:1024px){.ronda-page{padding-bottom:40px}}

        select, select option { background:var(--warna-permukaan) !important; color:var(--warna-teks); }
        ::-webkit-scrollbar { width:3px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(46,125,79,0.2); border-radius:2px; }

        /* Responsive two-column */
        .kiosk-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 16px;
          width:100%; max-width:1152px; margin-left:auto; margin-right:auto;
          padding: 0 clamp(16px, 4vw, 24px) clamp(16px, 4vw, 24px);
          align-items:start;
        }
        @media (max-width: 768px) {
          .kiosk-grid { grid-template-columns: 1fr; padding: 0 16px 16px; }
        }
        .col-scroll { display:flex; flex-direction:column; gap:14px; }
      `}</style>

      {/* ── Toast ── */}
      {toast.msg && (
        <div style={{ position:"fixed", top:20, left:"50%", transform:"translateX(-50%)", background: toast.ok ? "var(--warna-aksi)" : "var(--warna-bahaya)", color:"#FAF7F1", padding:"12px 26px", borderRadius:100, zIndex:9999, fontSize:13, fontWeight:600, letterSpacing:".02em", animation:"slide-up 0.3s ease", backdropFilter:"blur(24px)", border:`1px solid ${toast.ok ? "rgba(111,175,135,0.3)" : "rgba(255,100,100,0.3)"}`, maxWidth:"90vw", textAlign:"center", boxShadow:"var(--bayangan-angkat)", display:"flex", alignItems:"center", gap:10 }}>
          {toast.ok ? <CheckCircle size={18} /> : <Info size={18} />}
          {toast.msg}
        </div>
      )}

      {/* ══════════════════════════════════════
          TOP BAR — Logo · Clock · Date
      ══════════════════════════════════════ */}
      <header className="ronda-header" style={{ position:"relative", zIndex:1, width:"100%", maxWidth:1152, margin:"0 auto", padding:"24px clamp(16px, 4vw, 24px) 0", display:"flex", alignItems:"center", justifyContent:"space-between", gap:16, flexWrap:"wrap", flexShrink:0 }}>
        {/* Brand */}
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: "var(--warna-sukses-latar)", border:"1px solid var(--warna-garis)", width: 48, height: 48, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-aksi)" }}>
            <Shield size={28} />
          </div>
          <div>
            <div style={{ fontSize:12, fontWeight:600, color:"var(--warna-teks-lembut)" }}>Ciburial Eco Digital</div>
            <div className="fnt" style={{ fontSize:"clamp(26px,4vw,34px)", fontWeight:500, color:"var(--warna-utama)", lineHeight:1.1, marginTop:2 }}>
              Ronda
            </div>
          </div>
        </div>

        {/* Mega Clock */}
        <div className="ronda-jam" style={{ textAlign:"center", flex:1 }}>
          <div style={{
            fontVariantNumeric:"tabular-nums",
            fontSize:"clamp(36px,7vw,56px)",
            fontWeight:600,
            color:"var(--warna-utama)",
            lineHeight:1,
            letterSpacing:"-.02em",
            
          }}>
            {jam.toLocaleTimeString("id-ID", { hour:"2-digit", minute:"2-digit" }).split(":").map((part, i, arr) => (
              <span key={i}>
                {part}
                {i < arr.length - 1 && <span style={{ animation:"colon-blink 1s step-end infinite", display:"inline-block", margin:"0 2px" }}>:</span>}
              </span>
            ))}
          </div>
          <div style={{ fontSize:13, color:"var(--warna-teks-lembut)", fontWeight:500, marginTop:4, letterSpacing:".04em", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Calendar size={14} />
            {jam.toLocaleDateString("id-ID", { weekday:"long", day:"numeric", month:"long", year:"numeric" })}
          </div>
        </div>

        {/* Status Dot */}
        <div className="ronda-status" style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:6 }}>
          <div style={{ display:"flex", alignItems:"center", gap:7 }}>
            <div style={{ width:7, height:7, borderRadius:"50%", background:"var(--warna-aksi)", animation:"blink 2.5s infinite" }} />
            <span style={{ fontSize:12, fontWeight:700, color:"var(--warna-aksi)", letterSpacing:".08em" }}>LIVE</span>
          </div>
          <div style={{ fontSize:12.5, color:"var(--warna-teks-lembut)", fontWeight:500, display: "flex", alignItems: "center", gap: 4 }}>
            <Users size={12} /> {hadir.length} hadir
          </div>
        </div>
      </header>

      {/* ══════════════════════════════════════
          ACTIVE SCHEDULE BANNER
      ══════════════════════════════════════ */}
      <div style={{ position:"relative", zIndex:1, width:"100%", maxWidth:1152, margin:"0 auto", padding:"16px clamp(16px, 4vw, 24px) 0", flexShrink:0 }}>
        {activeJadwalData ? (
          <div className="glass-card-green" style={{ padding:"12px 18px", display:"flex", alignItems:"center", gap:12, borderRadius:14 }}>
            <div style={{ flexShrink:0 }}>
              <Calendar size={18} color="var(--warna-aksi)" />
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ fontSize:12, fontWeight:700, color:"var(--warna-utama-sedang)", marginBottom:2 }}>Jadwal aktif</div>
              <div style={{ fontSize:14.5, fontWeight:700, color:"var(--warna-utama)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
                {activeJadwalData.rt} &nbsp;—&nbsp; {new Date(activeJadwalData.tanggal).toLocaleDateString("id-ID", { weekday:"long", day:"numeric", month:"long" })}
                &nbsp;·&nbsp; {activeJadwalData.jam_mulai}–{activeJadwalData.jam_selesai}
              </div>
            </div>
            {jadwal.length > 1 && (
              <select value={activeJadwal || ""} onChange={e => setActiveJadwal(e.target.value)}
                style={{ padding:"6px 10px", borderRadius:8, border:"1px solid var(--warna-garis)", fontSize:13, color:"var(--warna-teks)", minHeight:40, outline:"none", fontFamily:"inherit", fontWeight:600, cursor:"pointer", flexShrink:0 }}>
                {jadwal.map(j => <option key={j.id} value={j.id}>{j.rt} · {new Date(j.tanggal).toLocaleDateString("id-ID", { day:"numeric", month:"short" })}</option>)}
              </select>
            )}
          </div>
        ) : (
          <div className="glass-card" style={{ padding:"12px 18px", textAlign:"center", fontSize:14, color:"var(--warna-teks-lembut)", borderRadius:14, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            <Moon size={14} /> Tidak ada jadwal ronda hari ini
          </div>
        )}
      </div>

      {/* ══════════════════════════════════════
          MAIN 2-COLUMN KIOSK GRID
      ══════════════════════════════════════ */}
      <div className="kiosk-grid" style={{ position:"relative", zIndex:1, marginTop:14 }}>

        {/* ── LEFT COLUMN: Scanner + Manual Input ── */}
        <div className="col-scroll">

          {/* NFC Scanner Zone */}
          <div className="glass-card" style={{
            padding:"clamp(24px, 5vw, 36px) clamp(16px, 4vw, 24px)",
            textAlign:"center",
            borderColor: scanning ? "var(--warna-aksi)" : "var(--warna-garis)",
            transition:"border-color 0.5s",
          }}>
            {/* Pulse Rings */}
            <div style={{ position:"relative", width:140, height:140, margin:"0 auto 28px" }}>
              {scanning && <>
                <div style={{ position:"absolute", inset:0, borderRadius:"50%", border:"2px solid rgba(46,125,79,0.6)", animation:"pulse-ring 2.2s ease-out infinite" }} />
                <div style={{ position:"absolute", inset:0, borderRadius:"50%", border:"1px solid rgba(46,125,79,0.3)", animation:"pulse-ring2 2.2s ease-out infinite 0.5s" }} />
                <div style={{ position:"absolute", inset:0, borderRadius:"50%", border:"1px solid rgba(46,125,79,0.15)", animation:"pulse-ring3 2.2s ease-out infinite 1s" }} />
              </>}

              {/* Core circle */}
              <div style={{
                position:"absolute", inset:0, borderRadius:"50%",
                background: scanning ? "var(--warna-sukses-latar)" : "var(--warna-permukaan-lembut)",
                border:`2px solid ${scanning ? "var(--warna-aksi)" : "var(--warna-garis)"}`,
                display:"flex", alignItems:"center", justifyContent:"center",
                transition:"all 0.5s",

              }}>
                {/* Scan line when active */}
                {scanning && (
                  <div style={{ position:"absolute", inset:12, borderRadius:"50%", overflow:"hidden" }}>
                    <div style={{ position:"absolute", left:0, right:0, height:2, background:"linear-gradient(90deg,transparent,rgba(46,125,79,0.7),transparent)", animation:"scan-sweep 1.8s ease-in-out infinite alternate" }} />
                  </div>
                )}
                <div style={{ color: scanning ? "var(--warna-aksi)" : "var(--warna-utama-lembut)", transition: "color 0.5s", position: "relative" }}>
                  <Scan size={52} strokeWidth={1.3} />
                </div>
              </div>
            </div>

            {/* Status label */}
            <div style={{ fontSize:15, fontWeight:600, color: scanning ? "var(--warna-utama-sedang)" : "var(--warna-teks-lembut)", marginBottom:22, transition:"color 0.4s" }}>
              {scanning ? "Tempelkan Kartu Warga ke belakang HP..." : "Pemindai NFC belum aktif"}
            </div>

            {/* CTA Button */}
            <button onClick={scanning ? stopNFC : startNFC} className="ronda-btn"
              style={{
                width:"100%", maxWidth:260, padding:"15px 24px", borderRadius:14,
                background: scanning ? "var(--warna-bahaya-latar)" : "var(--warna-aksi)",
                color: scanning ? "var(--warna-bahaya)" : "#FAF7F1",
                border: "1px solid transparent",
                fontSize:13, fontWeight:700, letterSpacing:".08em", fontFamily:"inherit",
                
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                margin: "0 auto"
              }}>
              {scanning ? <><Power size={18} /> Berhenti Memindai</> : <><Scan size={18} /> Aktifkan Pemindai Kartu</>}
            </button>

            {(scanning || lastScan) && (
              <button onClick={selesai} className="ronda-btn"
                style={{ width:"100%", maxWidth:260, minHeight:44, margin:"12px auto 0", padding:"12px 24px", borderRadius:14,
                  background:"var(--warna-permukaan)", color:"var(--warna-utama)", border:"1px solid var(--warna-garis)",
                  fontSize:13, fontWeight:700, fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                <CheckCircle size={16} /> Selesai
              </button>
            )}
            {!scanning && (
              <div style={{ marginTop:10, fontSize:12.5, color:"var(--warna-teks-samar)", letterSpacing:".04em", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                <Info size={10} /> Chrome Android · NFC harus aktif di pengaturan
              </div>
            )}
          </div>

          {/* Last Scan Success */}
          {lastScan && (
            <div className="glass-card-green" style={{ padding:"18px 20px", display:"flex", alignItems:"center", gap:14, animation:"slide-up 0.35s ease" }}>
              <div style={{ width:44, height:44, borderRadius:"50%", background:"var(--warna-permukaan)", border:"1px solid var(--warna-garis)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                <CheckCircle size={22} color="var(--warna-aksi)" strokeWidth={2.5} />
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:16, fontWeight:700, color:"var(--warna-utama)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{lastScan.nama}</div>
                <div style={{ fontSize:13, color:"var(--warna-teks-lembut)", fontWeight:600, marginTop:2, display: "flex", alignItems: "center", gap: 4 }}>
                  <Zap size={10} /> Tercatat hadir · {lastScan.waktu}
                </div>
              </div>
              <div style={{ backgroundColor:"var(--warna-permukaan)", border:"1px solid var(--warna-garis)", padding:"6px 12px", borderRadius:100, fontSize:13, fontWeight:700, color:"var(--warna-utama-sedang)", flexShrink:0 }}>
                {lastScan.poin > 0 ? `+${lastScan.poin} poin` : "Poin sudah diterima hari ini"}
              </div>
            </div>
          )}

          <CaraKerja />
        </div>

        {/* ── RIGHT COLUMN: Live Attendance Feed ── */}
        <div className="glass-card" style={{ display:"flex", flexDirection:"column", overflow:"hidden" }}>
          {/* Header */}
          <div style={{ padding:"16px 20px", borderBottom:"1px solid var(--warna-garis)", display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Users size={16} color="var(--warna-utama-lembut)" />
              <div style={{ fontSize:14, fontWeight:700, color:"var(--warna-utama)" }}>Sudah hadir</div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              {hadir.length > 0 && (
                <div style={{ fontSize:13, fontWeight:700, color:"var(--warna-utama-sedang)", background:"var(--warna-sukses-latar)", padding:"4px 12px", borderRadius:100, border:"1px solid var(--warna-garis)" }}>
                  {hadir.length} orang
                </div>
              )}
            </div>
          </div>

          {/* List Body */}
          <div style={{ flex:1, overflowY:"auto" }}>
            {hadir.length === 0 ? (
              <div style={{ padding:"clamp(36px, 6vw, 56px) clamp(16px, 4vw, 24px)", textAlign:"center" }}>
                <div style={{ fontSize:40, marginBottom:14, opacity:0.35, color:"var(--warna-utama-lembut)", display: "flex", justifyContent: "center" }}>
                  <Moon size={40} />
                </div>
                <div style={{ fontSize:14.5, color:"var(--warna-teks-lembut)", fontWeight:500 }}>Belum ada yang absen</div>
                <div style={{ fontSize:13, color:"var(--warna-teks-samar)", marginTop:6 }}>Tempel Kartu Warga untuk catat kehadiran</div>
              </div>
            ) : (
              hadir.map((a, i) => (
                <div key={a.id} style={{
                  display:"flex", alignItems:"center", gap:14,
                  padding:"13px 20px",
                  borderBottom: i < hadir.length - 1 ? "1px solid var(--warna-garis)" : "none",
                  animation:"fade-in 0.3s ease",
                  transition:"background 0.2s",
                }}>
                  {/* Rank badge */}
                  <div style={{ width:34, height:34, borderRadius:"50%", background:"var(--warna-permukaan-lembut)", border:"1px solid var(--warna-garis)", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, fontSize:12, fontWeight:700, color:"var(--warna-utama-sedang)" }}>
                    {(i + 1).toString().padStart(2, "0")}
                  </div>

                  {/* Name & meta */}
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ fontSize:15, fontWeight:700, color:"var(--warna-teks)", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{a.nama}</div>
                    <div style={{ display:"flex", alignItems:"center", gap:6, marginTop:2 }}>
                      <span style={{ fontSize:9, fontWeight:700, letterSpacing:".1em", padding:"2px 7px", borderRadius:100, background: a.metode === "nfc" ? "var(--warna-sukses-latar)" : "var(--warna-permukaan-lembut)", color: a.metode === "nfc" ? "var(--warna-sukses)" : "var(--warna-teks-lembut)", border: "1px solid var(--warna-garis)", display: "flex", alignItems: "center", gap: 4 }}>
                        {a.metode === "nfc" ? <><CreditCard size={10}/> Kartu Warga</> : <><Edit2 size={10}/> Manual</>}
                      </span>
                      <span style={{ fontSize:12.5, color:"var(--warna-teks-samar)", fontWeight:500, display: "flex", alignItems: "center", gap: 4 }}>
                        <Clock size={10} /> {new Date(a.waktu_tap).toLocaleTimeString("id-ID", { hour:"2-digit", minute:"2-digit" })}
                      </span>
                    </div>
                  </div>

                  {/* Points */}
                  <div style={{ fontSize:13, fontWeight:700, color:"var(--warna-sukses)", flexShrink:0, display: "flex", alignItems: "center", gap: 4 }}>
                    <CheckCircle size={14} /> Hadir
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer watermark */}
          <div style={{ padding:"12px 20px", borderTop:"1px solid var(--warna-garis)", textAlign:"center", flexShrink:0 }}>
            <div style={{ fontSize:12, color:"var(--warna-teks-samar)", fontWeight:500 }}>
              Absensi ronda · data aman di server
            </div>
          </div>
        </div>

      </div>{/* end kiosk-grid */}
    </div>
  );
}
