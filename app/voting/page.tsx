"use client";
import SelipanInfo from "@/components/SelipanInfo";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { useState, useEffect, useRef } from "react";
import { formatHitungMundur, formatJadwalWib, parseKandidatVoting } from "@/lib/voting-meta";
import { 
  Vote, Lock, CheckCircle, XCircle, Info, Scan, Power, 
  ChevronRight, ArrowLeft, PartyPopper, Users, Landmark, 
  Mail, MapPin, ShieldCheck, AlertCircle, Quote, Megaphone, 
  ClipboardList, Inbox, Scale, User, Image as ImageIcon, Sparkles,
  History, RefreshCw
} from "@/components/ui/IkonTangan";

interface Voting { id: string; judul: string; deskripsi: string; tgl_mulai: string; tgl_selesai: string; status: string; fase?: string; jadwal_mulai?: string | null; jadwal_selesai?: string | null; partisipasi?: { total: number; per_rt: { rt: string; suara: number }[] }; }
interface Pilihan { id: string; voting_id: string; teks: string; nama?: string; foto?: string | null; visi_misi?: string; nomor?: number | null; }
interface Pemilih { nama: string; rt: string; nfc_id: string; }

function parseJudul(str: string) {
  if (str.startsWith("[PEMILU] ")) return { tipe: "PEMILU", text: str.replace("[PEMILU] ", "") };
  if (str.startsWith("[MUSYAWARAH] ")) return { tipe: "MUSYAWARAH", text: str.replace("[MUSYAWARAH] ", "") };
  return { tipe: "STANDAR", text: str };
}
function parseKandidat(str: string) {
  const k = parseKandidatVoting(str);
  return { nama: k.nama, foto: k.foto, visiMisi: k.visiMisi, nomor: k.nomor };
}

const PESAN_MOTIVASI = [
  { foto: "/vm1.png", kutipan: "Satu suara Anda adalah cahaya bagi masa depan kampung. Gunakan hak pilih dengan penuh tanggung jawab.", nama: "Bapak Ketua RW 08" },
  { foto: "/vm2.png", kutipan: "Teknologi digital hadir bukan untuk mempersulit, tapi mempermudah kita berdemokrasi dari rumah sendiri.", nama: "Warga Digital Ciburial" },
  { foto: "/vm3.png", kutipan: "Bersatu kita coblos! Demokrasi yang kuat lahir dari partisipasi aktif seluruh warga, tanpa terkecuali.", nama: "Komunitas RW 08 Ciburial" },
  { foto: "/vm4.png", kutipan: "Tap kartu, berikan suara. Sesederhana itu hak pilih Anda dihitung dan dihormati sistem Eco Digital.", nama: "Tim TI Kampung Ciburial" },
  { foto: "/vm5.png", kutipan: "Suara Anda hari ini adalah warisan terbaik yang bisa kita titipkan kepada generasi penerus kampung kita.", nama: "Pesan KPK Ciburial RW 08" },
];

const C = {
  cream: "#f5f0e8",
  darkGreen: "#1a2e1f",
  green: "#2d5a40",
  lightGreen: "#7a9a7e",
  gold: "#b8943f",
  red: "#B23A2A",
  white: "#ffffff",
};

export default function VotingPage() {
  const [votings, setVotings] = useState<Voting[]>([]);
  const [aktivPilihan, setAktivPilihan] = useState<Pilihan[]>([]);

  const [activeVoting, setActiveVoting] = useState<Voting | null>(null);
  const [scanning, setScanning] = useState(false);
  const [terverifikasi, setTerverifikasi] = useState<Pemilih | null>(null);
  const [konfirmasi, setKonfirmasi] = useState<Pilihan | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [toast, setToast] = useState({ msg: "", type: "info" });
  const [slideIdx, setSlideIdx] = useState(0);
  const [sekarang, setSekarang] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setSekarang(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const nfcRef = useRef<any>(null);

  // Auto-slide motivasi
  useEffect(() => {
    if (activeVoting) return;
    const t = setInterval(() => setSlideIdx(i => (i + 1) % PESAN_MOTIVASI.length), 5000);
    return () => clearInterval(t);
  }, [activeVoting]);

  const showToast = (msg: string, type: "success" | "error" | "info" = "info") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "info" }), 4000);
  };

  // Fetch global list — agenda voting publik; data pemilih TIDAK
  // pernah dimuat ke browser, verifikasi kartu lewat API server.
  useEffect(() => {
    fetch("/api/voting/publik").then(r => r.json()).then(j => {
      if (j?.ok) setVotings((j.votings ?? []).filter((v: Voting) => v.status === "aktif" && v.fase !== "selesai"));
    }).catch(() => {});
  }, []);

  // Fetch pilihan LAZILY ketika user Pilih agenda
  async function bukaBilik(v: Voting) {
    if (v.jadwal_mulai && Date.now() < Date.parse(v.jadwal_mulai)) {
      showToast(`Agenda belum dimulai, dibuka ${formatJadwalWib(v.jadwal_mulai)}.`, "info");
      return;
    }
    setActiveVoting(v);
    setAktivPilihan([]);
    setFetchError(null);
    setTerverifikasi(null);
    setKonfirmasi(null);

    try {
      const res = await fetch("/api/voting/publik");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setFetchError("Gagal memuat pilihan. Coba lagi sebentar.");
        return;
      }
      const data = (json.pilihan?.[v.id] ?? []) as { id: string; voting_id: string; teks: string }[];
      if (!data || data.length === 0) {
        setFetchError("Belum ada pilihan untuk agenda ini. Hubungi panitia pemilihan.");
        return;
      }
      setAktivPilihan(data);
    } catch (e: any) {
      setFetchError(`Koneksi error: ${e?.message ?? e}`);
    }
  }

  // NFC
  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Perangkat tidak mendukung NFC (Chrome Android diperlukan).", "error");
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      showToast("📡 Pemindai Aktif! Tempelkan ID Card ke belakang HP...", "info");
      ndef.addEventListener("reading", async ({ serialNumber }: any) => {
        const nfcId = serialNumber.replace(/:/g, "").toUpperCase();
        stopNFC();
        await verifikasi(nfcId);
      });
    } catch { showToast("Gagal mengakses NFC.", "error"); }
  }

  function stopNFC() { nfcRef.current?.stop?.(); setScanning(false); }

  async function verifikasi(nfcId: string) {
    if (!activeVoting) return;
    setLoading(true);
    try {
      const res = await fetch("/api/voting/verifikasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcId, voting_id: activeVoting.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showToast(`❌ ${data.error || "Kartu ditolak!"}`, "error");
      } else if (data.sudah_memilih) {
        showToast(`Akses Ditolak: Hak suara ${data.nama} sudah digunakan!`, "error");
        setActiveVoting(null);
      } else {
        setTerverifikasi({ nama: data.nama, rt: data.rt ?? "", nfc_id: nfcId });
        showToast(`✅ Terverifikasi: ${data.nama}`, "success");
      }
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", "error"); }
    setLoading(false);
  }

  async function kirimSuara() {
    if (!activeVoting || !terverifikasi || !konfirmasi) return;
    setLoading(true);
    try {
      const res = await fetch("/api/voting/suara", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: terverifikasi.nfc_id, voting_id: activeVoting.id, pilihan_id: konfirmasi.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || "Gagal menyimpan suara.");
      showToast("🎉 Suara berhasil tercatat. Terima kasih sudah memilih!", "success");
      setKonfirmasi(null);
      setActiveVoting(null);
      setTerverifikasi(null);
    } catch (e: any) { showToast(e?.message || "Gagal menyimpan suara. Coba lagi.", "error"); }
    setLoading(false);
  }

  const tipeAktif = activeVoting ? parseJudul(activeVoting.judul) : null;
  const slide = PESAN_MOTIVASI[slideIdx];

  return (
    <div style={{ minHeight: "100vh", background: C.cream, fontFamily: "'Inter','DM Sans',system-ui,sans-serif", color: C.darkGreen }}>
      {/* Toast */}
      {toast.msg && (
        <div style={{ position: "fixed", top: 24, left: "50%", transform: "translateX(-50%)", zIndex: 9999, padding: "14px 28px", borderRadius: 12, background: toast.type === "success" ? C.green : toast.type === "error" ? C.red : C.darkGreen, color: "white", fontWeight: 800, fontSize: 14, boxShadow: "0 15px 35px rgba(0,0,0,0.25)", animation: "slideDown .4s ease" }}>
          {toast.msg}
        </div>
      )}

      {/* Konfirmasi Modal */}
      {konfirmasi && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(26,46,31,.95)", zIndex: 999, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ background: C.white, borderRadius: 28, padding: "clamp(24px, 5vw, 40px)", maxWidth: 480, width: "100%", textAlign: "center", animation: "zoomIn .3s ease" }}>
            <div style={{ color: C.green, marginBottom: 12, display: "flex", justifyContent: "center" }}><Lock size={44} /></div>
            <h2 style={{ margin: "0 0 8px", fontSize: 22, color: C.darkGreen, fontWeight: 900 }}>Kunci Pilihan Anda?</h2>
            <p style={{ color: C.lightGreen, fontSize: 14, margin: "0 0 24px", lineHeight: 1.7 }}>Pilihan yang disahkan tidak bisa diubah atau dibatalkan oleh siapapun. Pastikan ini adalah keputusan terbaik Anda.</p>
            <div style={{ background: C.cream, borderRadius: 16, padding: 20, marginBottom: 28 }}>
              <div style={{ fontSize: 12, color: C.lightGreen, fontWeight: 800, letterSpacing: "0.08em", marginBottom: 8, display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}><Vote size={14}/> PILIHAN ANDA:</div>
              <div style={{ fontSize: 20, fontWeight: 900, color: C.green }}>{parseKandidat(konfirmasi.teks).nomor ? `Nomor ${parseKandidat(konfirmasi.teks).nomor} · ` : ""}{parseKandidat(konfirmasi.teks).nama}</div>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <button onClick={() => setKonfirmasi(null)} style={{ flex: 1, padding: 16, borderRadius: 12, background: "transparent", border: `2px solid ${C.lightGreen}`, color: C.lightGreen, fontWeight: 800, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}><ArrowLeft size={16}/> Koreksi</button>
              <button onClick={kirimSuara} disabled={loading} style={{ flex: 2, padding: 16, borderRadius: 12, background: C.green, color: "white", border: "none", fontWeight: 900, fontSize: 15, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                {loading ? "Menyimpan..." : <><Lock size={18} /> SAH! Masukkan Suara</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header style={{ background: C.white, borderBottom: "1px solid rgba(45,90,64,.12)", padding: "20px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 50, boxShadow: "0 4px 20px rgba(0,0,0,.05)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ width: 52, height: 52, background: C.green, borderRadius: 14, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, color: "white" }}><Vote size={28} /></div>
          <div>
            <h1 style={{ margin: 0, fontSize: 20, fontWeight: 900, color: C.darkGreen }}>E-Voting</h1>
          </div>
        </div>
        {terverifikasi ? (
          <div style={{ background: "rgba(45,90,64,.08)", border: `1px solid rgba(45,90,64,.25)`, borderRadius: 99, padding: "10px 20px", display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 8, height: 8, background: C.green, borderRadius: "50%", animation: "pulse 1.5s infinite" }} />
            <div>
              <div style={{ fontSize: 10, color: C.lightGreen, fontWeight: 800, textTransform: "uppercase" }}>DPT Terverifikasi</div>
              <div style={{ fontSize: 14, fontWeight: 900, color: C.green }}>{terverifikasi.nama}</div>
            </div>
          </div>
        ) : (
          <a href="/" style={{ color: C.lightGreen, fontSize: 13, fontWeight: 700, textDecoration: "none", display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={16}/> Kembali</a>
        )}
      </header>

      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "clamp(24px, 5vw, 36px) clamp(16px, 4vw, 20px)" }}>

        {/* ===== LOBBY: Pilih Agenda ===== */}
        {!activeVoting && (
          <>
            {/* Motivasi Slide */}
            <div style={{ borderRadius: 24, overflow: "hidden", marginBottom: 32, position: "relative", height: 280, background: C.darkGreen, boxShadow: "0 15px 40px rgba(0,0,0,.15)" }}>
              <img src={slide.foto} alt="motivasi" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", opacity: 0.45, transition: "opacity .5s" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, rgba(26,46,31,.95) 0%, rgba(26,46,31,.2) 100%)" }} />
              <div style={{ position: "relative", zIndex: 2, padding: "clamp(24px, 5vw, 36px) clamp(20px, 4vw, 40px)", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                <div style={{ fontSize: 11, color: C.gold, fontWeight: 900, letterSpacing: "0.2em", marginBottom: 12, textTransform: "uppercase", display: "flex", alignItems: "center", gap: 8 }}><Quote size={14}/> Pesan Motivasi Pemilihan</div>
                <blockquote style={{ margin: 0, fontSize: 22, fontWeight: 800, color: "white", lineHeight: 1.5, maxWidth: 600, fontStyle: "italic" }}>"{slide.kutipan}"</blockquote>
                <div style={{ marginTop: 16, fontSize: 13, color: C.gold, fontWeight: 700 }}>— {slide.nama}</div>
              </div>
              {/* Dots indicator */}
              <div style={{ position: "absolute", bottom: 16, right: 20, display: "flex", gap: 6 }}>
                {PESAN_MOTIVASI.map((_, i) => (
                  <div key={i} onClick={() => setSlideIdx(i)} style={{ width: i === slideIdx ? 20 : 8, height: 8, borderRadius: 99, background: i === slideIdx ? C.gold : "rgba(255,255,255,.4)", cursor: "pointer", transition: "all .3s" }} />
                ))}
              </div>
            </div>

            {/* Himbauan KPU */}
            <div style={{ background: C.green, borderRadius: 20, padding: "20px 28px", marginBottom: 32, display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ color: "white", flexShrink: 0 }}><Megaphone size={32} /></div>
              <div>
                <div style={{ fontWeight: 900, fontSize: 16, color: "white", marginBottom: 4 }}>Himbauan Komisi Pemilihan Kampung (KPK)</div>
                <div style={{ fontSize: 14, color: "rgba(255,255,255,.8)", lineHeight: 1.6 }}>Gunakan hak pilih Anda sesuai <b>hati nurani</b> — bukan tekanan pihak manapun. Kartu dipakai untuk memeriksa hak pilih; pilihan yang Anda coblos dicatat sebagai hitungan tanpa nama pemilih.</div>
              </div>
            </div>

            <h2 style={{ fontSize: 24, fontWeight: 900, color: C.darkGreen, marginBottom: 20, display: "flex", alignItems: "center", gap: 10 }}>Agenda Pemilihan Terbuka <ClipboardList size={24} /></h2>

            {votings.length === 0 ? (
              <div style={{ textAlign: "center", padding: "clamp(30px, 6vw, 60px) clamp(16px, 4vw, 20px)", background: C.white, borderRadius: 20, border: `1px dashed ${C.lightGreen}`, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Inbox size={40} color={C.lightGreen} />
                <div style={{ color: C.lightGreen, fontWeight: 700, fontSize: 15 }}>Tidak ada agenda pemilihan yang aktif saat ini.</div>
              </div>
            ) : votings.map(v => {
              const { tipe, text } = parseJudul(v.judul);
              return (
                <div key={v.id} onClick={() => bukaBilik(v)} style={{ background: C.white, borderRadius: 20, padding: "clamp(20px, 4vw, 28px) clamp(16px, 4vw, 32px)", marginBottom: 16, display: "flex", alignItems: "center", justifyContent: "space-between", border: `1px solid rgba(45,90,64,.12)`, boxShadow: "0 8px 20px rgba(0,0,0,.04)", cursor: "pointer", transition: "all .2s" }}>
                  <div>
                    <span style={{ background: tipe === "PEMILU" ? "rgba(45,90,64,.1)" : "rgba(184,148,63,.1)", color: tipe === "PEMILU" ? C.green : C.gold, padding: "5px 12px", borderRadius: 8, fontSize: 11, fontWeight: 900, letterSpacing: ".05em", display: "inline-flex", alignItems: "center", gap: 6 }}>
                      {tipe === "PEMILU" ? <><Vote size={12}/> KOTAK PEMILU</> : <><Scale size={12}/> MUSYAWARAH</>}
                    </span>
                    <h3 style={{ margin: "12px 0 6px", fontSize: 20, fontWeight: 900, color: C.darkGreen }}>{text}</h3>
                    <div style={{ fontSize: 14, color: C.lightGreen, fontWeight: 600 }}>{v.deskripsi || "Silakan masuk dan berikan suara Anda."}</div>
                    {v.jadwal_mulai && v.jadwal_selesai && (
                      <div style={{ fontSize: 13, color: C.green, fontWeight: 700, marginTop: 8 }}>
                        {formatJadwalWib(v.jadwal_mulai)} — {formatJadwalWib(v.jadwal_selesai)}
                        {" · "}
                        {sekarang < Date.parse(v.jadwal_mulai)
                          ? `Dibuka dalam ${formatHitungMundur(Date.parse(v.jadwal_mulai) - sekarang)}`
                          : `Tutup dalam ${formatHitungMundur(Date.parse(v.jadwal_selesai) - sekarang)}`}
                      </div>
                    )}
                    {typeof v.partisipasi?.total === "number" && (
                      <div style={{ fontSize: 13, color: C.lightGreen, fontWeight: 600, marginTop: 4 }}>
                        Partisipasi {v.partisipasi.total.toLocaleString("id-ID")} pemilih
                      </div>
                    )}
                  </div>
                  <div style={{ width: 44, height: 44, background: C.cream, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", color: C.green, fontWeight: 900, fontSize: 18, flexShrink: 0, marginLeft: 20 }}><ChevronRight size={20} /></div>
                </div>
              );
            })}

            {/* ===== LIVE RESULTS BUTTON ===== */}
            <div style={{ background: C.darkGreen, borderRadius: 20, padding: "24px 28px", marginTop: 28, display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
              <div>
                <div style={{ fontSize: 13, fontWeight: 900, color: C.gold, letterSpacing: "0.1em", marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}><Sparkles size={14}/> PAPAN PUBLIK</div>
                <div style={{ fontSize: 15, fontWeight: 700, color: "white" }}>Lihat Hasil Voting</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.6)", marginTop: 4 }}>Partisipasi tampil saat agenda berjalan; hasil per kandidat dibuka setelah agenda ditutup</div>
              </div>
              <a href="/voting/live" target="_blank" style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "14px 24px", background: C.gold, color: "#1a2e1f", borderRadius: 14, fontWeight: 900, fontSize: 14, textDecoration: "none", flexShrink: 0, boxShadow: "0 6px 20px rgba(184,148,63,0.4)", transition: "all 0.2s" }}>
                <div style={{width:8, height:8, background:C.red, borderRadius:"50%", animation:"pulse 1s infinite"}} /> Buka Live Results <ChevronRight size={16} />
              </a>
            </div>

            {/* ===== INFO SECTION ===== */}
            <div style={{ marginTop: 40, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18 }}>

              {/* Cara voting */}
              <div style={{ background: C.white, borderRadius: 20, padding: "24px 28px", border: `1px solid rgba(45,90,64,.1)` }}>
                <div style={{ color: C.green, marginBottom: 12 }}><ClipboardList size={28} /></div>
                <div style={{ fontSize: 14, fontWeight: 900, color: C.darkGreen, marginBottom: 12 }}>Cara Menggunakan Bilik Suara Digital</div>
                {[
                  "Pilih agenda pemilihan yang aktif",
                  "Tempelkan e-KTP NFC ke HP petugas",
                  "Sistem verifikasi identitas & umur (18+)",
                  "Pilih kandidat/opsi yang Anda yakini",
                  "Konfirmasi pilihan pada layar berikutnya — FINAL!",
                ].map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, marginBottom: 8, alignItems: "flex-start" }}>
                    <div style={{ width: 22, height: 22, background: C.green, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, color: "white", fontWeight: 900, flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                    <span style={{ fontSize: 13, color: "#5a4a40", lineHeight: 1.5 }}>{s}</span>
                  </div>
                ))}
              </div>

              {/* Cara dapat kartu */}
              <div style={{ background: C.white, borderRadius: 20, padding: "24px 28px", border: `1px solid rgba(45,90,64,.1)` }}>
                <div style={{ color: C.green, marginBottom: 12 }}><Users size={28} /></div>
                <div style={{ fontSize: 14, fontWeight: 900, color: C.darkGreen, marginBottom: 12 }}>Belum Punya Kartu Warga Digital?</div>
                <div style={{ fontSize: 13, color: "#5a4a40", lineHeight: 1.7, marginBottom: 12 }}>
                  Kartu Warga NFC Ciburial diterbitkan untuk seluruh warga RW 08 yang terdaftar. Ambil di:
                </div>
                {[
                  { icon: <Landmark size={14}/>, text: "Ketua RT masing-masing (RT 01, 02, 03)" },
                  { icon: <MapPin size={14}/>, text: "Pos Digital Warga RW 08" },
                  { icon: <Mail size={14}/>, text: "Daftar via Email: ciburial.smarthub@gmail.com" },
                ].map((x, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 8, padding: "8px 12px", background: "rgba(45,90,64,0.05)", borderRadius: 10 }}>
                    <span style={{ color: C.green }}>{x.icon}</span>
                    <span style={{ fontSize: 12, color: C.darkGreen, fontWeight: 600 }}>{x.text}</span>
                  </div>
                ))}
              </div>

              {/* Jaminan keamanan */}
              <div style={{ background: C.darkGreen, borderRadius: 20, padding: "24px 28px" }}>
                <div style={{ color: C.gold, marginBottom: 12 }}><ShieldCheck size={28} /></div>
                <div style={{ fontSize: 14, fontWeight: 900, color: C.gold, marginBottom: 12 }}>Bagaimana Suara Dicatat</div>
                {[
                  "Satu orang hanya bisa memilih satu kali per agenda",
                  "Penanda sudah-memilih dan hitungan pilihan disimpan terpisah",
                  "Hitungan per pilihan tidak menyimpan nama pemilihnya",
                  "Partisipasi tampil saat berjalan; hasil per kandidat dibuka sesudah agenda tutup",
                  "Panitia mengelola agenda lewat panel admin kampung",
                ].map((s, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, marginBottom: 8, alignItems: "flex-start" }}>
                    <div style={{ color: C.gold, marginTop: 1 }}><CheckCircle size={14} /></div>
                    <span style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", lineHeight: 1.5 }}>{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ===== BILIK: Verifikasi NFC ===== */}
        {activeVoting && !terverifikasi && (
          <div style={{ maxWidth: 560, margin: "0 auto", background: C.white, borderRadius: 28, padding: "clamp(24px, 5vw, 48px)", boxShadow: "0 20px 50px rgba(0,0,0,.08)", textAlign: "center", animation: "zoomIn .3s ease" }}>
            <div style={{ color: C.green, marginBottom: 16, display: "flex", justifyContent: "center" }}><Landmark size={52} /></div>
            <h2 style={{ margin: "0 0 8px", fontSize: 24, fontWeight: 900, color: C.darkGreen }}>{parseJudul(activeVoting.judul).text}</h2>
            {activeVoting.jadwal_selesai && (
              <div style={{ fontSize: 13, fontWeight: 800, color: C.green, marginBottom: 12 }}>
                Tutup {formatJadwalWib(activeVoting.jadwal_selesai)} · sisa {formatHitungMundur(Date.parse(activeVoting.jadwal_selesai) - sekarang)}
              </div>
            )}
            <p style={{ color: C.lightGreen, fontSize: 14, lineHeight: 1.7, margin: "0 0 36px" }}>
              Anda memasuki Bilik Suara Resmi. Untuk menjaga keadilan pemilihan, <b>hanya warga terdaftar (DPT) berusia 18+ tahun</b> yang dapat memberikan suara menggunakan <b>e-KTP</b>.
            </p>

            <AnimasiTempelKartu scanning={scanning} berhasil={!!terverifikasi} label="E-Voting" />
            <div style={{ fontSize: 13, fontWeight: 600, color: scanning ? C.green : C.lightGreen, marginBottom: 20, transition: "color 0.4s", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
              {scanning ? <><Info size={18}/> Tempelkan e-KTP ke belakang HP...</> : <><Power size={18}/> NFC Scanner Belum Aktif</>}
            </div>
            <button onClick={scanning ? stopNFC : startNFC}
              style={{
                padding: "14px 32px", borderRadius: 12, border: scanning ? `1px solid ${C.red}40` : "none",
                background: scanning ? "rgba(192,57,43,0.06)" : `linear-gradient(135deg, ${C.darkGreen}, ${C.green})`,
                color: scanning ? C.red : "white", fontSize: 13, fontWeight: 800,
                cursor: "pointer", fontFamily: "inherit",
                boxShadow: scanning ? "none" : "0 10px 28px rgba(45,90,64,0.3)",
                letterSpacing: ".06em", marginBottom: 12,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 10,
                margin: "0 auto 12px"
              }}>
              {scanning ? <><XCircle size={18} /> Stop Scanning</> : <><Scan size={18} /> Aktifkan NFC e-KTP</>}
            </button>
            <div style={{ marginBottom: 12 }}>
              <button onClick={() => setActiveVoting(null)} style={{ color: C.lightGreen, background: "transparent", border: "none", fontWeight: 700, fontSize: 13, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, margin: "0 auto" }}><ArrowLeft size={14}/> Kembali ke Daftar Agenda</button>
            </div>
            {!scanning && <div style={{ fontSize: 10, color: C.lightGreen, opacity: 0.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}><Info size={10}/> Chrome Android · NFC harus aktif</div>}
            <style>{`
              @keyframes pulse-ring-v {
                0%  { transform: scale(0.85); opacity: 0.75; }
                100% { transform: scale(2.2); opacity: 0; }
              }
            `}</style>

            <div style={{ marginTop: 24, fontSize: 12, color: C.lightGreen, background: C.cream, borderRadius: 12, padding: "12px 16px", fontWeight: 600, lineHeight: 1.6 }}>
              Identitas Anda digunakan untuk pengecekan hak pilih (anti coblos ganda). Pilihan dicatat sebagai hitungan terpisah dari penanda sudah-memilih.
            </div>
          </div>
        )}

        {/* ===== BILIK: Layar Pencoblosan ===== */}
        {activeVoting && terverifikasi && (
          <div style={{ animation: "slideUp .4s ease" }}>
            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <h2 style={{ margin: "0 0 12px", fontSize: 34, fontWeight: 900, color: C.darkGreen }}>{parseJudul(activeVoting.judul).text}</h2>
              <p style={{ color: C.lightGreen, fontSize: 16, maxWidth: 650, margin: "0 auto" }}>{activeVoting.deskripsi}</p>
              <div style={{ display: "inline-block", marginTop: 16, background: "rgba(45,90,64,.1)", color: C.green, border: `1px solid rgba(45,90,64,.25)`, borderRadius: 99, padding: "8px 20px", fontSize: 12, fontWeight: 900, letterSpacing: ".08em" }}>
                {tipeAktif?.tipe === "PEMILU" ? "🧑‍💼 SURAT SUARA PEMILU BERGAMBAR" : "⚖️ SURAT MUSYAWARAH RW — PILIH SATU OPSI"}
              </div>
            </div>

            {/* Instruksi Singkat */}
            <div style={{ background: "rgba(184,148,63,.08)", border: `1px solid rgba(184,148,63,.3)`, borderRadius: 14, padding: "16px 22px", marginBottom: 28, color: C.darkGreen }}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>📌 Petunjuk: </span>
              <span style={{ fontSize: 14, lineHeight: 1.6 }}>Perhatikan setiap pilihan/kandidat. Tekan tombol <b>COBLOS</b> lalu konfirmasi pada tahap terakhir. Pilihan Anda bersifat <b>final & tidak dapat diubah</b>.</span>
            </div>

            {aktivPilihan.length === 0 ? (
              <div style={{ textAlign: "center", padding: "32px", background: C.white, borderRadius: 20, border: `2px solid ${fetchError ? C.red : "#e0dccc"}` }}>
                {fetchError ? (
                  <>
                    <div style={{ color: C.red, marginBottom: 12, display: "flex", justifyContent: "center" }}><AlertCircle size={40} /></div>
                    <div style={{ fontWeight: 900, fontSize: 16, color: C.red, marginBottom: 12 }}>Gagal Memuat Data Pilihan!</div>
                    <div style={{ fontSize: 13, color: "#666", marginBottom: 20, padding: "12px", background: "#fff0f0", borderRadius: 10, fontFamily: "monospace", wordBreak: "break-word" }}>{fetchError}</div>
                    <button onClick={() => bukaBilik(activeVoting!)} style={{ marginTop: 16, padding: "12px 24px", background: C.green, color: "white", border: "none", borderRadius: 12, fontWeight: 800, fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8, margin: "16px auto 0" }}><History size={16}/> Coba Muat Ulang</button>
                  </>
                ) : (
                  <div style={{ color: C.lightGreen, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}><Info size={18}/> Memuat daftar pilihan...</div>
                )}
              </div>
            ) : tipeAktif?.tipe === "PEMILU" ? (
              /* LAYOUT PEMILU - Kartu Grid Foto */
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 }}>
                {[...aktivPilihan].sort((a, b) => (parseKandidat(a.teks).nomor ?? 99) - (parseKandidat(b.teks).nomor ?? 99)).map(p => {
                  const { nama, foto, visiMisi, nomor } = parseKandidat(p.teks);
                  const isSpecial = nama.toLowerCase().includes("golput") || nama.toLowerCase().includes("kosong") || nama.toLowerCase().includes("netral") || nama.toLowerCase().includes("abstain");
                  return (
                    <div key={p.id} style={{ background: C.white, borderRadius: 24, overflow: "hidden", boxShadow: "0 12px 30px rgba(0,0,0,.08)", border: `2px solid ${isSpecial ? "#e0dccc" : C.green}` }}>
                      <div style={{ height: 260, background: C.cream, display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                        {foto ? (
                          <img src={foto} alt={nama} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                          <div style={{ color: C.lightGreen, opacity: 0.25 }}>
                            {isSpecial ? <Inbox size={100} /> : <User size={100} />}
                          </div>
                        )}
                        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(255,255,255,.95) 0%, transparent 60%)" }} />
                      </div>
                      <div style={{ padding: "16px 28px 24px", textAlign: "center", marginTop: -30, position: "relative" }}>
                        {nomor && <div style={{ fontSize: 12, fontWeight: 900, color: C.gold, letterSpacing: "0.08em", marginBottom: 6 }}>NOMOR {nomor}</div>}
                        <div style={{ fontSize: 20, fontWeight: 900, color: C.darkGreen, marginBottom: 8 }}>{nama}</div>
                        {visiMisi && <div style={{ fontSize: 13, color: "#5a4a40", lineHeight: 1.6, marginBottom: 14 }}>{visiMisi}</div>}
                        <button onClick={() => setKonfirmasi(p)} style={{ width: "100%", padding: "14px", background: isSpecial ? C.cream : C.green, color: isSpecial ? C.lightGreen : "white", border: isSpecial ? `2px dashed ${C.lightGreen}` : "none", borderRadius: 14, fontSize: 15, fontWeight: 900, cursor: "pointer", boxShadow: isSpecial ? "none" : "0 6px 16px rgba(45,90,64,.25)", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                          {isSpecial ? "Pilih Opsi Ini" : <><CheckCircle size={18}/> COBLOS KANDIDAT</>}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* LAYOUT MUSYAWARAH - Kartu Horizontal */
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {aktivPilihan.map(p => {
                  const { nama } = parseKandidat(p.teks);
                  const isSetuju = nama.toLowerCase().includes("setuju") && !nama.toLowerCase().includes("tidak");
                  const isTolak = nama.toLowerCase().includes("tidak") || nama.toLowerCase().includes("tolak");
                  const isNetral = nama.toLowerCase().includes("netral") || nama.toLowerCase().includes("abstain");
                  const isGolput = nama.toLowerCase().includes("golput") || nama.toLowerCase().includes("kosong");
                  const icon = isSetuju ? <CheckCircle size={24}/> : isTolak ? <XCircle size={24}/> : isNetral ? <Scale size={24}/> : isGolput ? <Inbox size={24}/> : <MapPin size={24}/>;
                  return (
                    <div key={p.id} onClick={() => setKonfirmasi(p)} style={{ background: C.white, borderRadius: 20, padding: "28px 36px", display: "flex", alignItems: "center", justifyContent: "space-between", border: `2px solid ${isSetuju ? C.green : isTolak ? C.red : "#e0dccc"}`, boxShadow: "0 8px 20px rgba(0,0,0,.05)", cursor: "pointer", transition: "all .2s" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                        <div style={{ width: 56, height: 56, borderRadius: "50%", background: C.cream, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, color: isSetuju ? C.green : isTolak ? C.red : C.lightGreen }}>{icon}</div>
                        <div style={{ fontSize: 22, fontWeight: 900, color: C.darkGreen }}>{nama}</div>
                      </div>
                      <button style={{ padding: "14px 28px", background: isSetuju ? C.green : isTolak ? C.red : C.darkGreen, color: "white", border: "none", borderRadius: 14, fontSize: 15, fontWeight: 900, cursor: "pointer", boxShadow: "0 6px 16px rgba(0,0,0,.15)", display: "flex", alignItems: "center", gap: 8 }}>
                        <Sparkles size={18}/> Dukung Opsi Ini
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
        <SelipanInfo topik="voting" judul="Info Demokrasi & Musyawarah" />
      </main>

      <style>{`
        @keyframes pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.5;transform:scale(1.12)} }
        @keyframes zoomIn { from{opacity:0;transform:scale(.9)} to{opacity:1;transform:scale(1)} }
        @keyframes slideDown { from{opacity:0;transform:translate(-50%,-20px)} to{opacity:1;transform:translate(-50%,0)} }
        @keyframes slideUp { from{opacity:0;transform:translateY(30px)} to{opacity:1;transform:translateY(0)} }
      `}</style>
    </div>
  );
}