"use client";
import { useState, useEffect } from "react";
import { 
  Smartphone, Book, Laptop, PlaySquare, FileText, Bot, 
  Image as ImageIcon, Search, Bookmark, CheckCircle, 
  LogOut, ArrowLeft, Inbox, Monitor, ChevronRight, 
  Sparkles, Leaf, Globe, Info
} from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/supabase";
import { AKTIVITAS_LEARNING, PLAFON_POIN_LEARNING_HARIAN, POIN_LEARNING_PER_SESI, type AktivitasLearning } from "@/lib/ecoReward";

interface User { id: string; nama: string; kk_id: string; saldo_poin: number; nfc_id?: string; tipe: "warga" | "external" }

// Warna ikon: token DESAIN-CIBURIAL.md saja, bukan hex liar per menu.
const FEATURES = [
  { key: "ebook", icon: <Smartphone size={24} />, title: "Buku Digital", desc: "Baca dan unduh buku digital", color: "var(--warna-info)" },
  { key: "perpus", icon: <Book size={24} />, title: "Perpustakaan Desa", desc: "Katalog buku cetak di balai warga", color: "var(--warna-tanah)" },
  { key: "lab", icon: <Laptop size={24} />, title: "Lab Komputer", desc: "Cek ketersediaan komputer di Balai Warga", color: "var(--warna-utama-lembut)" },
  { key: "video", icon: <PlaySquare size={24} />, title: "Video Pembelajaran", desc: "Panduan UMKM, komputer dasar, dan pertanian", color: "var(--warna-utama-sedang)" },
  { key: "dokumen", icon: <FileText size={24} />, title: "Dokumen & PDF", desc: "Panduan teknis, aturan, dan proposal desa", color: "var(--warna-bahaya)" },
  { key: "ai", icon: <Bot size={24} />, title: "Asisten Ciburial", desc: "Tanya apa pun soal administrasi desa", color: "var(--warna-aksi)" },
  { key: "galeri", icon: <ImageIcon size={24} />, title: "Galeri Kegiatan", desc: "Foto pelatihan dan kegiatan Ruang Belajar", color: "var(--warna-aksen)" },
];

const ILMIYYAH_EBOOKS = [
  { id: "ilm-1", judul: "Ta’dzhimul ‘Ilm (Mengagungkan Ilmu)", penulis: "Syaikh Shalih Al-Ushaimi", kategori: "Kitab Dasar", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/11115", foto_sampul: null },
  { id: "ilm-2", judul: "Al-Ushul Ats-Tsalatsah (Tiga Landasan Utama)", penulis: "Syaikh Muhammad bin Abdul Wahhab", kategori: "Kitab Dasar", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10372", foto_sampul: null },
  { id: "ilm-3", judul: "Sifat Sholat Nabi ﷺ", penulis: "Syaikh Al-Albani", kategori: "Fiqih", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10311", foto_sampul: null },
  { id: "ilm-4", judul: "Al-Arbain An-Nawawiyyah", penulis: "Imam An-Nawawi", kategori: "Kitab Dasar", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/12199", foto_sampul: null },
  { id: "ilm-5", judul: "Kumpulan Fatwa Ulama Dalam Masalah Aqidah", penulis: "Ulama Ahlussunnah", kategori: "Aqidah", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10095", foto_sampul: null },
  { id: "ilm-6", judul: "Kewajiban Menuntut Ilmu Agama", penulis: "Tim Ilmiyyah", kategori: "Aqidah", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10198", foto_sampul: null },
  { id: "ilm-7", judul: "Bahasa Arab Mudah Metode Balik-Tangan", penulis: "Abu Ubaidah Yusuf", kategori: "Bahasa Arab", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10081", foto_sampul: null },
  { id: "ilm-8", judul: "Ilmu Nahwu Untuk Pemula", penulis: "Tim Ilmiyyah", kategori: "Bahasa Arab", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10194", foto_sampul: null },
  { id: "ilm-9", judul: "Kunci-Kunci Sukses Rumah Tangga Bahagia", penulis: "Abu Ubaidah Yusuf", kategori: "Keluarga", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/3801", foto_sampul: null },
  { id: "ilm-10", judul: "5 Masalah Penting Seputar Shalat", penulis: "Abu Ubaidah Yusuf", kategori: "Fiqih", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/3771", foto_sampul: null },
  { id: "ilm-11", judul: "Buku Pintar Ramadhan", penulis: "Tim Ilmiyyah", kategori: "Fiqih", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10190", foto_sampul: null },
  { id: "ilm-12", judul: "Panduan Zakat Minimal 2,5%", penulis: "Muhammad Abduh Tuasikal", kategori: "Fiqih", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/5427", foto_sampul: null },
  { id: "ilm-13", judul: "Dzikir Pagi & Petang", penulis: "Tim Ilmiyyah", kategori: "Doa & Dzikir", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/3784", foto_sampul: null },
  { id: "ilm-14", judul: "Misteri Kedahsyatan Dzikir dan Doa", penulis: "Tim Ilmiyyah", kategori: "Doa & Dzikir", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10212", foto_sampul: null },
  { id: "ilm-15", judul: "Aneh dan Lucu - 100 Kisah Menarik", penulis: "Abu Ubaidah Yusuf", kategori: "Sirah & Kisah", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/3776", foto_sampul: null },
  { id: "ilm-16", judul: "Rindu Tanah Suci Makkah dan Madinah", penulis: "Tim Ilmiyyah", kategori: "Sirah & Kisah", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/6599", foto_sampul: null },
  { id: "ilm-17", judul: "Sehat Dan Mabrur Saat Haji Dan Umrah", penulis: "Tim Kesehatan Muslim", kategori: "Kesehatan", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10224", foto_sampul: null },
  { id: "ilm-18", judul: "Ensiklopedi Khitan", penulis: "Tim Kesehatan Muslim", kategori: "Kesehatan", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10192", foto_sampul: null },
  { id: "ilm-19", judul: "Tuntunan Ibadah Ramadhan di Tengah Wabah", penulis: "Tim Ilmiyyah", kategori: "Fiqih", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/10229", foto_sampul: null },
  { id: "ilm-20", judul: "54 Soal Jawab Aqidah", penulis: "Syaikh Muhammad bin Jamil Zainu", kategori: "Aqidah", jenis_buku: "ebook", file_url: "https://ilmiyyah.com/archives/6665", foto_sampul: null }
];

export function Dashboard({ user, onLogout, showToast }: { user: User; onLogout: () => void; showToast: (m: string, ok?: boolean) => void }) {
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [galeri, setGaleri] = useState<any[]>([]);
  const [labPCs, setLabPCs] = useState<any[]>([]);
  const [poinUser, setPoinUser] = useState(user.saldo_poin || 0);
  const [searchQuery, setSearchQuery] = useState("");
  // Aktivitas yang sesinya sudah diselesaikan pada kunjungan ini
  // (server tetap penentu akhir: sekali per aktivitas per hari WIB).
  const [sesiSelesai, setSesiSelesai] = useState<Set<string>>(new Set());
  const [sesiMengirim, setSesiMengirim] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseReady()) {
      setBooks(ILMIYYAH_EBOOKS);
      return;
    }
    (async () => {
      const [b, v, d, g, l] = await Promise.all([
        supabase.from("buku_perpustakaan").select("*").order("judul"),
        supabase.from("video_pembelajaran").select("*").order("created_at", { ascending: false }),
        supabase.from("dokumen_hub").select("*").order("created_at", { ascending: false }),
        supabase.from("galeri_hub").select("*").order("created_at", { ascending: false }),
        supabase.from("lab_komputer").select("*").order("nomor_pc"),
      ]);
      if (b.data) setBooks([...b.data, ...ILMIYYAH_EBOOKS]);
      else setBooks(ILMIYYAH_EBOOKS);
      if (v.data) setVideos(v.data);
      if (d.data) setDocs(d.data);
      if (g.data) setGaleri(g.data);
      if (l.data) setLabPCs(l.data);
    })();
  }, []);

  // Poin hanya dari sesi yang diselesaikan secara eksplisit lewat
  // tombol "Selesaikan sesi" di tiap layanan — membuka menu tidak
  // memberi poin. Server menegakkan allowlist aktivitas, sekali per
  // aktivitas per hari WIB, dan plafon poin harian.
  async function selesaikanSesi(aktivitas: AktivitasLearning) {
    if (user.tipe !== "warga" || !user.nfc_id) {
      showToast("Poin sesi hanya untuk warga berkartu. Masuk dengan Kartu Warga untuk mengumpulkan poin.", false);
      return;
    }
    if (sesiMengirim) return;
    setSesiMengirim(aktivitas);
    try {
      const res = await fetch("/api/learning-hub/sesi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: user.nfc_id, aktivitas }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showToast(data.error || "Sesi belum tercatat. Coba lagi sebentar.", false);
        return;
      }
      setSesiSelesai(prev => new Set(prev).add(aktivitas));
      if (data.poin > 0) {
        setPoinUser(prev => (typeof data.saldo_poin === "number" ? data.saldo_poin : prev + data.poin));
      }
      showToast(data.pesan || (data.poin > 0 ? `+${data.poin} poin.` : "Sesi tercatat."));
    } catch {
      showToast("Gagal menghubungi server. Sesi belum tercatat, coba lagi.", false);
    } finally {
      setSesiMengirim(null);
    }
  }

  const tombolSelesai = (aktivitas: AktivitasLearning) => {
    if (user.tipe !== "warga") return null; // publik tanpa login: tanpa poin/sesi
    const selesai = sesiSelesai.has(aktivitas);
    const mengirim = sesiMengirim === aktivitas;
    return (
      <div style={{ marginTop: 28, padding: "18px 20px", borderRadius: 16, background: "var(--warna-sukses-latar)", border: "1.5px solid var(--warna-garis)", display: "flex", flexWrap: "wrap", alignItems: "center", gap: 14 }}>
        <div style={{ flex: "1 1 240px", fontSize: 13, color: "var(--warna-teks-samar)", lineHeight: 1.6 }}>
          Sudah selesai belajar di {AKTIVITAS_LEARNING[aktivitas]}? Selesaikan sesinya untuk mencatat{" "}
          <strong style={{ color: "var(--warna-teks)" }}>+{POIN_LEARNING_PER_SESI} poin</strong> ke saldo kamu.
          Sekali per aktivitas per hari, maksimal {PLAFON_POIN_LEARNING_HARIAN} poin Ruang Belajar per hari.
        </div>
        <button
          className="lh-btn"
          disabled={selesai || mengirim}
          onClick={() => selesaikanSesi(aktivitas)}
          style={{
            padding: "12px 22px", borderRadius: 12, border: "none", minHeight: 44,
            background: selesai ? "var(--warna-sukses-latar)" : "var(--warna-aksi)",
            color: selesai ? "var(--warna-sukses)" : "var(--warna-latar)",
            fontSize: 14, fontWeight: 700,
            cursor: selesai || mengirim ? "default" : "pointer",
            display: "flex", alignItems: "center", gap: 8,
          }}
        >
          <CheckCircle size={16} />
          {selesai ? "Sesi selesai" : mengirim ? "Mencatat…" : "Selesaikan sesi"}
        </button>
      </div>
    );
  };

  const backBtn = <button className="lh-btn" onClick={() => setActiveTab(null)} style={{ padding: "8px 18px", borderRadius: 10, background: "var(--warna-permukaan-lembut)", color: "var(--warna-teks-lembut)", fontSize: 12, fontWeight: 600, marginBottom: 20, border: "1px solid var(--warna-garis)", display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={14}/> Kembali ke Menu</button>;
  const empty = (t: string) => <div style={{ textAlign: "center", padding: "56px 20px", color: "var(--warna-teks-samar)", fontSize: 14, opacity: .6, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}><Inbox size={40} style={{ opacity: .3 }}/>{t}</div>;
  const secTitle = (t: string, icon?: React.ReactNode) => <h3 className="fnt" style={{ fontSize: 24, fontWeight: 600, color: "var(--warna-utama)", marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>{icon} {t}</h3>;
  const searchBar = (
    <div style={{ marginBottom: 24, position: "relative" }}>
      <input 
        type="text" 
        placeholder="Cari judul, penulis, atau kategori..." 
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{ width: "100%", padding: "14px 20px 14px 44px", borderRadius: 14, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", fontSize: 15, outline: "none", color: "var(--warna-teks)", boxShadow: "var(--bayangan-kartu)", WebkitAppearance: "none" }}
      />
      <Search size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--warna-aksi)" }} />
    </div>
  );

  function getYtId(url: string) {
    if (!url) return null;
    const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
    return (match && match[2].length === 11) ? match[2] : null;
  }

  function renderContent() {
    if (!activeTab) return (
      <div className="lh-grid-features" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(280px,100%),1fr))", gap: 16 }}>
        {FEATURES.map((f, i) => (
          <button key={f.key} className="lh-feature" onClick={() => { if (f.key === "ai") { window.open("/ai", "_blank"); return; } setActiveTab(f.key); }}
            style={{ animationDelay: `${i * 60}ms`, animation: "fadeInUp .5s ease both" }}>
            <div style={{ width: 52, height: 52, borderRadius: 16, background: "var(--warna-permukaan-lembut)", border: "1.5px solid var(--warna-garis)", color: f.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, transition: "transform .3s" }}>{f.icon}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--warna-teks)", marginBottom: 4 }}>{f.title}</div>
              <div style={{ fontSize: 13, color: "var(--warna-teks-samar)", lineHeight: 1.5 }}>{f.desc}</div>
            </div>
            <div style={{ marginTop: "auto", paddingTop: 8, fontSize: 12, fontWeight: 700, color: f.color, display: "flex", alignItems: "center", gap: 4 }}>Buka <span>→</span></div>
          </button>
        ))}
      </div>
    );

    if (activeTab === "ebook") {
      const eBooks = books.filter(b => b.jenis_buku === "ebook");
      const filtered = eBooks.filter(b => (b.judul + " " + (b.penulis||"") + " " + (b.kategori||"")).toLowerCase().includes(searchQuery.toLowerCase()));

      const renderGrid = (list: any[]) => (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(110px,1fr))", gap: 12 }}>
          {list.map(b => (
            <div 
              key={b.id} 
              style={{ 
                position: "relative", 
                borderRadius: 14, 
                overflow: "hidden", 
                aspectRatio: "3/4", 
                boxShadow: "var(--bayangan-kartu)",
                border: "1px solid var(--warna-garis)",
                background: "var(--warna-permukaan-lembut)",
                cursor: "pointer"
              }}
              onMouseEnter={(e) => {
                const overlay = e.currentTarget.querySelector('.ebook-overlay') as HTMLElement;
                const info = e.currentTarget.querySelector('.ebook-info') as HTMLElement;
                if (overlay) overlay.style.opacity = '1';
                if (info) info.style.transform = 'translateY(0)';
              }}
              onMouseLeave={(e) => {
                const overlay = e.currentTarget.querySelector('.ebook-overlay') as HTMLElement;
                const info = e.currentTarget.querySelector('.ebook-info') as HTMLElement;
                if (overlay) overlay.style.opacity = '0';
                if (info) info.style.transform = 'translateY(20px)';
              }}
            >
              {/* PDF Preview via Iframe atau Foto Sampul */}
              {b.foto_sampul ? (
                 <img src={b.foto_sampul} alt="" style={{width: "100%", height: "100%", objectFit: "cover"}} />
              ) : (
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(135deg, var(--warna-utama-pekat) 0%, var(--warna-aksi-gelap) 100%)", display: "flex", flexDirection: "column", padding: "16px 12px", color: "var(--warna-latar)" }}>
                  <div style={{ fontSize: 9, fontWeight: 800, color: "var(--warna-aksi-terang)", marginBottom: "auto", textTransform: "uppercase", letterSpacing: "1px" }}>PDF • {b.kategori || "Buku Digital"}</div>
                  <h3 style={{ fontSize: 15, fontWeight: 800, margin: "0 0 6px", lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.judul}</h3>
                  <div style={{ fontSize: 10, opacity: 0.8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.penulis || "Ruang Belajar Ciburial"}</div>
                </div>
              )}

              {/* Hover Overlay Animation */}
              <div 
                className="ebook-overlay"
                style={{ 
                  position: "absolute", inset: 0, 
                  background: "linear-gradient(to top, color-mix(in srgb, var(--warna-utama-pekat) 95%, transparent) 0%, color-mix(in srgb, var(--warna-utama-pekat) 70%, transparent) 40%, color-mix(in srgb, var(--warna-utama-pekat) 20%, transparent) 100%)", 
                  opacity: 0, transition: "all 0.3s ease",
                  display: "flex", flexDirection: "column", justifyContent: "flex-end", padding: 12,
                  zIndex: 2
                }}
              >
                <div 
                  className="ebook-info"
                  style={{ transform: "translateY(20px)", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)", color: "var(--warna-latar)" }}
                >
                  <div style={{ fontSize: 9, fontWeight: 800, color: "var(--warna-aksi-terang)", marginBottom: 4, letterSpacing: "0.5px", textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.kategori}</div>
                  <h3 style={{ fontSize: 13, fontWeight: 800, margin: "0 0 4px", lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.judul}</h3>
                  <div style={{ fontSize: 10, color: "color-mix(in srgb, var(--warna-latar) 80%, transparent)", marginBottom: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.penulis || "—"}</div>
                  
                  {b.file_url && (
                    <a href={b.file_url} target="_blank" rel="noopener noreferrer" style={{ display: "block", background: "var(--warna-aksi)", color: "var(--warna-latar)", padding: "8px", borderRadius: 8, fontSize: 11, fontWeight: 700, textDecoration: "none", textAlign: "center", transition: "background 0.2s", boxShadow: "var(--bayangan-angkat)" }}>
                      Baca
                    </a>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      );

      return (
        <div>
          {backBtn}
          <div style={{marginBottom: 16}}>
            {secTitle("Rak Buku Digital", <Smartphone size={24} />)}
            {searchBar}
            {filtered.length === 0 ? empty("Buku tidak ditemukan") : searchQuery ? renderGrid(filtered) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
                {Array.from(new Set(filtered.map(b => b.kategori || "Umum"))).sort().map(kat => (
                  <div key={kat as string}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "var(--warna-teks)", marginBottom: 12, display: "flex", alignItems: "center", gap: 8, paddingBottom: 8, borderBottom: "1.5px dashed var(--warna-garis)" }}>
                      <Bookmark size={16} color="var(--warna-aksi)" /> Rak: {kat}
                    </div>
                    {renderGrid(filtered.filter(b => (b.kategori || "Umum") === kat))}
                  </div>
                ))}
              </div>
            )}
          </div>
          {tombolSelesai("ebook")}
        </div>
      );
    }

    if (activeTab === "perpus") {
      const fisikBooks = books.filter(b => b.jenis_buku !== "ebook");
      const filtered = fisikBooks.filter(b => (b.judul + " " + (b.penulis||"") + " " + (b.kategori||"")).toLowerCase().includes(searchQuery.toLowerCase()));

      const renderGrid = (list: any[]) => (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(140px,1fr))", gap: 16 }}>
          {list.map(b => (
            <div key={b.id} className="lh-card" style={{ display: "flex", flexDirection: "column", padding: 12, borderRadius: 16 }}>
              <div style={{ width: "100%", aspectRatio: "3/4", borderRadius: 10, overflow: "hidden", marginBottom: 12, background: "var(--warna-latar)", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--warna-garis)" }}>
                {b.foto_sampul ? <img src={b.foto_sampul} alt="" style={{width: "100%", height: "100%", objectFit: "cover"}} loading="lazy" /> : <div style={{ color: "var(--warna-teks-samar)", opacity: 0.3 }}><Book size={40} /></div>}
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                <div style={{ fontSize: 10, fontWeight: 800, color: "var(--warna-aksi)", marginBottom: 4, textTransform: "uppercase", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.kategori}</div>
                <div style={{ fontSize: 14, fontWeight: 800, color: "var(--warna-teks)", marginBottom: 4, lineHeight: 1.2, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.judul}</div>
                <div style={{ fontSize: 11, color: "var(--warna-teks-samar)", marginBottom: 12, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.penulis || "—"}</div>
                
                <div style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "center", background: b.status === "tersedia" ? "var(--warna-sukses-latar)" : "var(--warna-bahaya-latar)", padding: "8px 10px", borderRadius: 8, gap: 6 }}>
                  {b.status === "tersedia" ? <CheckCircle size={12} color="var(--warna-sukses)" /> : <LogOut size={12} color="var(--warna-bahaya)" />}
                  <span style={{ fontSize: 11, fontWeight: 700, color: b.status === "tersedia" ? "var(--warna-sukses)" : "var(--warna-bahaya)" }}>{b.status === "tersedia" ? "Tersedia" : "Dipinjam"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      );

      return (
        <div>
          {backBtn}
          <div style={{marginBottom: 16}}>
            {secTitle("Perpustakaan Desa", <Book size={24} />)}
            {searchBar}
            {filtered.length === 0 ? empty("Buku fisik tidak ditemukan") : searchQuery ? renderGrid(filtered) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 32 }}>
                {Array.from(new Set(filtered.map(b => b.kategori || "Umum"))).sort().map(kat => (
                  <div key={kat as string}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: "var(--warna-teks)", marginBottom: 12, display: "flex", alignItems: "center", gap: 8, paddingBottom: 8, borderBottom: "1.5px dashed var(--warna-garis)" }}>
                      <Bookmark size={16} color="var(--warna-aksi)" /> Rak: {kat}
                    </div>
                    {renderGrid(filtered.filter(b => (b.kategori || "Umum") === kat))}
                  </div>
                ))}
              </div>
            )}
          </div>
          {tombolSelesai("perpus")}
        </div>
      );
    }

    if (activeTab === "lab") return <div>{backBtn}{secTitle("Lab Komputer", <Laptop size={24} />)}{labPCs.length === 0 ? empty("Data lab belum tersedia") : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12 }}>{labPCs.map(pc => (
      <div key={pc.id} className="lh-card" style={{ padding: 20, textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ color: "var(--warna-utama)" }}><Monitor size={36} /></div>
        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--warna-teks)" }}>PC-{pc.nomor_pc}</div>
        <span className={`chip-status ${pc.status === "tersedia" ? "chip-sukses" : "chip-peringatan"}`} style={{ marginTop: 8, display: "inline-flex", alignItems: "center", gap: 4 }}>
          {pc.status === "tersedia" ? <CheckCircle size={10}/> : <Info size={10}/>} {pc.status || "tersedia"}
        </span>
      </div>))}</div>}{tombolSelesai("lab")}</div>;

    if (activeTab === "video") return (
      <div>
        {backBtn}
        {secTitle("Video Pembelajaran", <PlaySquare size={24} />)}
        {videos.length === 0 ? empty("Video belum tersedia") : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(240px,1fr))", gap: 20 }}>
            {videos.map(v => {
              const ytId = getYtId(v.url);
              const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
              return (
                <a key={v.id} href={v.url} target="_blank" rel="noopener noreferrer" className="lh-card" style={{ display: "flex", flexDirection: "column", textDecoration: "none", overflow: "hidden", padding: 0 }}>
                  <div style={{ width: "100%", aspectRatio: "16/9", background: "var(--warna-permukaan-lembut)", position: "relative" }}>
                    {thumbUrl ? (
                      <img src={thumbUrl} alt="" style={{width: "100%", height: "100%", objectFit: "cover"}} loading="lazy" />
                    ) : (
                      <div style={{width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-sedang)"}}><PlaySquare size={40} /></div>
                    )}
                    {v.durasi && (
                      <div style={{ position: "absolute", bottom: 8, right: 8, background: "var(--warna-pekat)", color: "var(--warna-latar)", fontSize: 11, fontWeight: 600, padding: "3px 6px", borderRadius: 4 }}>
                        {v.durasi}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: 16 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-teks)", marginBottom: 6, lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{v.judul}</div>
                    <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ color: "var(--warna-teks-lembut)", fontWeight: 600, fontSize: 11 }}>{v.kategori || "Umum"}</span>
                    </div>
                  </div>
                </a>
              );
            })}
          </div>
        )}
        {tombolSelesai("video")}
      </div>
    );

    if (activeTab === "dokumen") return <div>{backBtn}{secTitle("Dokumen & PDF", <FileText size={24} />)}{docs.length === 0 ? empty("Dokumen belum tersedia") : <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>{docs.map(d => (
      <a key={d.id} href={d.url} target="_blank" rel="noopener noreferrer" className="lh-card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 16, textDecoration: "none" }}>
        <div style={{ width: 46, height: 46, borderRadius: 12, background: "var(--warna-bahaya-latar)", border: "1.5px solid var(--warna-garis)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-bahaya)", flexShrink: 0 }}><FileText size={24} /></div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-teks)" }}>{d.judul}</div>
          <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", marginTop: 2 }}>{d.tipe || "PDF"} · {d.ukuran || "—"}</div>
        </div>
        <span style={{ fontSize: 12, color: "var(--warna-bahaya)", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>Unduh <ChevronRight size={14}/></span>
      </a>))}</div>}{tombolSelesai("dokumen")}</div>;

    if (activeTab === "galeri") return <div>{backBtn}{secTitle("Galeri Kegiatan", <ImageIcon size={24} />)}{galeri.length === 0 ? empty("Galeri belum tersedia") : <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12 }}>{galeri.map(g => (
      <div key={g.id} style={{ borderRadius: 18, overflow: "hidden", aspectRatio: "4/3", position: "relative", border: "1.5px solid var(--warna-garis)" }}>
        <img src={g.url} alt={g.judul || ""} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
        {g.judul && <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, padding: "10px 14px", background: "linear-gradient(transparent, color-mix(in srgb, var(--warna-pekat) 65%, transparent))", fontSize: 12, color: "var(--warna-latar)", fontWeight: 600 }}>{g.judul}</div>}
      </div>))}</div>}{tombolSelesai("galeri")}</div>;

    return null;
  }

  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      {/* Dashboard Header */}
      <header style={{ background: "var(--warna-permukaan)", borderBottom: "1.5px solid var(--warna-garis)", padding: "16px clamp(16px, 4vw, 24px)", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10, boxShadow: "var(--bayangan-kartu)" }}>
        <div>
          <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: ".2em", color: "var(--warna-aksi)", textTransform: "uppercase" }}>CIBURIAL · RUANG BELAJAR</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--warna-utama)", letterSpacing: "-.03em", marginTop: 2 }}>
            Ruang Belajar<span style={{ color: "var(--warna-aksi)" }}>.</span>
          </div>
        </div>
        {user.tipe === "warga" && (<div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="hidden sm:block" style={{ textAlign: "right" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--warna-teks)" }}>{user.nama}</div>
            <div style={{ fontSize: 11, color: "var(--warna-aksi)", fontWeight: 600 }}>
              {user.tipe === "warga" ? `${poinUser} poin` : "Pengguna Umum"}
            </div>
          </div>
          <button onClick={onLogout} className="lh-btn" style={{ padding: "7px 12px", borderRadius: 8, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontSize: 11, fontWeight: 700 }}>Keluar</button>
        </div>)}
      </header>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px clamp(16px, 4vw, 24px) 60px" }}>
        {!activeTab && (
          <div style={{ marginBottom: 28, animation: "fadeInUp .5s ease both" }}>
            <h2 className="fnt" style={{ fontSize: "clamp(24px,4vw,36px)", fontWeight: 300, color: "var(--warna-utama)", letterSpacing: "-.02em", marginBottom: 6 }}>
              {user.tipe === "warga" ? <>Wilujeng sumping, <span style={{ fontWeight: 600 }}>{user.nama}</span></> : "Wilujeng sumping di Ruang Belajar"}
            </h2>
            <p style={{ fontSize: 14, color: "var(--warna-teks-samar)", lineHeight: 1.6 }}>Pilih layanan pembelajaran yang ingin kamu akses hari ini. Terbuka untuk umum, tanpa perlu masuk atau menempel kartu.</p>
          </div>
        )}
        {renderContent()}
      </div>
    </div>
  );
}
