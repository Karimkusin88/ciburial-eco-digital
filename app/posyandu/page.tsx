"use client";
import { useState, useEffect, useRef } from "react";
import { 
  Baby, Heart, CheckCircle, Info, Scan, Power, 
  ChevronRight, Save, User, UserCheck, Sparkles, 
  LayoutDashboard, LogOut, ArrowLeft, PartyPopper, Smile, 
  Smartphone, CreditCard, Scale, X
} from "@/components/ui/IkonTangan";

// Poin ditampilkan dari respons server, bukan angka tetap di layar.

// ─── HELPER FUNCTIONS ────────────────────────────────────────────────────────
function hitungUmurLabel(umurBulan: number): string {
  const b = umurBulan;
  return b < 24 ? `${b} bulan` : `${Math.floor(b / 12)} thn ${b % 12} bln`;
}
function statusGiziWHO(bb: number, umurBulan: number): { status: string; color: string; label: string } {
  const b = umurBulan;
  const ideal = b <= 12 ? b * 0.65 + 3 : 6 + (b - 12) * 0.22;
  const r = bb / ideal;
  if (r >= 1.1) return { status: "lebih", color: "var(--warna-peringatan)", label: "Gizi Lebih" };
  if (r >= 0.9) return { status: "normal", color: "var(--warna-sukses)", label: "Gizi Baik" };
  if (r >= 0.75) return { status: "kurang", color: "var(--warna-peringatan)", label: "Gizi Kurang" };
  return { status: "buruk", color: "var(--warna-bahaya)", label: "Gizi Buruk" };
}

// ─── RADAR ANIMATION ─────────────────────────────────────────────────────────
function RadarPing({ active }: { active: boolean }) {
  return (
    <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto" }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          border: `1px solid rgba(196,83,58,${active ? 0.3 : 0.1})`,
          transform: `scale(${i * 0.33})`, transformOrigin: "center",
          animation: active ? `ping ${1 + i * 0.5}s infinite` : "none"
        }} />
      ))}
      {active && (
        <div style={{
          position: "absolute", inset: 0, borderRadius: "50%",
          background: "conic-gradient(from 0deg, transparent 270deg, rgba(46,125,79,0.15) 360deg)",
          animation: "sweep 2s linear infinite",
        }} />
      )}
      <div style={{
        position: "absolute", top: "50%", left: "50%",
        transform: "translate(-50%,-50%)",
        width: active ? 32 : 24, height: active ? 32 : 24,
        borderRadius: "50%",
        background: active ? "var(--warna-aksi)" : "var(--warna-garis)",
        boxShadow: active ? "0 0 30px var(--warna-aksi), 0 0 60px rgba(46,125,79,0.3)" : "none",
        transition: "all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
      }} />
    </div>
  );
}

// ─── CARA KERJA ──────────────────────────────────────────────────────────────
function CaraKerja() {
  const steps = [
    { i: "01", t: "TEMPEL KARTU WARGA", d: "Tempelkan Kartu Warga Bunda di belakang HP atau sensor NFC." },
    { i: "02", t: "CEK DATA", d: "Sistem akan membuka data Bunda & Si Kecil secara pribadi." },
    { i: "03", t: "TIMBANG", d: "Input berat & tinggi badan Si Kecil untuk pantau gizi." },
    { i: "04", t: "DAPAT POIN", d: "Kunjungan rutin Bunda akan mendapatkan Poin Posyandu." },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16, marginTop: 40, width: "100%" }}>
      {steps.map(s => (
        <div key={s.i} style={{ background: "var(--warna-permukaan)", padding: 20, borderRadius: 24, border: "1px solid var(--warna-permukaan-lembut)", boxShadow: "0 4px 12px rgba(46,125,79,0.05)" }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: "var(--warna-aksi)", marginBottom: 8, opacity: 0.5 }}>LANGKAH {s.i}</div>
          <div style={{ fontSize: 14, fontWeight: 900, color: "var(--warna-teks)", marginBottom: 6 }}>{s.t}</div>
          <div style={{ fontSize: 12, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.5 }}>{s.d}</div>
        </div>
      ))}
    </div>
  );
}

export default function PosyanduKioskPage() {
  const [anakList, setAnakList] = useState<any[]>([]);
  const [nfcId, setNfcId] = useState<string>("");
  const [authenticatedIbu, setAuthenticatedIbu] = useState<any | null>(null);
  const [step, setStep] = useState<"scan" | "select" | "input" | "success">("scan");
  const [selectedAnak, setSelectedAnak] = useState<any>(null);
  const [formTK, setFormTK] = useState({ bb_kg: "", tb_cm: "", lila_cm: "", lk_cm: "" });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [resultGizi, setResultGizi] = useState<any>(null);
  const [poinKunjungan, setPoinKunjungan] = useState<{ poin: number; sudah: boolean } | null>(null);
  const [poinTimbangan, setPoinTimbangan] = useState<{ poin: number; sudah: boolean } | null>(null);
  const [scanning, setScanning] = useState(false);
  const nfcRef = useRef<any>(null);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast({ msg: "", ok: true }), 4000);
  }

  // Data ibu & anak hanya dibuka server setelah kartu terverifikasi.
  async function nfcAbsensi(nfcIdRaw: string) {
    const id = nfcIdRaw.replace(/:/g, "").toUpperCase();
    try {
      const res = await fetch("/api/posyandu/verifikasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(data.error || "Kartu Bunda belum terdaftar.", false);
      setNfcId(id);
      setAuthenticatedIbu(data.ibu);
      setAnakList(data.anak ?? []);
      setPoinKunjungan({ poin: Number(data.poin) || 0, sudah: !!data.poin_sudah_hari_ini });
      setStep("select");
      showToast(data.poin_sudah_hari_ini
        ? `Selamat datang, Bunda ${data.ibu.nama}. Poin Posyandu hari ini sudah diterima sebelumnya.`
        : `Selamat datang, Bunda ${data.ibu.nama}. Poin kunjungan +${Number(data.poin) || 0}.`);
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Pakai Chrome Android dan aktifkan NFC, Bunda.", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef; await ndef.scan(); setScanning(true);
      showToast("Kiosk aktif. Silakan tempelkan Kartu Warga Bunda.");
      ndef.addEventListener("reading", ({ serialNumber }: any) => nfcAbsensi(serialNumber));
    } catch { showToast("Gagal mengaktifkan NFC.", false); }
  }

  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch { }
    setScanning(false);
    setAuthenticatedIbu(null);
    setNfcId("");
    setAnakList([]);
    setStep("scan");
    showToast("Sesi berakhir, data dikunci.");
  }

  async function simpanTK() {
    if (!selectedAnak || !formTK.bb_kg) return showToast("Isi berat badan dulu, Bunda.", false);
    setLoading(true);
    try {
      const res = await fetch("/api/posyandu/timbangan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nfc_id: nfcId,
          anak_id: selectedAnak.id,
          bb_kg: Number(formTK.bb_kg),
          tb_cm: formTK.tb_cm ? Number(formTK.tb_cm) : null,
          lila_cm: formTK.lila_cm ? Number(formTK.lila_cm) : null,
          lk_cm: formTK.lk_cm ? Number(formTK.lk_cm) : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { showToast(data.error || "Gagal menyimpan timbangan.", false); setLoading(false); return; }
      setResultGizi(data.status_gizi);
      setPoinTimbangan({ poin: Number(data.poin) || 0, sudah: !!data.poin_sudah_hari_ini });
      setStep("success");
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
    setLoading(false);
  }

  function resetAll() {
    setAuthenticatedIbu(null);
    setNfcId("");
    setAnakList([]);
    setStep("scan");
    setSelectedAnak(null);
    setFormTK({ bb_kg: "", tb_cm: "", lila_cm: "", lk_cm: "" });
    setResultGizi(null);
    setPoinKunjungan(null);
    setPoinTimbangan(null);
  }

  // Sesi kiosk: data ibu/anak tidak boleh tertinggal di layar bersama.
  // Diam 90 detik (30 detik di layar berhasil) kembali ke awal terkunci;
  // setiap langkah/isian baru mengulang hitungan.
  useEffect(() => {
    if (step === "scan") return;
    const t = setTimeout(() => {
      resetAll();
      showToast("Sesi selesai, data dikunci. Terima kasih, Bunda.");
    }, step === "success" ? 30000 : 90000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selectedAnak, formTK]);

  const myAnakList = authenticatedIbu ? anakList : [];
  const IS = { width: "100%", padding: "16px 20px", borderRadius: 16, border: "2px solid var(--warna-garis)", fontSize: 16, background: "var(--warna-permukaan)", outline: "none", boxSizing: "border-box" as const, fontFamily: "inherit", color: "var(--warna-teks)", fontWeight: 700 };

  return (
    <div style={{ minHeight: "100vh", background: "var(--warna-latar)", fontFamily: "'Inter', system-ui, sans-serif", position: "relative", overflow: "hidden" }}>

      <style>{`
        @keyframes slide-up { from{transform:translateY(16px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes pop { 0%{transform:scale(0.8);opacity:0} 100%{transform:scale(1);opacity:1} }
        @keyframes ping { 0%{transform:scale(1);opacity:0.8} 100%{transform:scale(1.6);opacity:0} }
        @keyframes sweep { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes float { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-8px)} }
        .posyandu-btn { transition:all 0.3s cubic-bezier(.175,.885,.32,1.275); cursor:pointer; }
        .posyandu-btn:hover { transform:translateY(-2px); filter:brightness(1.05); }
        .posyandu-btn:active { transform:translateY(0); }
      `}</style>

      {toast.msg && (
        <div style={{ position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "var(--warna-aksi)" : "var(--warna-bahaya)", color: "#FFF", padding: "14px 28px", borderRadius: 99, zIndex: 999, fontSize: 14, fontWeight: 800, boxShadow: "var(--bayangan-angkat)", animation: "slide-up 0.4s ease", maxWidth: "90vw", textAlign: "center" }}>
          {toast.msg}
        </div>
      )}

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 clamp(16px, 4vw, 20px)", minHeight: "100vh", display: "flex", flexDirection: "column" }}>

        <header style={{ textAlign: "center", paddingTop: 48, marginBottom: 32 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".25em", color: "var(--warna-aksi)", marginBottom: 8, textTransform: "uppercase" }}>
            POSYANDU KAMPUNG CIBURIAL
          </div>
          <h1 style={{ margin: "0 0 10px", fontSize: "clamp(32px,8vw,48px)", fontWeight: 900, color: "var(--warna-teks)", lineHeight: 1, letterSpacing: "-.03em", display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            Posyandu Ciburial <Baby size={40} color="var(--warna-aksi)" />
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.6 }}>
            {authenticatedIbu ? <span style={{display:"flex", alignItems:"center", justifyContent:"center", gap:8}}><Smile size={18}/> Halo Bunda {authenticatedIbu.nama}!</span> : "Pantau tumbuh kembang si kecil secara digital"}
          </p>
        </header>

        {/* ─── SCAN STEP (LOCKED) ─── */}
        {step === "scan" && (
          <div style={{ animation: "slide-up 0.5s ease" }}>
            <div style={{ background: "var(--warna-permukaan)", borderRadius: 32, padding: "clamp(24px, 5vw, 48px) clamp(16px, 4vw, 32px)", boxShadow: "var(--bayangan-kartu)", textAlign: "center", border: "1px solid var(--warna-permukaan-lembut)" }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 24, fontWeight: 900, color: "var(--warna-teks)" }}>Selamat Datang Bunda!</h3>
              <p style={{ margin: "0 0 40px", fontSize: 15, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.6 }}>
                Tempelkan Kartu Warga Bunda untuk membuka data anak dan mencatat timbangan hari ini.
              </p>

              <div style={{ position: "relative", width: 140, height: 140, margin: "0 auto 20px" }}>
                {scanning && <>
                  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(46,125,79,0.5)", animation: "nfc-pulse 2.2s ease-out infinite" }} />
                  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid rgba(46,125,79,0.25)", animation: "nfc-pulse 2.2s ease-out infinite 0.5s" }} />
                  <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "1px solid rgba(46,125,79,0.12)", animation: "nfc-pulse 2.2s ease-out infinite 1s" }} />
                </>}
                <div style={{
                  position: "absolute", inset: 0, borderRadius: "50%",
                  background: scanning ? "var(--warna-sukses-latar)" : "var(--warna-permukaan)",
                  border: `2px solid ${scanning ? "rgba(46,125,79,0.6)" : "rgba(46,125,79,0.2)"}`,
                  display: "flex", alignItems: "center", justifyContent: "center",
                  transition: "all 0.5s",
                  boxShadow: scanning ? "0 0 32px rgba(46,125,79,0.2)" : "none",
                  color: scanning ? "var(--warna-aksi)" : "rgba(46,125,79,0.4)"
                }}>
                  <Scan size={52} strokeWidth={1.3} />
                </div>
              </div>
              <div style={{ fontSize: 13, fontWeight: 600, color: scanning ? "var(--warna-aksi)" : "var(--warna-teks-samar)", marginBottom: 20, transition: "color 0.4s", textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {scanning ? <><Info size={14}/> Tempelkan Kartu Warga ke belakang HP...</> : <><Power size={14}/> Pemindai NFC belum aktif</>}
              </div>
              <button onClick={scanning ? stopNFC : startNFC} className="posyandu-btn"
                style={{ width: "100%", borderRadius: 14, padding: "16px 24px", border: scanning ? "1px solid rgba(46,125,79,0.3)" : "none",
                  background: scanning ? "rgba(46,125,79,0.05)" : "linear-gradient(135deg,var(--warna-aksi),var(--warna-aksi-gelap))",
                  color: scanning ? "var(--warna-aksi)" : "white", fontSize: 15, fontWeight: 800,
                  boxShadow: "var(--bayangan-kartu)",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                {scanning ? <><X size={18} /> Berhenti Memindai</> : <><Scan size={18} /> Aktifkan Pemindai Kartu</>}
              </button>
              {!scanning && <div style={{ marginTop: 10, fontSize: 10, color: "var(--warna-teks-samar)", textAlign: "center" }}>Chrome Android · NFC harus aktif</div>}
              <style>{`
                @keyframes nfc-pulse {
                  0%  { transform: scale(0.85); opacity: 0.75; }
                  100% { transform: scale(2.2); opacity: 0; }
                }
              `}</style>
            </div>

            <CaraKerja />
          </div>
        )}

        {/* ─── SELECT ANAK STEP ─── */}
        {step === "select" && authenticatedIbu && (
          <div style={{ flex: 1, animation: "slide-up 0.4s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: "var(--warna-teks)", display: "flex", alignItems: "center", gap: 8 }}>Pilih Buah Hati <Baby size={20} color="var(--warna-aksi)" /></h3>
              <button onClick={resetAll} style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-utama)", fontSize: 12, fontWeight: 800, padding: "0 18px", minHeight: 44, borderRadius: 99, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}><LogOut size={14}/> Selesai</button>
            </div>
            
            {poinKunjungan && (
              <div style={{ marginBottom: 16, padding: "12px 16px", borderRadius: 16, background: "var(--warna-sukses-latar)", color: "var(--warna-sukses)", fontSize: 14, fontWeight: 700 }}>
                {poinKunjungan.poin > 0
                  ? `Poin kunjungan hari ini: +${poinKunjungan.poin} poin.`
                  : "Poin Posyandu hari ini sudah diterima sebelumnya."}
              </div>
            )}
            {myAnakList.length === 0 ? (
              <div style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(24px, 5vw, 40px)", textAlign: "center", color: "var(--warna-teks-samar)", border: "2px dashed var(--warna-garis)" }}>
                <div style={{ fontSize: 48, marginBottom: 12, display: "flex", justifyContent: "center" }}><Info size={48} /></div>
                Bunda belum mendaftarkan data balita.<br/>Silakan hubungi Kader Posyandu.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {myAnakList.map(a => (
                  <button key={a.id} onClick={() => { setSelectedAnak(a); setStep("input"); }} className="posyandu-btn"
                    style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(16px, 4vw, 24px)", border: "1.5px solid var(--warna-garis)", display: "flex", alignItems: "center", gap: 16, width: "100%", textAlign: "left", boxShadow: "0 4px 12px rgba(0,0,0,0.04)" }}>
                    <div style={{ width: 56, height: 56, borderRadius: 18, background: a.jenis_kelamin === "L" ? "var(--warna-info-latar)" : "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, color: a.jenis_kelamin === "L" ? "var(--warna-info)" : "var(--warna-aksen)" }}>
                      <User size={32} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 900, fontSize: 18, color: "var(--warna-teks)" }}>{a.nama}</div>
                      <div style={{ fontSize: 13, color: "var(--warna-teks-samar)", fontWeight: 700 }}>{hitungUmurLabel(a.umur_bulan)}</div>
                    </div>
                    <div style={{ color: "var(--warna-aksi)" }}><ChevronRight size={24} /></div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── INPUT STEP ─── */}
        {step === "input" && selectedAnak && (
          <div style={{ flex: 1, animation: "slide-up 0.4s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <button onClick={() => setStep("select")} style={{ background: "none", border: "none", color: "var(--warna-aksi)", fontSize: 14, fontWeight: 800, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={18}/> Pilih Anak Lain</button>
              <button onClick={resetAll} style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-utama)", fontSize: 12, fontWeight: 800, padding: "0 18px", minHeight: 44, borderRadius: 99, cursor: "pointer" }}>Selesai</button>
            </div>

            <div style={{ background: "var(--warna-permukaan)", borderRadius: 28, padding: "clamp(20px, 4vw, 32px)", boxShadow: "var(--bayangan-kartu)", border: "1px solid var(--warna-permukaan-lembut)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: selectedAnak.jenis_kelamin === "L" ? "var(--warna-info-latar)" : "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: selectedAnak.jenis_kelamin === "L" ? "var(--warna-info)" : "var(--warna-aksen)" }}>
                  <User size={28} />
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 20, color: "var(--warna-teks)" }}>{selectedAnak.nama}</div>
                  <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", fontWeight: 700, letterSpacing: "0.05em" }}>Umur {hitungUmurLabel(selectedAnak.umur_bulan)}</div>
                </div>
              </div>

              {formTK.bb_kg && (() => {
                const gz = statusGiziWHO(Number(formTK.bb_kg), selectedAnak.umur_bulan);
                return (
                  <div style={{ padding: 16, background: "var(--warna-permukaan-lembut)", border: `2px solid ${gz.color}`, borderRadius: 20, marginBottom: 24, fontSize: 15, color: gz.color, fontWeight: 800, textAlign: "center", animation: "pop 0.3s ease", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                    <Info size={18} /> Status Gizi: <b>{gz.label}</b>
                  </div>
                );
              })()}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 800, color: "var(--warna-teks-samar)", letterSpacing: ".1em", display: "block", marginBottom: 8 }}>BERAT (KG) *</label>
                  <div style={{position:"relative"}}>
                    <input type="number" value={formTK.bb_kg} onChange={e => setFormTK({ ...formTK, bb_kg: e.target.value })} placeholder="0.0" style={IS} />
                    <Scale size={18} style={{position:"absolute", right:16, top:"50%", transform:"translateY(-50%)", color:"var(--warna-teks-samar)"}}/>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 800, color: "var(--warna-teks-samar)", letterSpacing: ".1em", display: "block", marginBottom: 8 }}>TINGGI (CM)</label>
                  <div style={{position:"relative"}}>
                    <input type="number" value={formTK.tb_cm} onChange={e => setFormTK({ ...formTK, tb_cm: e.target.value })} placeholder="0" style={IS} />
                    <LayoutDashboard size={18} style={{position:"absolute", right:16, top:"50%", transform:"translateY(-50%)", color:"var(--warna-teks-samar)"}}/>
                  </div>
                </div>
              </div>

              <button onClick={simpanTK} disabled={loading} className="posyandu-btn"
                style={{ width: "100%", background: loading ? "var(--warna-garis)" : "var(--warna-aksi)", color: "white", border: "none", borderRadius: 20, padding: "clamp(16px, 4vw, 20px)", fontSize: 17, fontWeight: 900, boxShadow: "var(--bayangan-kartu)", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                {loading ? "MENYIMPAN..." : <><Save size={20} /> Simpan Timbangan</>}
              </button>
            </div>
          </div>
        )}

        {/* ─── SUCCESS STEP ─── */}
        {step === "success" && resultGizi && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", animation: "pop 0.5s ease" }}>
            <div style={{ marginBottom: 24, animation: "float 2s ease-in-out infinite", color: "var(--warna-aksi)" }}>
              {resultGizi.status === "normal" ? <PartyPopper size={80} /> : <Heart size={80} />}
            </div>
            <h2 style={{ margin: "0 0 12px", fontSize: 32, fontWeight: 900, color: "var(--warna-teks)" }}>Berhasil!</h2>
            <div style={{ fontSize: 20, fontWeight: 800, color: resultGizi.status === "normal" ? "var(--warna-sukses)" : resultGizi.status === "buruk" ? "var(--warna-bahaya)" : "var(--warna-peringatan)", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <CheckCircle size={24} /> {resultGizi.label}
            </div>
            <p style={{ fontSize: 16, color: "var(--warna-teks-lembut)", fontWeight: 600, marginBottom: 32 }}>
              Data {selectedAnak?.nama} sudah tercatat.<br/>
              {poinTimbangan && poinTimbangan.poin > 0
                ? `Bunda mendapat +${poinTimbangan.poin} poin Posyandu.`
                : poinTimbangan?.sudah || poinKunjungan?.sudah
                  ? "Poin Posyandu hari ini sudah diterima sebelumnya, jadi tidak ditambah lagi."
                  : "Poin Posyandu mengikuti catatan kunjungan hari ini."}
            </p>
            <button onClick={resetAll} className="posyandu-btn"
              style={{ background: "var(--warna-aksi)", color: "white", border: "none", borderRadius: 20, padding: "clamp(16px, 4vw, 20px) clamp(30px, 6vw, 60px)", fontSize: 18, fontWeight: 900, boxShadow: "var(--bayangan-kartu)", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              Selesai <CheckCircle size={20} />
            </button>
          </div>
        )}

        <footer style={{ textAlign: "center", padding: "40px 0", opacity: 0.3 }}>
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".2em", color: "var(--warna-teks)" }}>
            KIOSK MANDIRI POSYANDU CIBURIAL
          </div>
        </footer>

      </div>
    </div>
  );
}
