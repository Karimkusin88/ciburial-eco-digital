"use client";
import SelipanInfo from "@/components/SelipanInfo";
import { ambilSnap } from "@/lib/muat-snap";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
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
    <div style={{ background: "rgba(28,58,43,0.03)", padding: "20px 24px", borderRadius: 24, border: "1px solid rgba(28,58,43,0.04)", width: "100%" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 12 }}>
        <div>
           <div style={{ fontSize: 11.5, fontWeight: 800, color: "#B8943F", letterSpacing: "0.1em", marginBottom: 4 }}>DISTRIBUSI BERAS</div>
           <div style={{ fontSize: 25.5, fontWeight: 900 }}>{progress.toFixed(1)}%</div>
        </div>
        <div style={{ textAlign: "right", fontSize: 12.5, fontWeight: 700, opacity: 0.6 }}>
           {disalurkan.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg disalurkan dari {terkumpul.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg terkumpul
        </div>
      </div>
      <div style={{ height: 12, background: "rgba(28,58,43,0.04)", borderRadius: 99, overflow: "hidden", position: "relative" }}>
         <div style={{ 
           height: "100%", width: `${lebarBar}%`, 
           background: "linear-gradient(90deg, #B8943F, #D4AC5A)", 
           borderRadius: 99, transition: "width 1.5s cubic-bezier(0.22, 1, 0.36, 1)" 
         }} />
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 16 }}>
         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#B8943F" }} />
            <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.5 }}>SUDAH DISALURKAN</span>
         </div>
         <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "rgba(28,58,43,0.18)" }} />
            <span style={{ fontSize: 11.5, fontWeight: 700, opacity: 0.5 }}>BELUM DISALURKAN</span>
         </div>
      </div>
    </div>
  );
}

export default function ZakatKioskPage() {
  const [ringkasan, setRingkasan] = useState<any>({ totalTerkumpulBeras: 0, totalDisalurkanBeras: 0, totalInfaq: 0, totalSantunanDisalurkan: 0, tahun: null });
  const [amilNama, setAmilNama] = useState("");
  const [bayar, setBayar] = useState({ jenis: "fitrah", nama: "", no_wa: "", jiwa: "1", nominal: "" });
  const [hitung, setHitung] = useState({ harta: "", utang: "", penghasilan: "", modal: "", stok: "", piutang: "" });
  const [pesanBayar, setPesanBayar] = useState("");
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
  useEffect(() => {
    if (!hasilScan) return;
    const t = setTimeout(() => { setHasilScan(null); setNfcId(""); setKonfirmasiTipe(null); }, 90000);
    return () => clearTimeout(t);
  }, [hasilScan]);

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
        body: JSON.stringify({ nfc_id: nfcId, tipe, konfirmasi_amil: true, amil_nama: amilNama.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) showToast("❌ Gagal: " + (data.error || "coba lagi"), false);
      else { showToast("✅ Penyerahan tercatat!"); await fetchAll(); setHasilScan(null); setNfcId(""); setKonfirmasiTipe(null); }
    } catch { showToast("❌ Koneksi ke server gagal", false); }
    setLoading(false);
  }

  async function bayarOnline() {
    setLoading(true); setPesanBayar("");
    try {
      const res = await fetch("/api/midtrans/tokenize", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenis: "zakat", jenis_zakat: bayar.jenis, nama: bayar.nama.trim(),
          no_wa: bayar.no_wa.trim(), jumlah_jiwa: Number(bayar.jiwa) || 1,
          gross_amount: Number(bayar.nominal.replace(/[^0-9]/g, "")) || 0,
          nfc_id: hasilScan ? nfcId : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.token) { setPesanBayar(data.error || "Pembayaran zakat gagal dimulai."); return; }
      const snap = await ambilSnap();
      if (snap?.pay) snap.pay(data.token, {
        onSuccess: () => { setPesanBayar("Zakat diterima dan tercatat terpisah dari dana dukungan. Kwitansi WA dikirim bila nomor diisi."); fetchAll(); },
        onPending: () => setPesanBayar("Menunggu pembayaran QRIS selesai."),
        onError: () => setPesanBayar("Pembayaran gagal, silakan coba lagi."),
        onClose: () => setPesanBayar("Popup pembayaran ditutup sebelum selesai."),
      });
      else if (data.redirect_url) window.open(data.redirect_url, "_blank", "noopener");
    } catch { setPesanBayar("Tidak bisa menghubungi server."); }
    finally { setLoading(false); }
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
  const atur = ringkasan.pengaturan ?? {};
  const angkaInput = (v: string) => Number(v.replace(/[^0-9]/g, "")) || 0;
  const nisab = (atur.nisabEmasGram || 85) * (atur.hargaEmasPerGram || 2483000);
  const hartaBersih = Math.max(0, angkaInput(hitung.harta) - angkaInput(hitung.utang));
  const zakatMal = hartaBersih >= nisab ? Math.round(hartaBersih * 0.025) : 0;
  const zakatProfesi = angkaInput(hitung.penghasilan) * 12 >= nisab ? Math.round(angkaInput(hitung.penghasilan) * 0.025) : 0;
  const dagangBersih = Math.max(0, angkaInput(hitung.modal) + angkaInput(hitung.stok) + angkaInput(hitung.piutang) - angkaInput(hitung.utang));
  const zakatDagang = dagangBersih >= nisab ? Math.round(dagangBersih * 0.025) : 0;
  const inputBayar: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 12, border: "1.5px solid rgba(28,58,43,0.18)", background: "#FFFDF8", color: "#16211B", fontSize: 17.5, outline: "none" };

  return (
    <div style={{ minHeight: "100vh", background: "#FAF7F1", color: "#16211B", fontFamily: "sans-serif", display: "flex", flexDirection: "column", position: "relative", overflow: "hidden" }}>
      <style>{` @keyframes ping { 75%, 100% { transform: scale(3.5); opacity: 0; } } @keyframes slideIn { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } } .heroic-card { background: rgba(28,58,43,0.03); backdrop-filter: blur(16px); border: 1px solid rgba(184,148,63,0.15); border-radius: 32px; } `}</style>

      {toast.msg && (
        <div style={{ position: "fixed", top: 32, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "#2E7D4F" : "#8B2020", color: "white", padding: "16px 32px", borderRadius: 99, zIndex: 1000, fontWeight: 800, boxShadow: "0 10px 40px rgba(0,0,0,0.5)", animation: "slideIn 0.3s ease-out" }}>{toast.msg}</div>
      )}

      {/* HEADER */}
      <header style={{ padding: "24px 40px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid rgba(28,58,43,0.04)", zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 56, height: 56, borderRadius: 16, background: "linear-gradient(135deg, #B8943F, #D4AC5A)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 33.5, color: "#1A1410" }}><HandHeart size={33.5} /></div>
          <div>
            <div style={{ fontSize: 23.5, fontWeight: 900 }}>Kiosk Zakat</div>
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: 25.5, fontWeight: 900 }}>{jam.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</div>
          <div style={{ fontSize: 13.5, color: "rgba(78,91,82,0.75)", fontWeight: 700 }}>{jam.toLocaleDateString("id-ID", { weekday: 'long', day: 'numeric', month: 'short' })}</div>
        </div>
      </header>

      <main style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "clamp(20px, 4vw, 40px)", zIndex: 10 }}>
        <div style={{ width: "100%", maxWidth: 850 }}>
          {!hasilScan ? (
            <div style={{ display: "flex", gap: 32, flexWrap: "wrap", alignItems: "center" }}>
               {/* LEFT: SCANNER */}
               <div className="heroic-card" style={{ flex: "1 1 350px", padding: "clamp(30px, 6vw, 60px) clamp(20px, 4vw, 40px)", textAlign: "center" }}>
                  <AnimasiTempelKartu scanning={scanning} berhasil={!!hasilScan} label="Zakat" />
                  <h2 style={{ marginTop: 8, fontSize: 21.5, fontWeight: 800, color: scanning ? "#D4AC5A" : "#16211B", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    {scanning ? <><Info size={21.5}/> Tempelkan e-KTP ke HP...</> : <><Power size={21.5}/> Siap Digunakan</>}
                  </h2>
                  <div style={{ fontSize: 13.5, color: "rgba(78,91,82,0.75)", marginBottom: 24, marginTop: 4, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                    <Info size={13.5} /> {scanning ? "Chrome Android · NFC harus aktif" : "Tempel e-KTP untuk mulai"}
                  </div>
                  <button onClick={scanning ? () => setScanning(false) : startNFC}
                    style={{ padding: "14px 32px", borderRadius: 12,
                      border: scanning ? "1px solid rgba(184,148,63,0.3)" : "none",
                      background: scanning ? "rgba(184,148,63,0.08)" : "linear-gradient(135deg, #B8943F, #D4AC5A)",
                      color: scanning ? "#8A6219" : "#FFFDF8", fontSize: 15.5, fontWeight: 800,
                      cursor: "pointer", letterSpacing: ".06em",
                      boxShadow: scanning ? "none" : "0 10px 30px rgba(184,148,63,0.4)",
                      display: "flex", alignItems: "center", justifyContent: "center", gap: 10, margin: "0 auto" }}>
                    {scanning ? <><X size={19.5} /> Berhenti Memindai</> : <><Scan size={19.5} /> Aktifkan Pemindai Kartu</>}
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
                  <div style={{ fontSize: 13.5, fontWeight: 900, color: "#B8943F", letterSpacing: "0.2em" }}>TRANSPARANSI ZAKAT{tahun ? ` ${tahun}` : ""}</div>
                  <div style={{ fontSize: 12.5, color: "rgba(78,91,82,0.75)", marginTop: -12 }}>Angka dari catatan panitia, dimuat saat halaman dibuka dan setelah penyerahan tercatat.</div>
                  <LiveZakatChart terkumpul={totalTerkumpulBeras} disalurkan={totalDisalurkanBeras} />
                  <div className="heroic-card" style={{ padding: "clamp(16px, 4vw, 20px) clamp(16px, 4vw, 24px)", border: "1px solid rgba(46,125,79,0.2)" }}>
                     <div style={{ fontSize: 11.5, fontWeight: 800, color: "#6FAF87", letterSpacing: "0.1em", marginBottom: 8 }}>INFAQ TERKUMPUL</div>
                     <div style={{ fontSize: 29.5, fontWeight: 900, color: "#16211B" }}>Rp {totalInfaq.toLocaleString("id-ID")}</div>
                     <div style={{ fontSize: 14.5, lineHeight: 1.9, marginTop: 8 }}>
                       <div>Sudah tersalurkan: <b>Rp {Number(ringkasan.infaqTersalurkan || 0).toLocaleString("id-ID")}</b></div>
                       <div>Sisa saldo infaq: <b>Rp {Number(ringkasan.saldoInfaq || 0).toLocaleString("id-ID")}</b></div>
                     </div>
                     <div style={{ fontSize: 12.5, color: "rgba(78,91,82,0.75)", marginTop: 8 }}>Infaq dicatat dan disalurkan terpisah dari zakat. Ringkasan publik tanpa nama penerima. Santunan yatim sudah disalurkan Rp {totalSantunanDisalurkan.toLocaleString("id-ID")}.</div>
                  </div>
                  <div className="heroic-card" style={{ padding: "clamp(16px, 4vw, 20px) clamp(16px, 4vw, 24px)" }}>
                     <div style={{ fontSize: 11.5, fontWeight: 800, color: "#B8943F", letterSpacing: "0.1em", marginBottom: 8 }}>STOK DAN SISA DANA ZAKAT</div>
                     <div style={{ fontSize: 15.5, lineHeight: 1.9 }}>
                       <div>Stok beras: <b>{Number(ringkasan.stokBeras || 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg</b> dari target jatah {Number(ringkasan.targetJatahBeras || 0).toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg</div>
                       <div>Zakat mal terkumpul: <b>Rp {Number(ringkasan.totalZakatMal || 0).toLocaleString("id-ID")}</b></div>
                       <div>Sisa uang zakat: <b>Rp {Number(ringkasan.sisaUang || 0).toLocaleString("id-ID")}</b></div>
                       <div>Penerima terdaftar: <b>{ringkasan.kkMustahiq || 0} KK</b> · {ringkasan.jiwaMustahiq || 0} jiwa</div>
                       {(ringkasan.perAsnaf ?? []).map((a: any) => (
                         <div key={a.kategori} style={{ opacity: 0.75 }}>{a.label}: {a.kk} KK · {a.jiwa} jiwa</div>
                       ))}
                       <div style={{ opacity: 0.75 }}>Kewajiban fitrah {(atur.kewajibanKgPerJiwa || 2.5).toLocaleString("id-ID")} kg atau Rp {Number(atur.kewajibanUangPerJiwa || 40000).toLocaleString("id-ID")} per jiwa. Jatah dasar {(atur.jatahKgPerJiwa || 2).toLocaleString("id-ID")} kg per jiwa, disesuaikan bobot asnaf dan pro-rata stok.</div>
                     </div>
                  </div>
               </div>
            </div>
          ) : (
            <div className="heroic-card" style={{ padding: "clamp(24px, 5vw, 48px)", animation: "slideIn 0.5s ease", border: "2px solid #B8943F" }}>
               {/* (Hasil Scan UI tetap lengkap seperti sebelumnya) */}
               <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 32 }}>
                  <div><div style={{ fontSize: 12.5, fontWeight: 800, color: "#B8943F" }}>IDENTITAS WARGA</div><div style={{ fontSize: 33.5, fontWeight: 900, display: "flex", alignItems: "center", gap: 12 }}><User size={33.5} /> {hasilScan.kepala}</div><div style={{ fontSize: 15.5, opacity: 0.5 }}>RT {hasilScan.rt} · {hasilScan.jiwa} Jiwa</div></div>
                  <button onClick={() => { setHasilScan(null); setNfcId(""); setKonfirmasiTipe(null); }} style={{ background: "rgba(28,58,43,0.1)", border: "none", color: "#16211B", width: 44, height: 44, borderRadius: "50%", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}><X size={21.5} /></button>
               </div>
               <div style={{ display: "grid", gridTemplateColumns: hasilScan.isMustahiq || hasilScan.yatimCount > 0 ? "1fr 1fr" : "1fr", gap: 24 }}>
                  <div style={{ background: "rgba(28,58,43,0.03)", padding: 24, borderRadius: 24, border: "1px solid rgba(28,58,43,0.04)" }}>
                     <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 12.5, fontWeight: 900, opacity: 0.5, display: "flex", alignItems: "center", gap: 6 }}><Coins size={13.5}/> STATUS WAJIB ZAKAT {hasilScan.tahun}</span><span style={{ background: hasilScan.lunas ? "rgba(46,125,79,0.2)" : "rgba(220,53,69,0.2)", color: hasilScan.lunas ? "#6FAF87" : "#E8A294", padding: "4px 12px", borderRadius: 99, fontSize: 11.5, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}>{hasilScan.lunas ? <><CheckCircle size={11.5}/> LUNAS</> : <><AlertTriangle size={11.5}/> {hasilScan.statusBayar ? "BELUM LUNAS" : "BELUM BAYAR"}</>}</span></div>
                     <div style={{ fontSize: 16.5, lineHeight: 1.8 }}>
                       <div>Kewajiban: <b>{hasilScan.kewajibanKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg beras</b> atau <b>Rp {hasilScan.kewajibanUang.toLocaleString("id-ID")}</b> ({hasilScan.jiwa} jiwa)</div>
                       <div style={{ opacity: 0.75 }}>Terbayar: {hasilScan.terbayarKg.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg beras{hasilScan.terbayarUang > 0 ? ` + Rp ${hasilScan.terbayarUang.toLocaleString("id-ID")}` : ""}</div>
                       {!hasilScan.lunas && <div style={{ opacity: 0.75 }}>Kekurangan dihitung panitia dari selisih kewajiban dan yang terbayar di atas.</div>}
                     </div>
                  </div>
                  {hasilScan.isMustahiq && (
                    <div style={{ background: "linear-gradient(135deg, rgba(184,148,63,0.15), rgba(184,148,63,0.03))", padding: 24, borderRadius: 24, border: "1.5px solid #B8943F50" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 12.5, fontWeight: 900, color: "#B8943F", display: "flex", alignItems: "center", gap: 6 }}><Landmark size={13.5}/> HAK TERIMA BERAS</span>{hasilScan.sudahAmbilBeras && <span style={{ color: "#6FAF87", fontSize: 11.5, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}><CheckCircle size={11.5}/> DIAMBIL</span>}</div>
                        <div style={{ fontSize: 33.5, fontWeight: 900, marginBottom: 20 }}>{hasilScan.totalJatahBeras.toFixed(1)} <span style={{ fontSize: 17.5, opacity: 0.5 }}>kg</span></div>
                        {!hasilScan.sudahAmbilBeras && <button disabled={loading} onClick={() => setKonfirmasiTipe('zakat_beras')} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "#2E7D4F", color: "white", fontSize: 14.5, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ArrowRight size={19.5}/> AMIL: SERAHKAN BERAS</button>}
                    </div>
                  )}
                  {hasilScan.yatimCount > 0 && (
                    <div style={{ background: "linear-gradient(135deg, rgba(46,125,79,0.15), rgba(46,125,79,0.03))", padding: 24, borderRadius: 24, border: "1.5px solid rgba(111,175,135,0.35)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 12 }}><span style={{ fontSize: 12.5, fontWeight: 900, color: "#6FAF87", display: "flex", alignItems: "center", gap: 6 }}><HandHeart size={13.5}/> SANTUNAN ANAK YATIM</span>{hasilScan.sudahAmbilUang && <span style={{ color: "#6FAF87", fontSize: 11.5, fontWeight: 900, display: "flex", alignItems: "center", gap: 4 }}><CheckCircle size={11.5}/> DIAMBIL</span>}</div>
                        <div style={{ fontSize: 33.5, fontWeight: 900, marginBottom: 6 }}>Rp {hasilScan.totalSantunanUang.toLocaleString("id-ID")}</div>
                        <div style={{ fontSize: 14.5, opacity: 0.65, marginBottom: 20 }}>{hasilScan.yatimCount} anak yatim × Rp {hasilScan.santunanPerYatim.toLocaleString("id-ID")}</div>
                        {!hasilScan.sudahAmbilUang && <button disabled={loading} onClick={() => setKonfirmasiTipe('santunan_uang')} style={{ width: "100%", padding: "14px", borderRadius: 12, border: "none", background: "#2E7D4F", color: "white", fontSize: 14.5, fontWeight: 900, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ArrowRight size={19.5}/> AMIL: SERAHKAN SANTUNAN</button>}
                    </div>
                  )}
               </div>
               {konfirmasiTipe && (
                 <div style={{ marginTop: 24, background: "rgba(184,148,63,0.1)", border: "1.5px solid #B8943F", borderRadius: 20, padding: 24 }}>
                   <div style={{ fontWeight: 900, fontSize: 17.5, marginBottom: 8 }}>Konfirmasi Amil</div>
                   <p style={{ fontSize: 15.5, lineHeight: 1.7, opacity: 0.85, margin: "0 0 18px" }}>
                     Amil menegaskan {konfirmasiTipe === 'zakat_beras'
                       ? `beras ${hasilScan.totalJatahBeras.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`
                       : `santunan Rp ${hasilScan.totalSantunanUang.toLocaleString("id-ID")}`} benar-benar diserahkan kepada keluarga {hasilScan.kepala} sekarang. Setelah ditegaskan, penyerahan tercatat dan tidak bisa diambil lagi tahun ini.
                   </p>
                   <label style={{ display: "block", fontSize: 13.5, fontWeight: 800, marginBottom: 6 }}>Nama amil yang menyerahkan</label>
                   <input value={amilNama} onChange={(e) => setAmilNama(e.target.value)} placeholder="Nama amil" style={{ ...inputBayar, marginBottom: 14 }} />
                   <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                     <button disabled={loading || !amilNama.trim()} onClick={() => konfirmasiAmil(konfirmasiTipe)} style={{ flex: "1 1 200px", padding: "14px", borderRadius: 12, border: "none", background: "#2E7D4F", color: "white", fontSize: 15.5, fontWeight: 900, cursor: "pointer" }}>{loading ? "Mencatat..." : "Ya, Sudah Diserahkan"}</button>
                     <button disabled={loading} onClick={() => setKonfirmasiTipe(null)} style={{ flex: "1 1 140px", padding: "14px", borderRadius: 12, border: "1.5px solid rgba(28,58,43,0.25)", background: "transparent", color: "#16211B", fontSize: 15.5, fontWeight: 800, cursor: "pointer" }}>Batal</button>
                   </div>
                 </div>
               )}
            </div>
          )}
        </div>
      </main>

      <section style={{ maxWidth: 850, margin: "0 auto", padding: "8px clamp(16px, 4vw, 20px) 32px", width: "100%", boxSizing: "border-box", display: "grid", gap: 20 }}>
        <div className="heroic-card" style={{ padding: "clamp(20px, 5vw, 32px)" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 23.5 }}>Bayar Zakat Online</h2>
          <p style={{ margin: "0 0 18px", fontSize: 15.5, lineHeight: 1.7, opacity: 0.8 }}>Zakat yang dibayar lewat QRIS dicatat terpisah dari Dukung Ciburial. Besaran zakat fitrah mengikuti ketetapan panitia musim ini. Tempel e-KTP dulu kalau mau status keluarga langsung tercatat lunas.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <label>Jenis zakat<select value={bayar.jenis} onChange={(e) => setBayar({ ...bayar, jenis: e.target.value })} style={inputBayar}>
              <option value="fitrah">Zakat fitrah</option><option value="mal">Zakat mal</option>
              <option value="profesi">Zakat profesi</option><option value="perdagangan">Zakat perdagangan</option>
              <option value="fidyah">Fidyah</option><option value="kafarat">Kafarat</option><option value="infaq">Infaq</option>
            </select></label>
            <label>Nama pembayar<input value={bayar.nama} onChange={(e) => setBayar({ ...bayar, nama: e.target.value })} placeholder="Kosongkan bila anonim" style={inputBayar} /></label>
            <label>Nomor WhatsApp kwitansi<input value={bayar.no_wa} onChange={(e) => setBayar({ ...bayar, no_wa: e.target.value })} inputMode="tel" placeholder="08…" style={inputBayar} /></label>
            {bayar.jenis === "fitrah"
              ? <label>Jumlah jiwa<input value={bayar.jiwa} onChange={(e) => setBayar({ ...bayar, jiwa: e.target.value.replace(/[^0-9]/g, "") })} inputMode="numeric" style={inputBayar} /></label>
              : <label>Nominal (Rp)<input value={bayar.nominal} onChange={(e) => setBayar({ ...bayar, nominal: e.target.value.replace(/[^0-9]/g, "") })} inputMode="numeric" style={inputBayar} /></label>}
          </div>
          {pesanBayar && <p role="alert" style={{ fontSize: 15.5, lineHeight: 1.6 }}>{pesanBayar}</p>}
          <button disabled={loading} onClick={bayarOnline} style={{ marginTop: 16, width: "100%", padding: 15, borderRadius: 12, border: "none", background: "#178A4C", color: "white", fontSize: 16.5, fontWeight: 900, cursor: "pointer" }}>{loading ? "Memproses..." : "Bayar Zakat via QRIS"}</button>
        </div>
        <div className="heroic-card" style={{ padding: "clamp(20px, 5vw, 32px)" }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 23.5 }}>Kalkulator Zakat Mal</h2>
          <p style={{ margin: "0 0 18px", fontSize: 15.5, lineHeight: 1.7, opacity: 0.8 }}>Nisab {atur.nisabEmasGram || 85} gram emas = Rp {nisab.toLocaleString("id-ID")} dengan harga emas Rp {Number(atur.hargaEmasPerGram || 2483000).toLocaleString("id-ID")} per gram. Zakat 2,5% bila mencapai nisab dan haul.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
            <label>Harta simpanan (Rp)<input value={hitung.harta} onChange={(e) => setHitung({ ...hitung, harta: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
            <label>Utang jatuh tempo (Rp)<input value={hitung.utang} onChange={(e) => setHitung({ ...hitung, utang: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
            <label>Penghasilan per bulan (Rp)<input value={hitung.penghasilan} onChange={(e) => setHitung({ ...hitung, penghasilan: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
            <label>Modal dagang (Rp)<input value={hitung.modal} onChange={(e) => setHitung({ ...hitung, modal: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
            <label>Stok barang dagang (Rp)<input value={hitung.stok} onChange={(e) => setHitung({ ...hitung, stok: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
            <label>Piutang lancar (Rp)<input value={hitung.piutang} onChange={(e) => setHitung({ ...hitung, piutang: e.target.value })} inputMode="numeric" style={inputBayar} /></label>
          </div>
          <div style={{ marginTop: 18, fontSize: 16.5, lineHeight: 2 }}>
            <div>Zakat mal: <b>Rp {zakatMal.toLocaleString("id-ID")}</b></div>
            <div>Zakat profesi per bulan: <b>Rp {zakatProfesi.toLocaleString("id-ID")}</b></div>
            <div>Zakat perdagangan: <b>Rp {zakatDagang.toLocaleString("id-ID")}</b></div>
          </div>
          {(zakatMal > 0 || zakatProfesi > 0 || zakatDagang > 0) && (
            <button onClick={() => setBayar({ ...bayar, jenis: zakatMal > 0 ? "mal" : zakatProfesi > 0 ? "profesi" : "perdagangan", nominal: String(zakatMal || zakatProfesi || zakatDagang) })}
              style={{ marginTop: 12, padding: "12px 18px", borderRadius: 12, border: "1.5px solid #178A4C", background: "transparent", color: "#0E4D2E", fontWeight: 900, cursor: "pointer" }}>
              Pakai hasil hitungan untuk bayar
            </button>
          )}
        </div>
      </section>

      <div style={{ maxWidth: 850, margin: "0 auto", padding: "0 clamp(16px, 4vw, 20px)", width: "100%", boxSizing: "border-box" }}>
        <SelipanInfo topik="zakat" judul="Berita terkait" />
      </div>

      <footer style={{ padding: "32px 40px", textAlign: "center", borderTop: "1px solid rgba(28,58,43,0.04)", zIndex: 10 }}>
         <div style={{ fontSize: 12.5, fontWeight: 800, color: "rgba(78,91,82,0.75)", letterSpacing: "0.1em" }}>© {new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric" }).format(jam)} CIBURIAL ECO DIGITAL · DKM AL-HUSAIN</div>
      </footer>
    </div>
  );
}