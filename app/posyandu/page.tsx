"use client";
import SelipanInfo from "@/components/SelipanInfo";
import { useState, useEffect, useRef } from "react";
import { 
  Baby, Heart, CheckCircle, Info, Scan, Power, 
  ChevronRight, Save, User, UserCheck, Sparkles, 
  LayoutDashboard, LogOut, ArrowLeft, PartyPopper, Smile, 
  Smartphone, CreditCard, Scale, X
} from "@/components/ui/IkonTangan";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { nilaiGiziWho } from "@/lib/posyandu-gizi";

// Poin ditampilkan dari respons server, bukan angka tetap di layar.

// ─── HELPER FUNCTIONS ────────────────────────────────────────────────────────
function hitungUmurLabel(umurBulan: number): string {
  const b = umurBulan;
  return b < 24 ? `${b} bulan` : `${Math.floor(b / 12)} thn ${b % 12} bln`;
}


function fmtTglPosyandu(tgl: string): string {
  if (!tgl) return "-";
  return new Date(tgl + "T00:00:00+07:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}

// Grafik tumbuh kembang baca saja untuk ibu: berat (hijau) dan
// tinggi (krem gelap) dari riwayat timbangan anaknya sendiri.
function GrafikTumbuhKembang({ timbangan }: { timbangan: any[] }) {
  const data = [...timbangan].sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  if (data.length < 2) {
    return <div style={{ textAlign: "center", padding: 24, color: "var(--warna-teks-lembut)", fontSize: 15.5, fontWeight: 600 }}>Grafik muncul setelah ada minimal dua kali timbangan.</div>;
  }
  const W = 320, H = 170, P = 34;
  const garis = (ambil: (d: any) => number | null, warna: string) => {
    const titik = data.map((d, i) => ({ x: P + (i * (W - P * 2)) / (data.length - 1), v: ambil(d) })).filter((t) => t.v);
    if (titik.length < 2) return null;
    const maks = Math.max(...titik.map((t) => t.v!)) * 1.12;
    const min = Math.max(0, Math.min(...titik.map((t) => t.v!)) * 0.88);
    const y = (v: number) => H - P - ((v - min) / Math.max(0.1, maks - min)) * (H - P * 2);
    const path = titik.map((t, i) => `${i === 0 ? "M" : "L"}${t.x.toFixed(1)},${y(t.v!).toFixed(1)}`).join(" ");
    return (
      <g key={warna}>
        <path d={path} fill="none" stroke={warna} strokeWidth={3} strokeLinecap="round" />
        {titik.map((t, i) => <circle key={i} cx={t.x} cy={y(t.v!)} r={4} fill={warna} />)}
      </g>
    );
  };
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", display: "block" }} role="img" aria-label="Grafik berat dan tinggi badan anak">
        {[0, 0.5, 1].map((t) => <line key={t} x1={P} x2={W - P} y1={P + t * (H - P * 2)} y2={P + t * (H - P * 2)} stroke="var(--warna-garis)" strokeWidth={1} />)}
        {garis((d) => d.bb_kg, "#2E7D4F")}
        {garis((d) => d.tb_cm, "#B8943F")}
        <text x={P} y={H - 8} fontSize={10} fill="var(--warna-teks-samar)">{fmtTglPosyandu(data[0].tanggal)}</text>
        <text x={W - P} y={H - 8} fontSize={10} textAnchor="end" fill="var(--warna-teks-samar)">{fmtTglPosyandu(data[data.length - 1].tanggal)}</text>
      </svg>
      <div style={{ display: "flex", gap: 18, justifyContent: "center", fontSize: 13.5, fontWeight: 800, color: "var(--warna-teks-lembut)" }}>
        <span><span style={{ color: "#2E7D4F" }}>●</span> Berat badan (kg)</span>
        <span><span style={{ color: "#B8943F" }}>●</span> Tinggi badan (cm)</span>
      </div>
    </div>
  );
}

function JadwalPosyanduBanner({ jadwal }: { jadwal: any[] }) {
  if (!jadwal.length) return null;
  const j = jadwal[0];
  return (
    <div style={{ background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", borderRadius: 20, padding: "16px 20px", marginBottom: 20, textAlign: "left" }}>
      <div style={{ fontSize: 12.5, fontWeight: 900, letterSpacing: ".1em", color: "var(--warna-aksi)", marginBottom: 4 }}>JADWAL POSYANDU TERDEKAT</div>
      <div style={{ fontSize: 17.5, fontWeight: 900, color: "var(--warna-teks)" }}>{fmtTglPosyandu(j.tanggal)}{j.jam_mulai ? ` · pukul ${String(j.jam_mulai).slice(0, 5)} WIB` : ""}</div>
      <div style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)", fontWeight: 600, marginTop: 2 }}>
        {j.lokasi ? `${j.lokasi} · ` : ""}Bawa e-KTP dan Buku KIA. Pengingat dikirim lewat WhatsApp.
      </div>
    </div>
  );
}

// ─── CARA KERJA ──────────────────────────────────────────────────────────────
function CaraKerja() {
  const steps = [
    { i: "01", t: "TEMPEL E-KTP", d: "Tempelkan e-KTP Ibu di belakang HP atau sensor NFC." },
    { i: "02", t: "CEK DATA", d: "Lihat grafik tumbuh kembang dan riwayat anak Ibu sendiri." },
    { i: "03", t: "TIMBANG", d: "Catat berat dan tinggi badan anak untuk melihat gizinya." },
    { i: "04", t: "LAPORAN WA", d: "Sesudah ditimbang, Ibu menerima laporan pribadi anaknya lewat WhatsApp." },
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16, marginTop: 40, width: "100%" }}>
      {steps.map(s => (
        <div key={s.i} style={{ background: "var(--warna-permukaan)", padding: 20, borderRadius: 24, border: "1px solid var(--warna-permukaan-lembut)", boxShadow: "0 4px 12px rgba(46,125,79,0.05)" }}>
          <div style={{ fontSize: 11.5, fontWeight: 900, color: "var(--warna-aksi)", marginBottom: 8, opacity: 0.5 }}>LANGKAH {s.i}</div>
          <div style={{ fontSize: 15.5, fontWeight: 900, color: "var(--warna-teks)", marginBottom: 6 }}>{s.t}</div>
          <div style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.5 }}>{s.d}</div>
        </div>
      ))}
    </div>
  );
}

export default function PosyanduKioskPage() {
  const [anakList, setAnakList] = useState<any[]>([]);
  const [nfcId, setNfcId] = useState<string>("");
  const [authenticatedIbu, setAuthenticatedIbu] = useState<any | null>(null);
  const [step, setStep] = useState<"scan" | "select" | "input" | "riwayat" | "success">("scan");
  const [jadwal, setJadwal] = useState<any[]>([]);
  const [selectedAnak, setSelectedAnak] = useState<any>(null);
  const [formTK, setFormTK] = useState({ bb_kg: "", tb_cm: "", lila_cm: "", lk_cm: "" });
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [resultGizi, setResultGizi] = useState<any>(null);
  const [resultPenilaian, setResultPenilaian] = useState<any>(null);
  const [resultDuaT, setResultDuaT] = useState<any>(null);
  const [poinKunjungan, setPoinKunjungan] = useState<{ poin: number; sudah: boolean; dipause?: boolean } | null>(null);
  const [poinTimbangan, setPoinTimbangan] = useState<{ poin: number; sudah: boolean; dipause?: boolean } | null>(null);
  const [scanning, setScanning] = useState(false);
  const nfcRef = useRef<any>(null);

  useEffect(() => {
    fetch("/api/posyandu/jadwal").then((r) => r.json()).then((d) => setJadwal(d.jadwal ?? [])).catch(() => {});
  }, []);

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
      if (!res.ok || !data.ok) return showToast(data.error || "Kartu Ibu belum terdaftar.", false);
      setNfcId(id);
      setAuthenticatedIbu(data.ibu);
      setAnakList(data.anak ?? []);
      if (data.jadwal) setJadwal(data.jadwal);
      setPoinKunjungan({ poin: Number(data.poin) || 0, sudah: !!data.poin_sudah_hari_ini, dipause: !!data.poin_dipause });
      setStep("select");
      showToast(data.poin_dipause
        ? `Selamat datang, Bu ${data.ibu.nama}.`
        : data.poin_sudah_hari_ini
          ? `Selamat datang, Bu ${data.ibu.nama}. Poin Posyandu hari ini sudah diterima sebelumnya.`
          : `Selamat datang, Bu ${data.ibu.nama}. Poin kunjungan +${Number(data.poin) || 0}.`);
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Pakai Chrome Android dan aktifkan NFC dulu, Bu.", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef; await ndef.scan(); setScanning(true);
      showToast("Kiosk aktif. Silakan tempelkan e-KTP Ibu.");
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
    if (!selectedAnak || !formTK.bb_kg) return showToast("Isi berat badan dulu, Bu.", false);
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
      setResultPenilaian(data.penilaian ?? null);
      setResultDuaT(data.dua_t ?? null);
      setPoinTimbangan({ poin: Number(data.poin) || 0, sudah: !!data.poin_sudah_hari_ini, dipause: !!data.poin_dipause });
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
      showToast("Sesi selesai, data dikunci. Terima kasih, Bu.");
    }, step === "success" ? 30000 : 90000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, selectedAnak, formTK]);

  const myAnakList = authenticatedIbu ? anakList : [];
  const IS = { width: "100%", padding: "16px 20px", borderRadius: 16, border: "2px solid var(--warna-garis)", fontSize: 17.5, background: "var(--warna-permukaan)", outline: "none", boxSizing: "border-box" as const, fontFamily: "inherit", color: "var(--warna-teks)", fontWeight: 700 };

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
        <div style={{ position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "var(--warna-aksi)" : "var(--warna-bahaya)", color: "#FFF", padding: "14px 28px", borderRadius: 99, zIndex: 999, fontSize: 15.5, fontWeight: 800, boxShadow: "var(--bayangan-angkat)", animation: "slide-up 0.4s ease", maxWidth: "90vw", textAlign: "center" }}>
          {toast.msg}
        </div>
      )}

      <div style={{ maxWidth: 600, margin: "0 auto", padding: "0 clamp(16px, 4vw, 20px)", minHeight: "100vh", display: "flex", flexDirection: "column" }}>

        <header style={{ textAlign: "center", paddingTop: 48, marginBottom: 32 }}>
          <h1 className="fnt" style={{ margin: "0 0 10px", fontSize: "calc(clamp(32px,8vw,48px) + 1.5px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.1, letterSpacing: "-.02em", display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}>
            Posyandu Ciburial <Baby size={41.5} color="var(--warna-aksi)" />
          </h1>
          <p style={{ margin: 0, fontSize: 16.5, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.6 }}>
            {authenticatedIbu ? <span style={{display:"flex", alignItems:"center", justifyContent:"center", gap:8}}><Smile size={19.5}/> Halo Bu {authenticatedIbu.nama}!</span> : "Pantau tumbuh kembang anak"}
          </p>
        </header>

        {/* ─── SCAN STEP (LOCKED) ─── */}
        {step === "scan" && (
          <div style={{ animation: "slide-up 0.5s ease" }}>
            <JadwalPosyanduBanner jadwal={jadwal} />
            <div style={{ background: "var(--warna-permukaan)", borderRadius: 32, padding: "clamp(24px, 5vw, 48px) clamp(16px, 4vw, 32px)", boxShadow: "var(--bayangan-kartu)", textAlign: "center", border: "1px solid var(--warna-permukaan-lembut)" }}>
              <h3 style={{ margin: "0 0 12px", fontSize: 25.5, fontWeight: 900, color: "var(--warna-teks)" }}>Selamat datang</h3>
              <p style={{ margin: "0 0 40px", fontSize: 16.5, color: "var(--warna-teks-lembut)", fontWeight: 600, lineHeight: 1.6 }}>
                Tempelkan e-KTP Ibu untuk membuka data anak dan mencatat timbangan hari ini.
              </p>

              <div style={{ margin: "0 auto 8px" }}>
                <AnimasiTempelKartu scanning={scanning} berhasil={!!authenticatedIbu} label="Posyandu" />
              </div>
              <div style={{ fontSize: 14.5, fontWeight: 600, color: scanning ? "var(--warna-aksi)" : "var(--warna-teks-samar)", marginBottom: 20, transition: "color 0.4s", textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {scanning ? <><Info size={15.5}/> Tempelkan e-KTP ke belakang HP...</> : <><Power size={15.5}/> Pemindai NFC belum aktif</>}
              </div>
              <button onClick={scanning ? stopNFC : startNFC} className="posyandu-btn"
                style={{ width: "100%", borderRadius: 14, padding: "16px 24px", border: scanning ? "1px solid rgba(46,125,79,0.3)" : "none",
                  background: scanning ? "rgba(46,125,79,0.05)" : "linear-gradient(135deg,var(--warna-aksi),var(--warna-aksi-gelap))",
                  color: scanning ? "var(--warna-aksi)" : "white", fontSize: 16.5, fontWeight: 800,
                  boxShadow: "var(--bayangan-kartu)",
                  display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                {scanning ? <><X size={19.5} /> Berhenti Memindai</> : <><Scan size={19.5} /> Aktifkan Pemindai Kartu</>}
              </button>
              {!scanning && <div style={{ marginTop: 10, fontSize: 11.5, color: "var(--warna-teks-samar)", textAlign: "center" }}>Chrome Android · NFC harus aktif</div>}
            </div>

            <CaraKerja />
          </div>
        )}

        {/* ─── SELECT ANAK STEP ─── */}
        {step === "select" && authenticatedIbu && (
          <div style={{ flex: 1, animation: "slide-up 0.4s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 21.5, fontWeight: 900, color: "var(--warna-teks)", display: "flex", alignItems: "center", gap: 8 }}>Pilih anak <Baby size={21.5} color="var(--warna-aksi)" /></h3>
              <button onClick={resetAll} style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-utama)", fontSize: 13.5, fontWeight: 800, padding: "0 18px", minHeight: 44, borderRadius: 99, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}><LogOut size={15.5}/> Selesai</button>
            </div>
            
            {poinKunjungan && (
              <div style={{ marginBottom: 16, padding: "12px 16px", borderRadius: 16, background: "var(--warna-sukses-latar)", color: "var(--warna-sukses)", fontSize: 15.5, fontWeight: 700 }}>
                {poinKunjungan.dipause
                  ? "Kehadiran Ibu tercatat. Poin Posyandu sedang dipause, poin saat ini khusus Bank Sampah. Saldo poin lama tetap aman."
                  : poinKunjungan.poin > 0
                    ? `Poin kunjungan hari ini: +${poinKunjungan.poin} poin.`
                    : "Poin Posyandu hari ini sudah diterima sebelumnya."}
              </div>
            )}
            {myAnakList.length === 0 ? (
              <div style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(24px, 5vw, 40px)", textAlign: "center", color: "var(--warna-teks-samar)", border: "2px dashed var(--warna-garis)" }}>
                <div style={{ fontSize: 49.5, marginBottom: 12, display: "flex", justifyContent: "center" }}><Info size={49.5} /></div>
                Ibu belum mendaftarkan data balita.<br/>Silakan hubungi Kader Posyandu.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {myAnakList.map(a => (
                  <button key={a.id} onClick={() => { setSelectedAnak(a); setStep("input"); }} className="posyandu-btn"
                    style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(16px, 4vw, 24px)", border: "1.5px solid var(--warna-garis)", display: "flex", alignItems: "center", gap: 16, width: "100%", textAlign: "left", boxShadow: "0 4px 12px rgba(0,0,0,0.04)" }}>
                    <div style={{ width: 56, height: 56, borderRadius: 18, background: a.jenis_kelamin === "L" ? "var(--warna-info-latar)" : "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 29.5, color: a.jenis_kelamin === "L" ? "var(--warna-info)" : "var(--warna-aksen)" }}>
                      <User size={33.5} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 900, fontSize: 19.5, color: "var(--warna-teks)" }}>{a.nama}</div>
                      <div style={{ fontSize: 14.5, color: "var(--warna-teks-samar)", fontWeight: 700 }}>{hitungUmurLabel(a.umur_bulan)}</div>
                    </div>
                    <div style={{ color: "var(--warna-aksi)" }}><ChevronRight size={25.5} /></div>
                  </button>
                ))}
                {myAnakList.map(a => (
                  <button key={`riwayat-${a.id}`} onClick={() => { setSelectedAnak(a); setStep("riwayat"); }} className="posyandu-btn"
                    style={{ background: "var(--warna-sukses-latar)", borderRadius: 18, padding: "14px 18px", border: "1.5px solid var(--warna-garis)", width: "100%", textAlign: "left", fontSize: 15.5, fontWeight: 900, color: "var(--warna-utama)" }}>
                    Lihat grafik & riwayat {a.nama} (baca saja)
                  </button>
                ))}
              </div>
            )}
          </div>
        )}


        {/* ─── RIWAYAT ANAK (BACA SAJA) ─── */}
        {step === "riwayat" && selectedAnak && (
          <div style={{ flex: 1, animation: "slide-up 0.4s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <button onClick={() => setStep("select")} style={{ background: "none", border: "none", color: "var(--warna-aksi)", fontSize: 15.5, fontWeight: 800, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={19.5}/> Kembali</button>
              <button onClick={resetAll} style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-utama)", fontSize: 13.5, fontWeight: 800, padding: "0 18px", minHeight: 44, borderRadius: 99, cursor: "pointer" }}>Selesai</button>
            </div>
            <JadwalPosyanduBanner jadwal={jadwal} />
            <div style={{ background: "var(--warna-permukaan)", borderRadius: 28, padding: "clamp(20px,4vw,32px)", boxShadow: "var(--bayangan-kartu)", border: "1px solid var(--warna-permukaan-lembut)", marginBottom: 16 }}>
              <h3 style={{ margin: "0 0 4px", fontSize: 23.5, fontWeight: 900, color: "var(--warna-teks)" }}>Tumbuh Kembang {selectedAnak.nama}</h3>
              <p style={{ margin: "0 0 16px", fontSize: 14.5, color: "var(--warna-teks-lembut)", fontWeight: 600 }}>
                Umur {hitungUmurLabel(selectedAnak.umur_bulan)} · Penilaian standar WHO · Halaman ini hanya untuk dilihat, perubahan data lewat kader.
              </p>
              <GrafikTumbuhKembang timbangan={selectedAnak.riwayat?.timbangan ?? []} />
              {selectedAnak.riwayat?.dua_t?.duaT && (
                <div style={{ marginTop: 16, padding: 14, borderRadius: 16, background: "#F9ECE8", color: "#8B2020", fontSize: 15.5, fontWeight: 700 }}>
                  Perhatian 2T: {selectedAnak.riwayat.dua_t.keterangan}
                </div>
              )}
            </div>

            <div style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(16px,4vw,24px)", border: "1px solid var(--warna-permukaan-lembut)", marginBottom: 16 }}>
              <h4 style={{ margin: "0 0 12px", fontSize: 17.5, fontWeight: 900, color: "var(--warna-teks)" }}>Riwayat Timbangan</h4>
              {(selectedAnak.riwayat?.timbangan ?? []).length === 0
                ? <p style={{ color: "var(--warna-teks-lembut)", fontWeight: 600, fontSize: 15.5 }}>Belum ada catatan timbangan.</p>
                : [...selectedAnak.riwayat.timbangan].reverse().map((t: any) => (
                  <div key={t.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--warna-garis)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                      <b style={{ color: "var(--warna-teks)" }}>{fmtTglPosyandu(t.tanggal)}</b>
                      <span style={{ color: t.warna, fontWeight: 900, fontSize: 14.5 }}>{t.label}{t.stunting ? " · stunting" : ""}</span>
                    </div>
                    <div style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)", fontWeight: 600, marginTop: 2 }}>
                      {t.bb_kg} kg{t.tb_cm ? ` · ${t.tb_cm} cm` : ""} · {t.ringkasan}
                    </div>
                  </div>
                ))}
            </div>

            <div style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(16px,4vw,24px)", border: "1px solid var(--warna-permukaan-lembut)", marginBottom: 16 }}>
              <h4 style={{ margin: "0 0 12px", fontSize: 17.5, fontWeight: 900, color: "var(--warna-teks)" }}>Imunisasi</h4>
              {(selectedAnak.riwayat?.imunisasi ?? []).length === 0
                ? <p style={{ color: "var(--warna-teks-lembut)", fontWeight: 600, fontSize: 15.5 }}>Jadwal imunisasi belum dibuat, hubungi kader.</p>
                : selectedAnak.riwayat.imunisasi.map((im: any) => (
                  <div key={im.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "10px 0", borderBottom: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, color: "var(--warna-teks)", fontSize: 15.5 }}>{im.label}</span>
                    <span style={{ fontSize: 14.5, fontWeight: 800, color: im.status === "sudah" ? "var(--warna-sukses)" : "var(--warna-peringatan)" }}>
                      {im.status === "sudah" ? `Sudah ${fmtTglPosyandu(im.tanggal_realisasi)}` : im.status === "terlewat" ? "Terlewat" : `Jadwal ${fmtTglPosyandu(im.tanggal_jadwal)}`}
                    </span>
                  </div>
                ))}
            </div>

            {((selectedAnak.riwayat?.layanan ?? []).length > 0 || (selectedAnak.riwayat?.rujukan ?? []).length > 0) && (
              <div style={{ background: "var(--warna-permukaan)", borderRadius: 24, padding: "clamp(16px,4vw,24px)", border: "1px solid var(--warna-permukaan-lembut)", marginBottom: 16 }}>
                <h4 style={{ margin: "0 0 12px", fontSize: 17.5, fontWeight: 900, color: "var(--warna-teks)" }}>Layanan & Rujukan</h4>
                {(selectedAnak.riwayat?.layanan ?? []).map((l: any) => (
                  <div key={l.id} style={{ fontSize: 15.5, fontWeight: 600, color: "var(--warna-teks-lembut)", padding: "8px 0", borderBottom: "1px solid var(--warna-garis)" }}>
                    {fmtTglPosyandu(l.tanggal)} · {l.label}{l.catatan ? ` — ${l.catatan}` : ""}
                  </div>
                ))}
                {(selectedAnak.riwayat?.rujukan ?? []).map((r: any) => (
                  <div key={r.id} style={{ fontSize: 15.5, fontWeight: 600, color: "#8B2020", padding: "8px 0", borderBottom: "1px solid var(--warna-garis)" }}>
                    Rujukan {fmtTglPosyandu(r.tanggal)} ke {r.tujuan}: {r.alasan} ({r.status}){r.tindak_lanjut ? ` — ${r.tindak_lanjut}` : ""}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── INPUT STEP ─── */}
        {step === "input" && selectedAnak && (
          <div style={{ flex: 1, animation: "slide-up 0.4s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <button onClick={() => setStep("select")} style={{ background: "none", border: "none", color: "var(--warna-aksi)", fontSize: 15.5, fontWeight: 800, cursor: "pointer", minHeight: 44, display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={19.5}/> Pilih Anak Lain</button>
              <button onClick={resetAll} style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", color: "var(--warna-utama)", fontSize: 13.5, fontWeight: 800, padding: "0 18px", minHeight: 44, borderRadius: 99, cursor: "pointer" }}>Selesai</button>
            </div>

            <div style={{ background: "var(--warna-permukaan)", borderRadius: 28, padding: "clamp(20px, 4vw, 32px)", boxShadow: "var(--bayangan-kartu)", border: "1px solid var(--warna-permukaan-lembut)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 32 }}>
                <div style={{ width: 52, height: 52, borderRadius: 16, background: selectedAnak.jenis_kelamin === "L" ? "var(--warna-info-latar)" : "var(--warna-permukaan-lembut)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 25.5, color: selectedAnak.jenis_kelamin === "L" ? "var(--warna-info)" : "var(--warna-aksen)" }}>
                  <User size={29.5} />
                </div>
                <div>
                  <div style={{ fontWeight: 900, fontSize: 21.5, color: "var(--warna-teks)" }}>{selectedAnak.nama}</div>
                  <div style={{ fontSize: 13.5, color: "var(--warna-teks-samar)", fontWeight: 700, letterSpacing: "0.05em" }}>Umur {hitungUmurLabel(selectedAnak.umur_bulan)}</div>
                </div>
              </div>

              {formTK.bb_kg && (() => {
                const lahirKira = new Date(Date.now() - (selectedAnak.umur_hari ?? selectedAnak.umur_bulan * 30.4375) * 86400000).toISOString().slice(0, 10);
                const nilai = nilaiGiziWho({ jenisKelamin: selectedAnak.jenis_kelamin, tglLahir: lahirKira, bbKg: Number(formTK.bb_kg), tbCm: formTK.tb_cm ? Number(formTK.tb_cm) : null });
                return (
                  <div style={{ padding: 16, background: "var(--warna-permukaan-lembut)", border: `2px solid ${nilai.warna}`, borderRadius: 20, marginBottom: 24, fontSize: 15.5, color: nilai.warna, fontWeight: 800, textAlign: "center", animation: "pop 0.3s ease" }}>
                    Status Gizi WHO: <b>{nilai.label}</b>
                    <div style={{ fontSize: 13.5, fontWeight: 700, marginTop: 4 }}>{nilai.ringkasan}</div>
                  </div>
                );
              })()}

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 24 }}>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 800, color: "var(--warna-teks-samar)", letterSpacing: ".1em", display: "block", marginBottom: 8 }}>BERAT (KG) *</label>
                  <div style={{position:"relative"}}>
                    <input type="number" value={formTK.bb_kg} onChange={e => setFormTK({ ...formTK, bb_kg: e.target.value })} placeholder="0.0" style={IS} />
                    <Scale size={19.5} style={{position:"absolute", right:16, top:"50%", transform:"translateY(-50%)", color:"var(--warna-teks-samar)"}}/>
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 12.5, fontWeight: 800, color: "var(--warna-teks-samar)", letterSpacing: ".1em", display: "block", marginBottom: 8 }}>TINGGI (CM)</label>
                  <div style={{position:"relative"}}>
                    <input type="number" value={formTK.tb_cm} onChange={e => setFormTK({ ...formTK, tb_cm: e.target.value })} placeholder="0" style={IS} />
                    <LayoutDashboard size={19.5} style={{position:"absolute", right:16, top:"50%", transform:"translateY(-50%)", color:"var(--warna-teks-samar)"}}/>
                  </div>
                </div>
              </div>

              <button onClick={simpanTK} disabled={loading} className="posyandu-btn"
                style={{ width: "100%", background: loading ? "var(--warna-garis)" : "var(--warna-aksi)", color: "white", border: "none", borderRadius: 20, padding: "clamp(16px, 4vw, 20px)", fontSize: 18.5, fontWeight: 900, boxShadow: "var(--bayangan-kartu)", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
                {loading ? "MENYIMPAN..." : <><Save size={21.5} /> Simpan Timbangan</>}
              </button>
            </div>
          </div>
        )}

        {/* ─── SUCCESS STEP ─── */}
        {step === "success" && resultGizi && (
          <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", animation: "pop 0.5s ease" }}>
            <div style={{ marginBottom: 24, animation: "float 2s ease-in-out infinite", color: "var(--warna-aksi)" }}>
              {resultGizi.status === "normal" ? <PartyPopper size={81.5} /> : <Heart size={81.5} />}
            </div>
            <h2 style={{ margin: "0 0 12px", fontSize: 33.5, fontWeight: 900, color: "var(--warna-teks)" }}>Berhasil!</h2>
            <div style={{ fontSize: 21.5, fontWeight: 800, color: resultGizi.status === "normal" ? "var(--warna-sukses)" : resultGizi.status === "buruk" ? "var(--warna-bahaya)" : "var(--warna-peringatan)", marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              <CheckCircle size={25.5} /> {resultGizi.label}
            </div>
            <p style={{ fontSize: 17.5, color: "var(--warna-teks-lembut)", fontWeight: 600, marginBottom: 32 }}>
              Data {selectedAnak?.nama} sudah tercatat.<br/>
              {resultPenilaian && <span style={{ display: "block", fontSize: 14.5, marginBottom: 8 }}>{resultPenilaian.ringkasan}{resultPenilaian.stunting ? " · terdeteksi stunting, kader akan mendampingi." : ""}</span>}
              {resultDuaT?.duaT && <span style={{ display: "block", fontSize: 14.5, color: "#8B2020", marginBottom: 8 }}>Perhatian 2T: {resultDuaT.keterangan}</span>}
              {poinTimbangan?.dipause || poinKunjungan?.dipause
                ? "Laporan hasil timbangan dikirim ke WhatsApp Ibu. Poin Posyandu sedang dipause, saldo poin lama tetap aman."
                : poinTimbangan && poinTimbangan.poin > 0
                  ? `Ibu mendapat +${poinTimbangan.poin} poin Posyandu.`
                  : poinTimbangan?.sudah || poinKunjungan?.sudah
                    ? "Poin Posyandu hari ini sudah diterima sebelumnya, jadi tidak ditambah lagi."
                    : "Poin Posyandu mengikuti catatan kunjungan hari ini."}
            </p>
            <button onClick={resetAll} className="posyandu-btn"
              style={{ background: "var(--warna-aksi)", color: "white", border: "none", borderRadius: 20, padding: "clamp(16px, 4vw, 20px) clamp(30px, 6vw, 60px)", fontSize: 19.5, fontWeight: 900, boxShadow: "var(--bayangan-kartu)", display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              Selesai <CheckCircle size={21.5} />
            </button>
          </div>
        )}

        <SelipanInfo topik="posyandu" judul="Berita terkait" />

        <footer style={{ textAlign: "center", padding: "40px 0", opacity: 0.3 }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: ".2em", color: "var(--warna-teks)" }}>
            KIOSK MANDIRI POSYANDU CIBURIAL
          </div>
        </footer>

      </div>
    </div>
  );
}
