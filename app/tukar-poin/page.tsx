"use client";
import { useState, useEffect, useRef } from "react";
import { 
  Banknote, Smartphone, CreditCard, ShoppingCart, Package, 
  History, Gift, ArrowLeft, Scan, Power, Info, 
  Coins, Recycle, User, CheckCircle, X, ChevronRight, Zap
} from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/supabase";

interface Hadiah { id: string; nama: string; kategori: string; poin_dibutuhkan: number; stok: number | null; aktif?: boolean | null; }
interface Saldo { kk_id?: string; total_poin: number; total_setor_kg: number; }


const KAT_MAP: Record<string, { l: string; i: React.ReactNode }> = {
  "uang": { l: "Tarik Tunai", i: <Banknote size={18} /> },
  "pulsa": { l: "Pulsa HP", i: <Smartphone size={18} /> },
  "ewallet": { l: "Topup E-Wallet", i: <CreditCard size={18} /> },
  "sembako": { l: "Sembako Eceran", i: <ShoppingCart size={18} /> },
  "paket": { l: "Paket Sembako", i: <Package size={18} /> },
  "riwayat": { l: "Riwayat", i: <History size={18} /> }
};

export default function TukarPoinPage() {
  // Katalog hanya dari database; tidak ada katalog bawaan di kode.
  const [hadiahList, setHadiahList] = useState<Hadiah[]>([]);
  const [statusKatalog, setStatusKatalog] = useState<"memuat" | "ok" | "gagal">("memuat");
  const [selectedKK, setSelectedKK] = useState<{ nama: string; rt: string; nfc_id: string } | null>(null);
  const [saldo, setSaldo] = useState<Saldo | null>(null);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const [tab, setTab] = useState<string>("uang");
  const [confirm, setConfirm] = useState<Hadiah | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualNfcId, setManualNfcId] = useState("");
  
  const nfcRef = useRef<any>(null);

  function showToast(msg: string, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 4000);
  }

  async function fetchHadiah() {
    if (!isSupabaseReady()) { setStatusKatalog("gagal"); return; }
    // Toleran bila kolom aktif belum ada di tabel katalog_hadiah.
    let r = await supabase.from("katalog_hadiah")
      .select("id, nama, kategori, poin_dibutuhkan, stok, aktif")
      .eq("aktif", true).order("poin_dibutuhkan");
    if (r.error && /aktif/i.test(r.error.message)) {
      r = await supabase.from("katalog_hadiah")
        .select("id, nama, kategori, poin_dibutuhkan, stok")
        .order("poin_dibutuhkan") as typeof r;
    }
    if (r.error) { setStatusKatalog("gagal"); return; }
    const daftar = ((r.data ?? []) as Hadiah[])
      .filter((h) => h.aktif !== false && Number(h.poin_dibutuhkan) > 0);
    setHadiahList(daftar);
    setStatusKatalog("ok");
    // Tab awal mengikuti kategori pertama yang benar-benar ada di DB.
    setTab((prev) => (prev === "riwayat" || daftar.some((h) => h.kategori === prev)
      ? prev
      : daftar[0]?.kategori ?? "riwayat"));
  }

  async function muatDataKartu(nfcId: string) {
    const res = await fetch("/api/tukar-poin/verifikasi", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nfc_id: nfcId }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) return null;
    setSaldo({ total_poin: data.saldo_poin || 0, total_setor_kg: data.total_setor_kg || 0 });
    setRiwayat(data.riwayat || []);
    return data;
  }

  useEffect(() => { fetchHadiah(); }, []);

  async function nfcAbsensi(nfcId: string) {
    const id = nfcId.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    const data = await muatDataKartu(id);
    if (!data) return showToast("Kartu tidak terdaftar!", "error");
    setSelectedKK({ nama: data.nama, rt: data.rt, nfc_id: id });
    showToast(`Halo ${data.nama}! Ini saldo poin kamu sendiri.`);
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Browser tidak support NFC. Gunakan Chrome Android.", "error");
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      showToast("📡 NFC siap! Tempelkan Kartu Warga kamu…");
      ndef.addEventListener("reading", ({ serialNumber }: any) => nfcAbsensi(serialNumber));
    } catch { 
      showToast("Gagal aktifkan NFC", "error");
      setScanning(false);
    }
  }

  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch {}
    setScanning(false);
    showToast("Pemindai NFC dimatikan");
  }

  async function requestTukar(h: Hadiah) {
    if (!selectedKK) return showToast("Tap Kartu Warga kamu dulu!", "error");
    if (!saldo || saldo.total_poin < h.poin_dibutuhkan) return showToast("Poin tidak cukup!", "error");
    setLoading(true);
    try {
      const res = await fetch("/api/tukar-poin/tukar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: selectedKK.nfc_id, hadiah_id: h.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        showToast(data?.error || "Permintaan belum tercatat, silakan coba lagi.", "error");
        fetchHadiah();
      } else {
        // Belum selesai: permintaan menunggu persetujuan pengurus.
        showToast(data.pesan || `Permintaan ${h.nama} terkirim, menunggu persetujuan pengurus.`);
        setSaldo({ total_poin: data.saldo_poin || 0, total_setor_kg: data.total_setor_kg || 0 });
        setRiwayat(data.riwayat || []);
        fetchHadiah();
      }
    } catch {
      showToast("Permintaan belum tercatat, silakan coba lagi.", "error");
    }
    setConfirm(null);
    setLoading(false);
  }

  return (
    <div style={{ minHeight: "100vh", background: "#FAF8F3", color: "#1C3A2B", fontFamily: "'Segoe UI',system-ui,sans-serif", paddingBottom: 80 }}>
      {/* Toast */}
      {toast.msg && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: toast.type === "error" ? "#8B2020" : "#2E7D4F", color: "white", padding: "16px 32px", borderRadius: 99, zIndex: 999, fontSize: 14, fontWeight: 800, boxShadow: "0 10px 40px rgba(0,0,0,0.2)", animation: "float-heroic 4s infinite" }}>{toast.msg}</div>
      )}

      {/* Confirm modal */}
      {confirm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(28,58,43,0.6)", backdropFilter: "blur(8px)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "white", border: "1px solid rgba(46,125,79,0.2)", borderRadius: 24, padding: "40px 32px", maxWidth: 420, width: "100%", textAlign: "center", color: "#1C3A2B", boxShadow: "0 20px 60px rgba(46,125,79,0.15)" }}>
            <div style={{ fontSize: 48, marginBottom: 16, display: "flex", justifyContent: "center", color: "#B8943F" }}>{KAT_MAP[confirm.kategori]?.i ? <div style={{transform: "scale(2.5)"}}>{KAT_MAP[confirm.kategori].i}</div> : <Gift size={48} />}</div>
            <h3 style={{ margin: "0 0 12px", fontSize: 22, fontWeight: 900 }}>Konfirmasi Penukaran</h3>
            <p style={{ color: "#2D5A40", margin: "0 0 8px", fontSize: 16, fontWeight: 700 }}>{confirm.nama}</p>
            <div style={{ background: "rgba(46,125,79,0.06)", padding: "16px", borderRadius: 16, margin: "24px 0", border: "1px solid rgba(46,125,79,0.1)" }}>
              <p style={{ color: "#1C3A2B", fontWeight: 900, fontSize: 32, margin: "0 0 4px", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><Coins size={28}/> -{confirm.poin_dibutuhkan}</p>
              <p style={{ color: "#4A7C59", fontSize: 12, margin: 0, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.1em" }}>Poin Eco Digital</p>
            </div>
            <p style={{ color: "#4A7C59", fontSize: 13, margin: "0 0 12px", fontWeight: 600 }}>Sisa poin kamu: <strong style={{ color: "#1C3A2B" }}>{(saldo?.total_poin || 0) - confirm.poin_dibutuhkan}</strong></p>
            <p style={{ color: "#4A7C59", fontSize: 13, margin: "0 0 32px", lineHeight: 1.6 }}>
              Poin langsung dipotong dan stok dipesan untuk kamu, tetapi hadiah <strong>belum bisa diambil</strong>:
              permintaanmu menunggu persetujuan pengurus bank sampah. Setelah statusnya disetujui,
              ambil hadiahnya ke pengurus dengan membawa Kartu Warga yang sama.
              Bila ditolak, poin dan stok dikembalikan.
            </p>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setConfirm(null)} style={{ flex: 1, padding: "16px", borderRadius: 14, border: "2px solid rgba(28,58,43,0.15)", background: "transparent", color: "#1C3A2B", fontSize: 14, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><X size={16}/> Batal</button>
              <button onClick={() => requestTukar(confirm)} disabled={loading} style={{ flex: 2, padding: "16px", borderRadius: 14, border: "none", background: "linear-gradient(135deg, #2E7D4F, #6FAF87)", color: "white", fontSize: 14, fontWeight: 800, cursor: loading ? "not-allowed" : "pointer", boxShadow: "0 8px 24px rgba(46,125,79,0.2)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {loading ? "Mengirim permintaan…" : <><CheckCircle size={18}/> KIRIM PERMINTAAN</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header HEROIC - Light Theme */}
      <header style={{ background: "rgba(250,248,243,0.9)", backdropFilter: "blur(12px)", borderBottom: "1px solid rgba(46,125,79,0.15)", padding: "20px 24px", position: "sticky", top: 0, zIndex: 10, display: "flex", alignItems: "center", gap: 16 }}>
        <a href="/" style={{ color: "#4A7C59", textDecoration: "none", fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={16}/> Web Publik</a>
        <div style={{ width: 1, height: 24, background: "rgba(111,175,135,0.3)" }}></div>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ background: "rgba(46,125,79,0.1)", width: 40, height: 40, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", color: "#2E7D4F" }}><Coins size={24} /></div>
          <div>
            <div style={{ fontWeight: 900, fontSize: 18, color: "#1C3A2B", letterSpacing: "-0.02em" }}>ATM POIN ECO-DIGITAL</div>
            <div style={{ fontSize: 11, color: "#6FAF87", textTransform: "uppercase", letterSpacing: "0.15em", fontWeight: 700, marginTop: 2 }}>Ciburial Eco Digital</div>
          </div>
        </div>
      </header>

      <div style={{ maxWidth: 800, margin: "0 auto", padding: "clamp(24px, 5vw, 32px) clamp(16px, 4vw, 20px)" }}>
        
        {/* Identitas Kiosk NFC Style */}
        <div style={{ background: "white", border: "1px solid rgba(46,125,79,0.15)", borderRadius: 24, padding: "clamp(24px, 5vw, 32px)", marginBottom: 32, boxShadow: "0 10px 40px rgba(0,0,0,0.05)", position: "relative", overflow: "hidden" }}>
          
          <div style={{ display: "flex", flexWrap: "wrap", gap: 24 }}>
            {/* Kolom Kiri: NFC Tap Area */}
            <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", borderRight: "1px solid rgba(46,125,79,0.1)", paddingRight: 24 }}>
               <label style={{ fontSize: 11, fontWeight: 800, color: "#4A7C59", letterSpacing: "0.1em", textTransform: "uppercase", display: "block", marginBottom: 16, textAlign: "center" }}>Kartu Warga Kamu</label>
               
               {/* NFC Anim */}
               <div style={{ position:"relative", width:120, height:120, margin:"0 auto 24px" }}>
                 {scanning && <>
                   <div style={{ position:"absolute", inset:0, borderRadius:"50%", border:"2px solid rgba(46,125,79,0.4)", animation:"pulse-ring 2.2s ease-out infinite" }} />
                   <div style={{ position:"absolute", inset:0, borderRadius:"50%", border:"1px solid rgba(46,125,79,0.2)", animation:"pulse-ring2 2.2s ease-out infinite 0.5s" }} />
                 </>}
                 <div style={{
                   position:"absolute", inset:0, borderRadius:"50%",
                   background: scanning ? "rgba(46,125,79,0.08)" : "rgba(250,248,243,1)",
                   border:`2px solid ${scanning ? "rgba(46,125,79,0.6)" : "rgba(46,125,79,0.2)"}`,
                   display:"flex", alignItems:"center", justifyContent:"center",
                   transition:"all 0.5s",
                   boxShadow: scanning ? "0 0 24px rgba(46,125,79,0.1)" : "none",
                 }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={scanning ? "#2E7D4F" : "rgba(46,125,79,0.4)"} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ transition:"stroke 0.5s" }}>
                      <path d="M2 7V5a2 2 0 0 1 2-2h2"/><path d="M2 17v2a2 2 0 0 0 2 2h2"/>
                      <path d="M22 7V5a2 2 0 0 0-2-2h-2"/><path d="M22 17v2a2 2 0 0 1-2 2h-2"/>
                      <rect x="7" y="7" width="10" height="10" rx="1.5"/>
                    </svg>
                 </div>
               </div>

               <div style={{ fontSize:13, fontWeight:600, letterSpacing:".02em", color: scanning ? "#2E7D4F" : "#4A7C59", marginBottom:16, transition:"color 0.4s", textAlign: "center" }}>
                 {scanning ? "Tempelkan Kartu Warga ke HP…" : "Tap NFC Belum Aktif"}
               </div>

               <button onClick={scanning ? stopNFC : startNFC} 
                 style={{
                   width:"100%", padding:"12px 24px", borderRadius:12,
                   background: scanning ? "rgba(200,50,50,0.05)" : "linear-gradient(135deg, #2E7D4F, #6FAF87)",
                   color: scanning ? "#B23A2A" : "#fff",
                   border: scanning ? "1px solid rgba(220,50,50,0.3)" : "none",
                   fontSize:13, fontWeight:800, cursor: "pointer",
                   boxShadow: scanning ? "none" : "0 8px 24px rgba(46,125,79,0.25)",
                 }}>
                 {scanning ? "Stop Scanning" : "Aktifkan NFC Kartu Warga"}
               </button>

               {/* Manual Input Fallback */}
               <div style={{ display: "flex", gap: 8, marginTop: 16, width: "100%" }}>
                 <input type="text" placeholder="Atau ketik ID..." value={manualNfcId} onChange={e => setManualNfcId(e.target.value)}
                  style={{ flex: 1, padding: "10px", borderRadius: 8, border: "1px solid rgba(46,125,79,0.2)", fontSize: 12, outline: "none", background: "#FAF8F3" }} />
                 <button onClick={() => { if(manualNfcId) { nfcAbsensi(manualNfcId); setManualNfcId(""); } }}
                  style={{ padding: "10px 16px", borderRadius: 8, background: "rgba(46,125,79,0.1)", border: "1px solid rgba(46,125,79,0.2)", color: "#1C3A2B", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Cek</button>
               </div>
            </div>

            {/* Kolom Kanan: Saldo Info */}
            <div style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", justifyContent: "center" }}>
            {selectedKK ? (
              <div style={{ animation: "slideIn 0.4s ease" }}>
                <div style={{ background: "linear-gradient(135deg, rgba(46,125,79,0.08), rgba(111,175,135,0.03))", padding: "20px", borderRadius: 16, border: "1px solid rgba(46,125,79,0.15)", marginBottom: 16 }}>
                  <div style={{ fontSize: 11, color: "#4A7C59", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}><User size={12}/> NAMA PEMILIK KARTU</div>
                  <div style={{ fontSize: 24, fontWeight: 900, color: "#1C3A2B", lineHeight: 1.2 }}>{selectedKK.nama}</div>
                  <div style={{ fontSize: 13, color: "#4A7C59", fontWeight: 600, marginTop: 4 }}>Warga RT {selectedKK.rt}</div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div style={{ background: "white", padding: "16px", borderRadius: 16, border: "1px solid rgba(46,125,79,0.15)", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
                    <div style={{ fontSize: 10, color: "#4A7C59", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}><Coins size={10}/> SALDO POIN KAMU</div>
                    <div style={{ fontSize: "clamp(24px, 4vw, 32px)", fontWeight: 900, color: "#2E7D4F", lineHeight: 1 }}>{saldo?.total_poin?.toLocaleString("id-ID") || 0}</div>
                    <div style={{ fontSize: 11, color: "#4E5B52", fontWeight: 600, marginTop: 6 }}>Milik kamu sendiri, bukan gabungan keluarga</div>
                  </div>
                  <div style={{ background: "white", padding: "16px", borderRadius: 16, border: "1px solid rgba(46,125,79,0.15)", boxShadow: "0 4px 12px rgba(0,0,0,0.03)" }}>
                    <div style={{ fontSize: 10, color: "#4A7C59", fontWeight: 800, letterSpacing: "0.1em", marginBottom: 6, display: "flex", alignItems: "center", gap: 6 }}><Recycle size={10}/> KONTRIBUSI</div>
                    <div style={{ fontSize: "clamp(24px, 4vw, 32px)", fontWeight: 900, color: "#1C3A2B", lineHeight: 1 }}>{Number(saldo?.total_setor_kg || 0).toFixed(1)} <span style={{ fontSize: 14, color: "#A8B5A9" }}>kg</span></div>
                    <div style={{ fontSize: 11, color: "#4E5B52", fontWeight: 600, marginTop: 6 }}>Sampah Terdaur</div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: "40px 20px", textAlign: "center", background: "#FAF8F3", border: "2px dashed rgba(46,125,79,0.2)", borderRadius: 16, color: "rgba(46,125,79,0.6)", fontSize: 14, fontWeight: 700, height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                <Info size={32} />
                <p>Tap Kartu Warga kamu di samping<br/>untuk melihat saldo poinmu</p>
              </div>
            )}
            </div>          </div>
        </div>

        {/* Tab Navigation */}
        <div className="hide-scroll" style={{ display: "flex", gap: 12, overflowX: "auto", paddingBottom: 16, marginBottom: 24 }}>
          {[...new Set(hadiahList.map((h) => h.kategori)), "riwayat"].map((key) => {
            const val = KAT_MAP[key] ?? { l: key, i: <Gift size={18} /> };
            return (
            <button key={key} onClick={() => setTab(key)} 
              style={{ padding: "14px 20px", borderRadius: 99, fontSize: 13, fontWeight: 800, border: `1.5px solid ${tab === key ? "#2E7D4F" : "rgba(46,125,79,0.15)"}`, cursor: "pointer", background: tab === key ? "linear-gradient(135deg, #2E7D4F, #6FAF87)" : "white", color: tab === key ? "white" : "#2D5A40", whiteSpace: "nowrap", transition: "all 0.3s", display: "flex", alignItems: "center", gap: 8, boxShadow: tab === key ? "0 8px 24px rgba(46,125,79,0.25)" : "0 2px 8px rgba(0,0,0,0.02)" }}>
              {val.i} {val.l}
            </button>
            );
          })}
        </div>

        {/* Catalog List */}
        {tab !== "riwayat" && (
          <div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(250px,1fr))", gap: 16 }}>
              {hadiahList.filter(h => h.kategori === tab).map(h => {
                const stokAda = h.stok !== null && h.stok !== undefined && Number(h.stok) > 0;
                const cukup = stokAda && saldo && saldo.total_poin >= h.poin_dibutuhkan;
                return (
                  <div key={h.id || h.nama} style={{ background: "white", borderRadius: 20, padding: 24, border: `1.5px solid ${cukup ? "rgba(46,125,79,0.3)" : "rgba(46,125,79,0.08)"}`, boxShadow: cukup ? "0 10px 30px rgba(46,125,79,0.1)" : "0 4px 12px rgba(0,0,0,0.03)", transition: "transform 0.3s" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                      <div style={{ color: cukup ? "#2E7D4F" : "#A8B5A9", background: "rgba(0,0,0,0.02)", width: 48, height: 48, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {KAT_MAP[h.kategori]?.i ? <div style={{transform: "scale(1.8)"}}>{KAT_MAP[h.kategori].i}</div> : <Gift size={24} />}
                      </div>
                      <div style={{ background: cukup ? "rgba(46,125,79,0.1)" : "rgba(0,0,0,0.04)", padding: "6px 12px", borderRadius: 99, fontSize: 11, fontWeight: 800, color: cukup ? "#2E7D4F" : "#A8B5A9", border: `1px solid ${cukup ? "rgba(46,125,79,0.2)" : "transparent"}`, display: "flex", alignItems: "center", gap: 4 }}>
                        <Coins size={12}/> {h.poin_dibutuhkan} Poin
                      </div>
                    </div>
                    <div style={{ fontWeight: 800, fontSize: 16, color: "#1C3A2B", marginBottom: 8, lineHeight: 1.4 }}>{h.nama}</div>
                    <div style={{ fontSize: 12, color: stokAda ? "#4E5B52" : "#B8472F", marginBottom: 20, fontWeight: 700 }}>
                      {h.stok === null || h.stok === undefined
                        ? "Stok belum diatur pengurus"
                        : stokAda ? `Stok tersedia: ${h.stok}` : "Stok habis"}
                    </div>
                    <button disabled={!stokAda} onClick={() => { if (!selectedKK) return showToast("Tap Kartu Warga kamu dulu!", "error"); if (cukup) setConfirm(h); else showToast("Poin kamu belum cukup untuk hadiah ini.", "error"); }}
                      style={{ width: "100%", padding: "12px", borderRadius: 12, border: "none", background: cukup ? "linear-gradient(135deg, #2E7D4F, #6FAF87)" : "#F5F0E8", color: cukup ? "white" : "#A8B5A9", fontSize: 13, fontWeight: 800, cursor: cukup ? "pointer" : "not-allowed", transition: "all 0.3s", boxShadow: cukup ? "0 8px 24px rgba(46,125,79,0.3)" : "none", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                      {!stokAda ? "STOK HABIS" : cukup ? <><Zap size={16}/> TUKAR POIN</> : selectedKK ? "POIN KURANG" : "TAP KARTU DULU"}
                    </button>
                  </div>
                );
              })}
            </div>
            {hadiahList.filter(h => h.kategori === tab).length === 0 && (
              <div role="status" style={{ textAlign: "center", padding: "clamp(30px, 6vw, 60px)", color: "#4E5B52", background: "white", borderRadius: 24, border: "1px dashed rgba(46,125,79,0.2)", fontWeight: 700, lineHeight: 1.6 }}>
                {statusKatalog === "memuat"
                  ? "Memuat katalog hadiah dari server…"
                  : statusKatalog === "gagal"
                    ? "Katalog hadiah gagal dimuat dari server. Coba muat ulang halaman ini sebentar lagi."
                    : hadiahList.length === 0
                      ? "Belum ada hadiah yang tersedia. Pengurus belum mengisi katalog hadiah."
                      : "Belum ada hadiah pada kategori ini."}
              </div>
            )}
          </div>
        )}

        {/* Riwayat Tab */}
        {tab === "riwayat" && (
          <div>
            {!selectedKK ? (
              <div style={{ textAlign: "center", padding: "clamp(30px, 6vw, 60px)", color: "#4E5B52", background: "white", borderRadius: 24, border: "1px dashed rgba(46,125,79,0.2)", fontWeight: 700, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
<Info size={32} /> Tap Kartu Warga kamu dulu untuk melihat riwayat penukaranmu
              </div>
            ) : riwayat.length === 0 ? (
              <div style={{ textAlign: "center", padding: "clamp(30px, 6vw, 60px)", color: "#4E5B52", background: "white", borderRadius: 24, border: "1px dashed rgba(46,125,79,0.2)", fontWeight: 700, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                <History size={32} /> Belum ada riwayat penukaran
              </div>
            ) : (
              <div style={{ background: "white", borderRadius: 24, border: "1px solid rgba(46,125,79,0.15)", overflow: "hidden", boxShadow: "0 10px 40px rgba(0,0,0,0.03)" }}>
                {riwayat.map((r, i) => {
                  const SC: Record<string, string> = { pending: "#D4AC5A", diproses: "#4A7C59", selesai: "#6FAF87", ditolak: "#8B2020" };
                  return (
                    <div key={r.id} style={{ padding: "20px 24px", borderBottom: i < riwayat.length - 1 ? "1px solid rgba(46,125,79,0.08)" : "none", display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ color: "#2E7D4F", background: "rgba(46,125,79,0.05)", width: 44, height: 44, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center" }}>
                        {KAT_MAP[r.katalog_hadiah?.kategori]?.i || <Gift size={20} />}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 800, fontSize: 15, color: "#1C3A2B", marginBottom: 4 }}>{r.katalog_hadiah?.nama || r.nama_item_sementara || "Hadiah Poin"}</div>
                        <div style={{ fontSize: 12, color: "#4E5B52", fontWeight: 600, display: "flex", alignItems: "center", gap: 6 }}><Coins size={12}/> {r.poin_dipakai} Poin · {new Date(r.tgl_request).toLocaleDateString("id-ID")}</div>
                      </div>
                      <div style={{ background: (SC[r.status] || "#4E5B52") + "15", color: SC[r.status] || "#4E5B52", border: `1px solid ${(SC[r.status] || "#4E5B52")}40`, borderRadius: 99, padding: "6px 16px", fontSize: 11, fontWeight: 800, letterSpacing: "0.03em", display: "flex", alignItems: "center", gap: 6, whiteSpace: "nowrap" }}>
                        {r.status === 'selesai' ? <CheckCircle size={12}/> : r.status === 'pending' ? <History size={12}/> : <Info size={12}/>}
                        {r.status === 'pending' ? "Menunggu persetujuan"
                          : r.status === 'selesai' ? "Disetujui"
                          : r.status === 'ditolak' ? "Ditolak — poin dikembalikan"
                          : r.status}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {selectedKK && riwayat.length > 0 && (
              <p style={{ fontSize: 13, color: "#4A7C59", lineHeight: 1.6, marginTop: 16 }}>
                Status <strong>Menunggu persetujuan</strong> berarti permintaanmu sudah tercatat dan stoknya dipesan,
                tetapi hadiah belum bisa diambil. Setelah status berubah menjadi <strong>Disetujui</strong>,
                ambil hadiahnya ke pengurus bank sampah dengan membawa Kartu Warga yang sama.
                Bila <strong>Ditolak</strong>, poinmu dikembalikan ke saldo.
              </p>
            )}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulse-ring {
          0%  { transform: scale(0.85); opacity: 0.75; }
          100% { transform: scale(1.7);  opacity: 0; }
        }
        @keyframes pulse-ring2 {
          0%  { transform: scale(0.85); opacity: 0.45; }
          100% { transform: scale(2.3);  opacity: 0; }
        }
        @keyframes slideIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
}
