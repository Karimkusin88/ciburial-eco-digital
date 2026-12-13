"use client";
import { useState, useEffect } from "react";
import { 
  Megaphone, HardHat, Trash2, Lock, Users, Lightbulb, 
  FileText, Send, CheckCircle, User, ArrowLeft, History,
  Plus, MessageSquare, Info, Shield, Shovel, Sparkles, Notebook, Inbox
} from "lucide-react";
import { supabase, isSupabaseReady } from "@/lib/supabase";

// Daftar publik TIDAK pernah mengambil nama/nomor pelapor.
interface Pengaduan {
  id: string;
  kategori: string;
  judul: string;
  deskripsi?: string | null;
  status: string;
  tanggapan?: string | null;
  created_at: string;
}

const KATEGORI = ["infrastruktur", "kebersihan", "keamanan", "sosial", "aspirasi", "lainnya"];
const KATEGORI_ICON: Record<string, React.ReactNode> = {
  infrastruktur: <HardHat size={16} />, 
  kebersihan: <Trash2 size={16} />, 
  keamanan: <Shield size={16} />,
  sosial: <Users size={16} />, 
  aspirasi: <Lightbulb size={16} />, 
  lainnya: <Notebook size={16} />,
};
const STATUS_COLOR: Record<string, string> = {
  masuk: "#b8943f", diproses: "#1a3a6b", selesai: "#2d5a40", ditolak: "#8b0000",
};
const STATUS_LABEL: Record<string, string> = {
  masuk: "Baru masuk", diproses: "Sedang diproses", selesai: "Selesai", ditolak: "Ditolak",
};

const emptyForm = { nama_pelapor: "", no_wa_pelapor: "", kategori: "infrastruktur", judul: "", deskripsi: "" };

export default function PengaduanPage() {
  const [form, setForm] = useState(emptyForm);
  const [list, setList] = useState<Pengaduan[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [gagalKirim, setGagalKirim] = useState("");
  const [gagalMuat, setGagalMuat] = useState(false);
  const [activeTab, setActiveTab] = useState<"form" | "list">("form");

  async function fetchList() {
    if (!isSupabaseReady()) { setGagalMuat(true); return; }
    // Kolom tanggapan mungkin belum ada di basis data; bila query pertama
    // gagal, ulangi tanpa kolom itu agar daftar tetap tampil.
    let hasil: any = await supabase
      .from("pengaduan")
      .select("id,kategori,judul,deskripsi,status,tanggapan,created_at")
      .order("created_at", { ascending: false })
      .limit(20);
    if (hasil.error) {
      hasil = await supabase
        .from("pengaduan")
        .select("id,kategori,judul,deskripsi,status,created_at")
        .order("created_at", { ascending: false })
        .limit(20);
    }
    if (hasil.error) {
      hasil = await supabase
        .from("pengaduan")
        .select("id,kategori,judul,status,created_at")
        .order("created_at", { ascending: false })
        .limit(20);
    }
    if (hasil.error) { setGagalMuat(true); return; }
    setGagalMuat(false);
    setList((hasil.data || []) as Pengaduan[]);
  }

  useEffect(() => { fetchList(); }, []);

  async function handleSubmit() {
    if (!form.judul.trim() || !form.deskripsi.trim()) {
      setGagalKirim("Judul dan isi laporan wajib diisi dulu.");
      return;
    }
    if (!isSupabaseReady()) {
      setGagalKirim("Layanan laporan sedang tidak tersedia. Isianmu tidak hilang — coba kirim lagi sebentar lagi.");
      return;
    }
    setLoading(true);
    setGagalKirim("");
    const { error } = await supabase.from("pengaduan").insert({
      ...form,
      judul: form.judul.trim(),
      deskripsi: form.deskripsi.trim(),
      nama_pelapor: form.nama_pelapor.trim() || "Anonim",
      no_wa_pelapor: form.no_wa_pelapor.trim(),
      status: "masuk",
      prioritas: "normal",
    });
    setLoading(false);
    if (error) {
      // Jujur: jangan tampilkan "terkirim". Form dipertahankan untuk coba lagi.
      setGagalKirim("Laporan gagal terkirim. Periksa sambungan internetmu, lalu tekan Kirim Laporan lagi. Isianmu masih tersimpan di formulir ini.");
      return;
    }
    setSubmitted(true);
    fetchList();
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f5f0e8", fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      {/* Header */}
      <header style={{
        background: "#f5f0e8", borderBottom: "1px solid rgba(45,90,64,0.12)",
        padding: "clamp(12px, 3vw, 14px) clamp(16px, 4vw, 20px)", position: "sticky", top: 0, zIndex: 10,
        display: "flex", alignItems: "center", justifyContent: "space-between",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a href="/" style={{ color: "#6b7c6d", textDecoration: "none", fontSize: 13, display: "flex", alignItems: "center", gap: 4, minHeight: 44, paddingRight: 4 }}><ArrowLeft size={14}/> Beranda</a>
          <span style={{ color: "#c8bfaa" }}>|</span>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#1a2e1f", display: "flex", alignItems: "center", gap: 8 }}><Megaphone size={18}/> Pengaduan & Aspirasi</div>
            <div style={{ fontSize: 10, color: "#7a9a7e", textTransform: "uppercase", letterSpacing: "0.08em" }}>Suara Warga Ciburial</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {(["form", "list"] as const).map(t => (
            <button key={t} onClick={() => setActiveTab(t)} style={{
              minHeight: 44, padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600,
              border: "1.5px solid rgba(45,90,64,0.2)", cursor: "pointer",
              background: activeTab === t ? "#2d5a40" : "transparent",
              color: activeTab === t ? "white" : "#6b7c6d",
              display: "flex",
              alignItems: "center",
              gap: 6
            }}>{t === "form" ? <><Plus size={14}/> Buat Laporan</> : <><History size={14}/> Riwayat ({list.length})</>}</button>
          ))}
        </div>
      </header>

      <div style={{ maxWidth: 700, margin: "0 auto", padding: "clamp(16px, 4vw, 24px) clamp(12px, 3vw, 16px)" }}>

        {/* Form Tab */}
        {activeTab === "form" && (
          submitted ? (
            <div style={{
              background: "white", borderRadius: 20, padding: "clamp(24px, 5vw, 40px)",
              textAlign: "center", border: "1px solid rgba(45,90,64,0.12)",
              boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center"
            }}>
              <div style={{ color: "#2d5a40", marginBottom: 16 }}><CheckCircle size={48} /></div>
              <h2 style={{ color: "#1a2e1f", margin: "0 0 8px", fontSize: 20 }}>Laporan Terkirim!</h2>
              <p style={{ color: "#6b7c6d", margin: "0 0 24px" }}>
                Terima kasih! Laporan kamu sudah diterima admin kampung dan akan segera ditindaklanjuti.
              </p>
              <button onClick={() => { setSubmitted(false); setForm(emptyForm); }}
                style={{
                  background: "#2d5a40", color: "white", border: "none",
                  borderRadius: 12, minHeight: 44, padding: "12px 28px", fontSize: 14,
                  fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8
                }}><Plus size={16}/> Buat Laporan Lain</button>
            </div>
          ) : (
            <div style={{
              background: "white", borderRadius: 20, padding: "clamp(16px, 4vw, 24px)",
              border: "1px solid rgba(45,90,64,0.12)",
              boxShadow: "0 2px 12px rgba(0,0,0,0.06)",
            }}>
              <h2 style={{ margin: "0 0 6px", color: "#1a2e1f", fontSize: 18, display: "flex", alignItems: "center", gap: 8 }}><MessageSquare size={20}/> Sampaikan Laporan / Aspirasi</h2>
              <p style={{ margin: "0 0 20px", color: "#7a9a7e", fontSize: 13 }}>
                Nama dan nomor WhatsApp bersifat opsional, hanya dilihat admin kampung, dan tidak ditampilkan publik. Perkembangan laporan bisa dilihat di tab Riwayat.
              </p>

              {/* Kategori pills */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#6b7c6d", letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 8 }}>Kategori</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {KATEGORI.map(k => (
                    <button key={k} onClick={() => setForm({ ...form, kategori: k })}
                      style={{
                        minHeight: 44, padding: "7px 14px", borderRadius: 20, fontSize: 13,
                        border: "1.5px solid rgba(45,90,64,0.2)", cursor: "pointer",
                        background: form.kategori === k ? "#2d5a40" : "transparent",
                        color: form.kategori === k ? "white" : "#2d5a40",
                        fontWeight: 500,
                        display: "flex",
                        alignItems: "center",
                        gap: 6
                      }}>
                      {KATEGORI_ICON[k]} {k.charAt(0).toUpperCase() + k.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fields */}
              {[
                { label: "Judul Laporan *", key: "judul", placeholder: "Contoh: Jalan RT 02 berlubang", type: "input", icon: <FileText size={16}/> },
                { label: "Nama (Opsional)", key: "nama_pelapor", placeholder: "Nama kamu atau kosongkan", type: "input", icon: <User size={16}/> },
                { label: "No. WhatsApp (Opsional)", key: "no_wa_pelapor", placeholder: "Hanya dilihat admin, tidak ditampilkan publik", type: "input", icon: <Megaphone size={16}/> },
              ].map(f => (
                <div key={f.key} style={{ marginBottom: 14 }}>
                  <label style={{ fontSize: 11, fontWeight: 700, color: "#6b7c6d", letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>{f.label}</label>
                  <div style={{position:"relative"}}>
                    <input
                      value={(form as any)[f.key]}
                      onChange={e => setForm({ ...form, [f.key]: e.target.value })}
                      placeholder={f.placeholder}
                      style={{
                        width: "100%", minHeight: 44, padding: "10px 14px 10px 40px", borderRadius: 12,
                        border: "1.5px solid rgba(45,90,64,0.2)", fontSize: 14,
                        background: "#fafaf8", outline: "none", boxSizing: "border-box",
                      }}
                    />
                    <div style={{position:"absolute", left:14, top:"50%", transform:"translateY(-50%)", color:"#7a9a7e"}}>{f.icon}</div>
                  </div>
                </div>
              ))}

              <div style={{ marginBottom: 20 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#6b7c6d", letterSpacing: "0.06em", textTransform: "uppercase", display: "block", marginBottom: 6 }}>Deskripsi *</label>
                <textarea
                  value={form.deskripsi}
                  onChange={e => setForm({ ...form, deskripsi: e.target.value })}
                  placeholder="Ceritakan secara detail masalah atau aspirasi kamu..."
                  rows={4}
                  style={{
                    width: "100%", padding: "10px 14px", borderRadius: 12,
                    border: "1.5px solid rgba(45,90,64,0.2)", fontSize: 14,
                    background: "#fafaf8", outline: "none", resize: "vertical",
                    boxSizing: "border-box", fontFamily: "inherit",
                  }}
                />
              </div>

              {gagalKirim && (
                <div role="alert" style={{ background: "#fdf0f0", border: "1px solid #e5b4b4", color: "#8b2020", borderRadius: 12, padding: "12px 16px", marginBottom: 14, fontSize: 14, lineHeight: 1.55 }}>
                  {gagalKirim}
                </div>
              )}
              <button onClick={handleSubmit} disabled={loading}
                style={{
                  width: "100%", background: "#2d5a40", color: "white",
                  border: "none", borderRadius: 14, padding: "14px",
                  fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
                  boxShadow: "0 2px 10px rgba(45,90,64,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 10
                }}>
                {loading ? "Mengirim…" : gagalKirim ? <><Send size={18}/> Coba Kirim Lagi</> : <><Send size={18}/> Kirim Laporan</>}
              </button>
            </div>
          )
        )}

        {/* List Tab */}
        {activeTab === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {gagalMuat ? (
              <div role="alert" style={{ textAlign: "center", padding: "clamp(24px, 5vw, 40px)", color: "#8b2020" }}>
                <p style={{ margin: "0 0 14px" }}>Daftar laporan gagal dimuat.</p>
                <button onClick={fetchList} style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "none", background: "#2d5a40", color: "white", fontWeight: 700, cursor: "pointer" }}>Coba Muat Lagi</button>
              </div>
            ) : list.length === 0 ? (
              <div style={{ textAlign: "center", padding: "clamp(24px, 5vw, 40px)", color: "#a8b5a9", display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}>
                <Inbox size={40} />
                Belum ada laporan
              </div>
            ) : list.map(p => (
              <div key={p.id} style={{
                background: "white", borderRadius: 16, padding: "clamp(12px, 3vw, 16px) clamp(14px, 4vw, 18px)",
                border: "1px solid rgba(45,90,64,0.1)",
                boxShadow: "0 1px 6px rgba(0,0,0,0.04)",
              }}>
                <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                      <span style={{ color: "#2d5a40" }}>{KATEGORI_ICON[p.kategori] || <Notebook size={16}/>}</span>
                      <span style={{ fontWeight: 700, fontSize: 14, color: "#1a2e1f" }}>{p.judul}</span>
                    </div>
                    {p.deskripsi?.trim() && (
                      <p style={{ margin: "0 0 8px", fontSize: 13, color: "#6b7c6d", lineHeight: 1.5 }}>
                        {p.deskripsi.length > 120 ? p.deskripsi.slice(0, 120) + "…" : p.deskripsi}
                      </p>
                    )}
                    {p.tanggapan?.trim() && (
                      <div style={{ margin: "0 0 8px", background: "rgba(45,90,64,0.06)", border: "1px solid rgba(45,90,64,0.14)", borderRadius: 10, padding: "10px 12px" }}>
                        <div style={{ fontSize: 11, fontWeight: 800, color: "#2d5a40", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 4 }}>Tanggapan admin kampung</div>
                        <p style={{ margin: 0, fontSize: 13, color: "#33503d", lineHeight: 1.55, whiteSpace: "pre-wrap" }}>{p.tanggapan}</p>
                      </div>
                    )}
                    <div style={{ fontSize: 11, color: "#a8b5a9", display: "flex", alignItems: "center", gap: 6 }}>
                      <User size={12}/> {new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}
                    </div>
                  </div>
                  <div style={{
                    background: (STATUS_COLOR[p.status] || "#6b7c6d") + "15",
                    color: STATUS_COLOR[p.status] || "#6b7c6d",
                    border: `1px solid ${(STATUS_COLOR[p.status] || "#6b7c6d")}30`,
                    borderRadius: 20, padding: "4px 10px",
                    fontSize: 11, fontWeight: 600,
                    textTransform: "capitalize", flexShrink: 0,
                    display: "flex",
                    alignItems: "center",
                    gap: 4
                  }}>{p.status === 'selesai' ? <CheckCircle size={10}/> : p.status === 'diproses' ? <Sparkles size={10}/> : <Info size={10}/>} {STATUS_LABEL[p.status] || p.status}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}