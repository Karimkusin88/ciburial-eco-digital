"use client";
import { useState, useEffect, useRef } from "react";
import { 
  HandHeart, Landmark, CheckCircle, AlertTriangle, Scan, 
  Power, X, Info, Coins, Wheat, History, ArrowRight, User
} from "@/components/ui/IkonTangan";


// ─── COMPONENT: RADAR ANIMATION ──────────────────────────────────────────────
function RadarPing({ active, color }: { active: boolean, color: string }) {
  return (
    <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto" }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{ 
          position: "absolute", inset: 0, borderRadius: "50%", 
          border: `2px solid ${color}${active ? '60' : '20'}`, 
          transform: `scale(${i * 0.33})`, transformOrigin: "center", 
          animation: active ? `ping ${1.2 + i * 0.4}s infinite cubic-bezier(0, 0, 0.2, 1)` : "none",
          transition: "all 0.5s ease"
        }} />
      ))}
      <div style={{ 
        position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", 
        width: active ? 40 : 30, height: active ? 40 : 30, borderRadius: "50%", 
        background: active ? `radial-gradient(circle at 30% 30%, ${color}, #8B6B20)` : "#333", 
        boxShadow: active ? `0 0 40px ${color}80` : "none", 
        transition: "all 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
        zIndex: 2
      }} />
    </div>
  );
}

// ─── COMPONENT: LIVE CHART ──────────────────────────────────────────────────
function LiveZakatChart({ terkumpul, disalurkan }: { terkumpul: number, disalurkan: number }) {
  const max = Math.max(terkumpul, 1);
  const progress = (disalurkan / max) * 100;
  const lebarBar = Math.min(100, progress);
  
  return (
    <div style={{ background: "rgba(255,255,255,0.03)", padding: "20px 24px", borderRadius: 24, border: "1px solid rgba(255,255,255,0.05)", width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }}>
        <div>
           <div style={{ fontSize: 10, fontWeight: 800, color: "#B8943F", letterSpacing: "0.1em", marginBottom: 4 }}>DISTRIBUSI BERAS</div>
           <div style={{ fontSize: 24, fontWeight: 900 }}>{progress.toFixed(1)}%</div>
        </div>
        <div style={{ textAlign: "right", fontSize: 11, fontWeight: 700, opacity: 0.6 }}>
           {disalurkan.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg disalurkan dari {terkumpul.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg terkumpul
        </div>
      </div>
      <div style={{ height: 12, background: "rgba(255,255,255,0.05)", borderRadius: 99, overflow: "hidden", position: "relative" }}>
         <div style={{ 
           height: "100%", width: `${lebarBar}%`, 
           background: "linear-gradient(90deg, #B8943F, #D4AC5A)", 
           borderRadius: 99, transition: "width 1.5s cubic-bezier(0.22, 1, 0.36, 1)" 
         }} />
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#B8943F" }} />
            <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.5 }}>SUDAH DISALURKAN</span>
         </div>
         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(255,255,255,0.2)" }} />
            <span style={{ fontSize: 10, fontWeight: 700, opacity: 0.5 }}>BELUM DISALURKAN</span>
         </div>
      </div>
    </div>
  );
}

export default function ZakatKioskPage() {
  const [ringkasan, setRingkasan] = useState({ totalTerkumpulBeras: 0, totalDisalurkanBeras: 0, totalInfaq: 0, totalSantunanDisalurkan: 0, tahun: null as number | null });
  const [konfirmasiTipe, setKonfirmasiTipe] = useState<'zakat_beras' | 'santunan_uang' | null>(null);
  const [nfcId, setNfcId] = useState<string>("");
  const [scanning, setScanning] = useState(false);
  const [hasilScan, setHasilScan] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [jam, setJam] = useState(new Date());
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
      const res = await fetch("/api/zakat/ringkasan");
      const data = await res.json().catch(() => ({}));
      if (data.ok) setRingkasan(data);
    } catch {}
  }

  useEffect(() => { fetchAll(); }, []);

  async function prosesTap(nfcIdRaw: string) {
    try {
      const res = await fetch("/api/zakat/verifikasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcIdRaw }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(`❌ ${data.error || "Kartu Tidak Terdata!"}`, false);
      setNfcId(nfcIdRaw);
      setHasilScan(data);
    } catch { showToast("❌ Koneksi ke server gagal", false); }
  }

  async function konfirmasiAmil(tipe: 'zakat_beras' | 'santunan_uang') {
    if (!hasilScan) return;
    setLoading(true);
    try {
      const res = await fetch("/api/zakat/ambil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcId, tipe, konfirmasi_amil: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) showToast("❌ Gagal: " + (data.error || "coba lagi"), false);
      else { showToast("✅ Penyerahan tercatat!"); await fetchAll(); setHasilScan(null); setNfcId(""); setKonfirmasiTipe(null); }
    } catch { showToast("❌ Koneksi ke server gagal", false); }
    setLoading(false);
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Gunakan Chrome Android", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      setHasilScan(null);
      ndef.addEventListener("reading", ({ serialNumber }: any) => { prosesTap(serialNumber.replace(/:/g, "").toUpperCase()); });
    } catch { showToast("NFC Error", false); }
  }

  const { totalTerkumpulBeras, totalDisalurkanBeras, totalInfaq, totalSantunanDisalurkan, tahun } = ringkasan;

  return (
    <div style={{ minHeight: "100vh", background: "#060A0D", color: "#FAF8F3", fontFamily: "sans-serif", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <style>{` @keyframes ping { 75%, 100% { transform: scale(3.5); opacity: 0; } } @keyframes slideIn { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } .heroic-card { background: rgba(255,255,255,0.03); backdrop-filter: blur(16px); border: 1px solid rgba(184,148,63,0.15); border-radius: 32px; } `}</style>

      {toast.msg && (
        <div style={{ position: "fixed", top: 32, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "#2F8F4E" : "#8B2020", color: "white", padding: "16px 32px", borderRadius: 99, zIndex: 1000, fontWeight: 800, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", animation: "slideIn 0.3s ease-out" }}>{toast.msg}</div>
      )}

      {/* HEADER */}
      <header style={{ padding: "24px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(255,255,255,0.05)", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg, #B8943F, #D4AC5A)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, color: "#1A1410" }}><HandHeart size={32} /></div>
          <div>
            <div style={{ fontSize: 11, color: "#B8943F", fontWeight: 900, letterSpacing: "0.25em" }}>CIBURIAL DIGITAL HUB</div>
            <div style={{ fontSize: 22, fontWeight: 900 }}>Kiosk Zakat Digital</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 24, fontWeight: 900 }}>{jam.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
          <div style={{ fontSize: 12, color: "rgba(250,248,243,0.4)", fontWeight: 700 }}>{jam.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'short' })}</div>
        </div>
      </header>

      <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "clamp(20px, 4vw, 40px)", zIndex: 10 }}>
        <div style={{ width: "100%", maxWidth: 850 }}>
          {!hasilScan ? (
            <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "center" }}>
               {/* LEFT: SCANNER */}
               <div className="heroic-card" style={{ flex: "1 1 350px", padding: "clamp(30px, 6vw, 60px) clamp(20px, 4vw, 40px)", textAlign: "center" }}>
                  <div style={{ position: "relative", width: 140, height: 140, margin: "0 auto 20px" }}>
                    {scanning && <>
                      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(184,148,63,0.5)", animation: "nfc-pulse-z 2.2s ease-out infinite" }} />
                      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid rgba(184,148,63,0.25)", animation: "nfc-pulse-z 2.2s ease-out infinite 0.5s" }} />
                      <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid rgba(184,148,63,0.12)", animation: "nfc-pulse-z 2.2s ease-out infinite 1s" }} />
                    </>}
                    <div style={{
                      position: "absolute", inset: 0, borderRadius: "50%",
                      background: scanning ? "rgba(184,148,63,0.12)" : "rgba(255,255,255,0.04)",
                      border: `2px solid ${scanning ? "rgba(184,148,63,0.7)" : "rgba(184,148,63,0.25)"}`,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      transition: "all 0.5s",
                      backdropFilter: "blur(12px)",
                      boxShadow: scanning ? "0 0 40px rgba(184,148,63,0.25)" : "none",
                      color: scanning ? "#B8943F" : "rgba(184,148,63,0.4)"
                    }}>
                      <Scan size={52} strokeWidth={1.3} />
                    </div>
                  </div>
                  <h2 style={{ marginTop: 8, fontSize: 20, fontWeight: 800, color: scanning ? "#D4AC5A" : "#FAF8F3", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    {scanning ? <><Info size={20}/> Tempelkan Kartu Warga ke HP...</> : <><Power size={20}/> Siap Digunakan</>}
                  </h2>
                  <div style={{ fontSize: 12, color: "rgba(250,248,243,0.35)", marginBottom: 24, marginTop: 4, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Info size={12} /> {scanning ? "Chrome Android · NFC harus aktif" : "Tempel Kartu Warga untuk mulai"}
                  </div>
                  <button onClick={scanning ? () => setScanning(false) : startNFC}
                    style={{ padding: "14px 32px", borderRadius: 12,
                      border: scanning ? "1px solid rgba(184,148,63,0.3)" : "none",
                      background: scanning ? "rgba(184,148,63,0.08)" : "linear-gradient(135deg, #B8943F, #D4AC5A)",
                      color: scanning ? "#D4AC5A" : "#1A1410", fontSize: 14, fontWeight: 800,
                      cursor: "pointer", letterSpacing: ".06em",
                      boxShadow: scanning ? "none" : "0 10px 30px rgba(184,148,63,0.4)",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 10, margin: "0 auto" }}>
                    {scanning ? <><X size={18} /> Berhenti Memindai</> : <><Scan size={18} /> Aktifkan Pemindai Kartu</>}
                  </button>
                  <style>{`
                    @keyframes nfc-pulse-z {
                      0%  { transform: scale(0.85); opacity: 0.75; }
                      100% { transform: scale(2.2); opacity: 0; }
                    }
                  `}</style>
               </div>

               {/* RIGHT: LIVE DATA CHART */}
               <div style={{ flex: "1 1 350px", display: "flex", flexDirection: "column", gap: 20 }}>
                  <div style={{ fontSize: 12, fontWeight: 900, color: "#B8943F", letterSpacing: "0.2em" }}>TRANSPARANSI ZAKAT{tahun ? ` ${tahun}` : ""}</div>
                  <div style={{ fontSize: 11, color: "rgba(250,248,243,0.45)", marginTop: -12 }}>Angka dari catatan panitia, dimuat saat halaman dibuka dan setelah penyerahan tercatat.</div>
                  <LiveZakatChart terkumpul={totalTerkumpulBeras} disalurkan={totalDisalurkanBeras} />
                  <div className="heroic-card" style={{ padding: "clamp(16px, 4vw, 20px) clamp(16px, 4vw, 24px)", border: "1px solid rgba(47,143,78,0.2)" }}>
                     <div style={{ fontSize: 10, fontWeight: 800, color: "#4FBF7E", letterSpacing: "0.1em", marginBottom: 8 }}>INFAQ TERKUMPUL</div>
                     <div style={{ fontSize: 28, fontWeight: 900, color: "#FAF8F3" }}>Rp {totalInfaq.toLocaleString("id-ID")}</div>
                     <div style={{ fontSize: 11, color: "rgba(250,248,243,0.4)", marginTop: 8 }}>Infaq tambahan di luar zakat fitrah. Santunan yatim sudah disalurkan Rp {totalSantunanDisalurkan.toLocaleString("id-ID")}.</div>
                  </div>
               </div>
            </div>
          ) : (
            <div className="heroic-card" style={{ padding: "clamp(24px, 5vw, 48px)", animation: "slideIn 0.5s ease", border: "2px solid #B8943F" }}>
               {/* (Hasil Scan UI tetap lengkap seperti sebelumnya) */}
               <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
                  <div><div style={{ fontSize: 11, fontWeight: 800, color: "#B8943F" }}>IDENTITAS WARGA</div><div style={{ fontSize: 32, fontWeight: 900, display: "flex", alignItems: "center", gap: 12 }}><User size={32} /> {hasilScan.kepala}</div><div style={{ fontSize: 14, opacity: 0.5 }}>RT {hasilScan.rt} · {hasilScan.jiwa} Jiwa</div></div>
                  <button onClick={() => { setHasilScan(null); setNfcId(""); setKonfirmasiTipe(null); }} style={{ background: "rgba(255,255,255,0.1)", border: "none", color: "white", width: 44, height: 44, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={20} /></button>
               </div>
               <div style={{ display: "grid", gridTemplateColumns: hasilScan.isMustahiq || hasilScan.yatimCount > 0 ? "1fr 1fr" : "1fr", gap: 24 }}>
                  <div style={{ background: "rgba(255,255,255,0.03)", padding: 24, borderRadius: 24, border: "1px solid rgba(255,255,255,0.05)" }}>
                     <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 11, fontWeight: 900, opacity: 0.5, display: "flex", alignItems: "center", gap: 6 }}><Coins size={12}/> STATUS WAJIB ZAKAT {hasilScan.tahun}</span><span style={{ background: hasilScan.lunas ? "rgba(47,143,78,0.2)" : "rgba(220,53,69,0.2)", color: hasilScan.lunas ? "#4FBF7E" : "#FF8A8A", padding: "4px 12px", borderRadius: 99, fontSize: 10, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}>{hasilScan.lunas ? <><CheckCircle size={10}/> LUNAS</> : <><AlertTriangle size={10}/> {hasilScan.statusBayar ? "BELUM LUNAS" : "BELUM BAYAR"}</>}</span></div>
                     <div style={{ fontSize: 15, lineHeight: 1.8 }}>
                       <div>Kewajiban: <b>{hasilScan.kewajibanKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg beras</b> atau <b>Rp {hasilScan.kewajibanUang.toLocaleString("id-ID")}</b> ({hasilScan.jiwa} jiwa)</div>
                       <div style={{ opacity: 0.75 }}>Terbayar: {hasilScan.terbayarKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg beras{hasilScan.terbayarUang > 0 ? ` + Rp ${hasilScan.terbayarUang.toLocaleString("id-ID")}` : ""}</div>
                       {!hasilScan.lunas && <div style={{ opacity: 0.75 }}>Kekurangan dihitung panitia dari selisih kewajiban dan yang terbayar di atas.</div>}
                     </div>
                  </div>
                  {hasilScan.isMustahiq && (
                    <div style={{ background: "linear-gradient(135deg, rgba(184,148,63,0.15), rgba(184,148,63,0.03))", padding: 24, borderRadius: 24, border: "1.5px solid #B8943F50" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 11, fontWeight: 900, color: "#B8943F", display: "flex", alignItems: "center", gap: 6 }}><Landmark size={12}/> HAK TERIMA BERAS</span>{hasilScan.sudahAmbilBeras && <span style={{ color: "#4fbf7e", fontSize: 10, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}><CheckCircle size={10}/> DIAMBIL</span>}</div>
                        <div style={{ fontSize: 32, fontWeight: 900, marginBottom: 20 }}>{hasilScan.totalJatahBeras.toFixed(1)} <span style={{ fontSize: 16, opacity: 0.5 }}>kg</span></div>
                        {!hasilScan.sudahAmbilBeras && <button disabled={loading} onClick={() => setKonfirmasiTipe('zakat_beras')} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "#2F8F4E", color: "white", fontSize: 13, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ArrowRight size={18}/> AMIL: SERAHKAN BERAS</button>}
                    </div>
                  )}
                  {hasilScan.yatimCount > 0 && (
                    <div style={{ background: "linear-gradient(135deg, rgba(47,143,78,0.15), rgba(47,143,78,0.03))", padding: 24, borderRadius: 24, border: "1.5px solid rgba(79,191,126,0.35)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 11, fontWeight: 900, color: "#4FBF7E", display: "flex", alignItems: "center", gap: 6 }}><HandHeart size={12}/> SANTUNAN ANAK YATIM</span>{hasilScan.sudahAmbilUang && <span style={{ color: "#4fbf7e", fontSize: 10, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}><CheckCircle size={10}/> DIAMBIL</span>}</div>
                        <div style={{ fontSize: 32, fontWeight: 900, marginBottom: 6 }}>Rp {hasilScan.totalSantunanUang.toLocaleString("id-ID")}</div>
                        <div style={{ fontSize: 13, opacity: 0.65, marginBottom: 20 }}>{hasilScan.yatimCount} anak yatim × Rp {hasilScan.santunanPerYatim.toLocaleString("id-ID")}</div>
                        {!hasilScan.sudahAmbilUang && <button disabled={loading} onClick={() => setKonfirmasiTipe('santunan_uang')} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "#2F8F4E", color: "white", fontSize: 13, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ArrowRight size={18}/> AMIL: SERAHKAN SANTUNAN</button>}
                    </div>
                  )}
               </div>
               {konfirmasiTipe && (
                 <div style={{ marginTop: 24, background: "rgba(184,148,63,0.1)", border: "1.5px solid #B8943F", borderRadius: 20, padding: 24 }}>
                   <div style={{ fontWeight: 900, fontSize: 16, marginBottom: 8 }}>Konfirmasi Amil</div>
                   <p style={{ fontSize: 14, lineHeight: 1.7, opacity: 0.85, margin: "0 0 18px" }}>
                     Amil menegaskan {konfirmasiTipe === 'zakat_beras'
                       ? `beras ${hasilScan.totalJatahBeras.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`
                       : `santunan Rp ${hasilScan.totalSantunanUang.toLocaleString("id-ID")}`} benar-benar diserahkan kepada keluarga {hasilScan.kepala} sekarang. Setelah ditegaskan, penyerahan tercatat dan tidak bisa diambil lagi tahun ini.
                   </p>
                   <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                     <button disabled={loading} onClick={() => konfirmasiAmil(konfirmasiTipe)} style={{ flex: "1 1 200px", padding: "14px", borderRadius: 12, border: "none", background: "#2F8F4E", color: "white", fontSize: 14, fontWeight: 900, cursor: "pointer" }}>{loading ? "Mencatat..." : "Ya, Sudah Diserahkan"}</button>
                     <button disabled={loading} onClick={() => setKonfirmasiTipe(null)} style={{ flex: "1 1 140px", padding: "14px", borderRadius: 12, border: "1.5px solid rgba(255,255,255,0.3)", background: "transparent", color: "white", fontSize: 14, fontWeight: 800, cursor: "pointer" }}>Batal</button>
                   </div>
                 </div>
               )}
            </div>
          )}
        </div>
      </main>

      <footer style={{ padding: "32px 40px", textAlign: "center", borderTop: "1px solid rgba(255,255,255,0.05)", zIndex: 10 }}>
         <div style={{ fontSize: 11, fontWeight: 800, color: "rgba(250,248,243,0.2)", letterSpacing: "0.1em" }}>© {new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric" }).format(jam)} CIBURIAL ECO-DIGITAL VILLAGE · DKM AL-HUSAIN</div>
      </footer>
    </div>
  );
}