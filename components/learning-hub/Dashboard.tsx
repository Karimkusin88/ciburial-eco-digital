"use client";
import { useState, useEffect } from "react";
import { urlAman } from "@/lib/url-aman";
import {
  Smartphone, PlaySquare, FileText, Bot,
  Search, Bookmark, CheckCircle,
  ArrowLeft, Inbox, ChevronRight
} from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/supabase";
import { TEMPLAT_SURAT } from "./templatSurat";
import { AKTIVITAS_LEARNING, PLAFON_POIN_LEARNING_HARIAN, POIN_LEARNING_PER_SESI, type AktivitasLearning } from "@/lib/ecoReward";

interface User { id: string; nama: string; kk_id: string; saldo_poin: number; nfc_id?: string; tipe: "warga" | "external" }

// Warna ikon: token DESAIN-CIBURIAL.md saja, bukan hex liar per menu.
const FEATURES = [
  { key: "ebook", icon: <Smartphone size={24} />, title: "Buku Digital", desc: "Buku SIBI Kemendikdasmen, gratis", color: "var(--warna-info)" },
  { key: "video", icon: <PlaySquare size={24} />, title: "Video Pembelajaran", desc: "Kok Bisa? dan Hujan Tanda Tanya", color: "var(--warna-utama-sedang)" },
  { key: "dokumen", icon: <FileText size={24} />, title: "Dokumen & PDF", desc: "Panduan teknis, aturan, dan proposal desa", color: "var(--warna-bahaya)" },
  { key: "ai", icon: <Bot size={24} />, title: "Asisten Ciburial", desc: "Tanya soal kampung dan layanan Ciburial", color: "var(--warna-aksi)" },
];


export function Dashboard({ user, onLogout, showToast }: { user: User; onLogout: () => void; showToast: (m: string, ok?: boolean) => void }) {
  const [activeTab, setActiveTab] = useState<string | null>(null);
  const [books, setBooks] = useState<any[]>([]);
  const [videos, setVideos] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);
  const [poinUser, setPoinUser] = useState(user.saldo_poin || 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [rakTerbuka, setRakTerbuka] = useState<Set<string>>(new Set());
  const [suratTerbuka, setSuratTerbuka] = useState<string | null>(null);
  // Aktivitas yang sesinya sudah diselesaikan pada kunjungan ini
  // (server tetap penentu akhir: sekali per aktivitas per hari WIB).
  const [sesiSelesai, setSesiSelesai] = useState<Set<string>>(new Set());
  const [sesiMengirim, setSesiMengirim] = useState<string | null>(null);

  useEffect(() => {
    // Buku Digital dan Video Pembelajaran dari sumber bahasa Indonesia
    // otomatis saja (SIBI Kemendikdasmen + Kok Bisa?/Hujan Tanda Tanya).
    fetch("/api/learning-hub/konten")
      .then(r => r.json())
      .then(d => {
        if (Array.isArray(d.ebook)) setBooks(d.ebook);
        if (Array.isArray(d.video)) setVideos(d.video);
      })
      .catch(() => {});
    if (!isSupabaseReady()) return;
    supabase.from("dokumen_hub").select("*").order("created_at", { ascending: false })
      .then(({ data }) => { if (data) setDocs(data); });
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

  const backBtn = <button className="lh-btn" onClick={() => setActiveTab(null)} style={{ padding: "10px 18px", borderRadius: 99, minHeight: 44, background: "var(--warna-permukaan-lembut)", color: "var(--warna-teks-lembut)", fontSize: 12, fontWeight: 600, marginBottom: 20, border: "1px solid var(--warna-garis)", display: "flex", alignItems: "center", gap: 6 }}><ArrowLeft size={14}/> Kembali ke Menu</button>;
  const empty = (t: string) => <div style={{ textAlign: "center", padding: "56px 20px", color: "var(--warna-teks-samar)", fontSize: 14, opacity: .6, display: "flex", flexDirection: "column", alignItems: "center", gap: 12 }}><Inbox size={40} style={{ opacity: .3 }}/>{t}</div>;
  const secTitle = (t: string, icon?: React.ReactNode) => <h3 className="fnt" style={{ fontSize: "clamp(26px,4vw,32px)", fontWeight: 500, color: "var(--warna-utama)", marginBottom: 18, display: "flex", alignItems: "center", gap: 10 }}>{icon} {t}</h3>;
  const searchBar = (
    <div className="lh-search"><div style={{ position: "relative" }}>
      <input 
        type="text" 
        placeholder="Cari judul, penulis, atau kategori..." 
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        style={{ width: "100%", padding: "14px 20px 14px 44px", borderRadius: 14, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", fontSize: 15, outline: "none", color: "var(--warna-teks)", boxShadow: "var(--bayangan-kartu)", WebkitAppearance: "none" }}
      />
      <Search size={18} style={{ position: "absolute", left: 16, top: "50%", transform: "translateY(-50%)", color: "var(--warna-aksi)" }} />
    </div></div>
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
            <div className="lh-feature-ikon" style={{ width: 52, height: 52, borderRadius: 16, background: "var(--warna-permukaan-lembut)", border: "1.5px solid var(--warna-garis)", color: f.color, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, transition: "transform .3s" }}>{f.icon}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--warna-teks)", marginBottom: 4 }}>{f.title}</div>
              <div style={{ fontSize: 13, color: "var(--warna-teks-samar)", lineHeight: 1.5 }}>{f.desc}</div>
            </div>
            <div className="lh-feature-buka" style={{ marginTop: "auto", paddingTop: 8, fontSize: 12, fontWeight: 700, color: f.color, display: "flex", alignItems: "center", gap: 4 }}>Buka <span>→</span></div>
          </button>
        ))}
      </div>
    );

    if (activeTab === "ebook") {
      const eBooks = books.filter(b => b.jenis_buku === "ebook");
      const filtered = eBooks.filter(b => (b.judul + " " + (b.penulis||"") + " " + (b.kategori||"")).toLowerCase().includes(searchQuery.toLowerCase()));

      const renderKartu = (b: any) => (
            <article key={b.id} className="lh-card" style={{ display: "flex", flexDirection: "column", padding: 8, borderRadius: 14, height: "100%" }}>
              <div style={{ position: "relative", width: "100%", aspectRatio: "3/4", borderRadius: 10, overflow: "hidden", marginBottom: 8, background: "var(--warna-utama-pekat)", border: "1px solid var(--warna-garis)" }}>
                {b.foto_sampul ? (
                  <img src={b.foto_sampul} alt={`Sampul buku ${b.judul}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} loading="lazy" />
                ) : (
                  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", padding: "16px 14px", color: "#FFFDF8" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "var(--warna-aksen-terang)", marginBottom: "auto" }}>{b.kategori || "Buku Digital"}</div>
                    <div className="fnt" style={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, display: "-webkit-box", WebkitLineClamp: 5, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.judul}</div>
                  </div>
                )}
              </div>
              <div style={{ fontSize: 10, fontWeight: 700, color: "var(--warna-utama-sedang)", marginBottom: 2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.kategori || "Umum"}</div>
              <h4 style={{ fontSize: 12.5, fontWeight: 700, color: "var(--warna-teks)", lineHeight: 1.35, marginBottom: 4, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{b.judul}</h4>
              <div style={{ fontSize: 10.5, color: "var(--warna-teks-samar)", lineHeight: 1.4, marginBottom: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.penulis || "—"}{b.sumber ? ` · ${b.sumber}` : ""}</div>
              {b.file_url && (
                <a href={urlAman(b.file_url) || "#"} target="_blank" rel="noopener noreferrer" style={{ marginTop: "auto", display: "flex", alignItems: "center", justifyContent: "center", minHeight: 36, background: "var(--warna-aksi)", color: "#FFFDF8", padding: "8px 10px", borderRadius: 99, fontSize: 12.5, fontWeight: 700, textDecoration: "none" }}>
                  Baca
                </a>
              )}
            </article>
      );
      const renderGrid = (list: any[]) => (
        <div className="lh-book-grid">{list.map(renderKartu)}</div>
      );

      return (
        <div>
          {backBtn}
          <div style={{marginBottom: 16}}>
            {secTitle("Rak Buku Digital", <Smartphone size={24} />)}
            {searchBar}
            {filtered.length === 0 ? empty("Buku tidak ditemukan") : searchQuery ? renderGrid(filtered) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
                {Array.from(new Set(filtered.map(b => b.kategori || "Umum"))).map(kat => {
                  const isiRak = filtered.filter(b => (b.kategori || "Umum") === kat);
                  const terbuka = rakTerbuka.has(kat as string);
                  return (
                  <div key={kat as string}>
                    <div className="lh-rak-judul">
                      <Bookmark size={16} color="var(--warna-aksi)" /> {kat}
                      <button
                        className="lh-btn"
                        onClick={() => setRakTerbuka(prev => {
                          const berikut = new Set(prev);
                          if (berikut.has(kat as string)) berikut.delete(kat as string);
                          else berikut.add(kat as string);
                          return berikut;
                        })}
                        style={{ marginLeft: "auto", padding: "6px 14px", borderRadius: 99, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", fontSize: 12.5, fontWeight: 700 }}
                      >
                        {terbuka ? "Sembunyikan" : `Tampilkan semua (${isiRak.length})`}
                      </button>
                    </div>
                    {terbuka ? renderGrid(isiRak) : (
                      <div className="lh-rak-geser">
                        {isiRak.map(b => (
                          <div key={b.id} className="lh-rak-sel">{renderKartu(b)}</div>
                        ))}
                      </div>
                    )}
                  </div>
                  );
                })}
              </div>
            )}
          </div>
          {tombolSelesai("ebook")}
        </div>
      );
    }

    if (activeTab === "video") return (
      <div>
        {backBtn}
        {secTitle("Video Pembelajaran", <PlaySquare size={24} />)}
        {videos.length === 0 ? empty("Video belum tersedia") : (
          <div className="lh-video-grid">
            {videos.map(v => {
              const ytId = getYtId(v.url);
              const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
              return (
                <a key={v.id} href={urlAman(v.url) || "#"} target="_blank" rel="noopener noreferrer" className="lh-card" style={{ display: "flex", flexDirection: "column", textDecoration: "none", overflow: "hidden", padding: 0 }}>
                  <div style={{ width: "100%", aspectRatio: "16/9", background: "var(--warna-permukaan-lembut)", position: "relative" }}>
                    {thumbUrl ? (
                      <img src={thumbUrl} alt={`Thumbnail video ${v.judul}`} style={{width: "100%", height: "100%", objectFit: "cover"}} loading="lazy" />
                    ) : (
                      <div style={{width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-sedang)"}}><PlaySquare size={40} /></div>
                    )}
                    {v.durasi && (
                      <div style={{ position: "absolute", bottom: 8, right: 8, background: "var(--warna-pekat)", color: "var(--warna-latar)", fontSize: 11, fontWeight: 600, padding: "3px 6px", borderRadius: 4 }}>
                        {v.durasi}
                      </div>
                    )}
                  </div>
                  <div style={{ padding: 10 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "var(--warna-teks)", marginBottom: 4, lineHeight: 1.3, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{v.judul}</div>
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

    if (activeTab === "dokumen") return (
      <div>
        {backBtn}
        {secTitle("Dokumen & PDF", <FileText size={24} />)}
        <p style={{ fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.7, marginBottom: 18, maxWidth: "60ch" }}>
          Contoh surat resmi untuk warga. Bagian dalam kurung siku [ ... ] diganti dengan data sendiri,
          lalu dicetak dan ditandatangani pengurus RT/RW atau desa.
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {TEMPLAT_SURAT.map(t => {
            const terbuka = suratTerbuka === t.id;
            return (
              <div key={t.id} className="lh-card" style={{ padding: 18 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{ width: 46, height: 46, borderRadius: 12, background: "var(--warna-bahaya-latar)", border: "1.5px solid var(--warna-garis)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-bahaya)", flexShrink: 0 }}><FileText size={24} /></div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-teks)" }}>{t.judul}</div>
                    <div style={{ fontSize: 12.5, color: "var(--warna-teks-samar)", marginTop: 2, lineHeight: 1.5 }}>{t.guna}</div>
                  </div>
                  <button className="lh-btn" onClick={() => setSuratTerbuka(terbuka ? null : t.id)}
                    style={{ padding: "8px 16px", borderRadius: 99, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                    {terbuka ? "Tutup" : "Baca"}
                  </button>
                </div>
                {terbuka && (
                  <div style={{ marginTop: 16 }}>
                    <pre style={{ whiteSpace: "pre-wrap", wordBreak: "break-word", fontFamily: "Georgia, 'Times New Roman', serif", fontSize: 13.5, lineHeight: 1.7, color: "var(--warna-teks)", background: "#FFFDF8", border: "1px solid var(--warna-garis)", borderRadius: 12, padding: "20px 18px", margin: 0 }}>{t.isi}</pre>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 12 }}>
                      <button className="lh-btn" onClick={async () => {
                        try { await navigator.clipboard.writeText(t.isi); showToast("Teks surat disalin."); }
                        catch { showToast("Gagal menyalin. Salin manual dari teks di atas.", false); }
                      }} style={{ padding: "10px 20px", borderRadius: 99, border: "none", background: "var(--warna-aksi)", color: "#FFFDF8", fontSize: 13, fontWeight: 700 }}>
                        Salin teks
                      </button>
                      <button className="lh-btn" onClick={() => {
                        const blob = new Blob([t.isi], { type: "text/plain;charset=utf-8" });
                        const a = document.createElement("a");
                        a.href = URL.createObjectURL(blob);
                        a.download = t.judul.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".txt";
                        a.click();
                        URL.revokeObjectURL(a.href);
                      }} style={{ padding: "10px 20px", borderRadius: 99, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", fontSize: 13, fontWeight: 700 }}>
                        Unduh
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {docs.map(d => (
            <a key={d.id} href={urlAman(d.url) || "#"} target="_blank" rel="noopener noreferrer" className="lh-card" style={{ padding: 18, display: "flex", alignItems: "center", gap: 16, textDecoration: "none" }}>
              <div style={{ width: 46, height: 46, borderRadius: 12, background: "var(--warna-bahaya-latar)", border: "1.5px solid var(--warna-garis)", display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-bahaya)", flexShrink: 0 }}><FileText size={24} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-teks)" }}>{d.judul}</div>
                <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", marginTop: 2 }}>{d.tipe || "PDF"} · {d.ukuran || "—"}</div>
              </div>
              <span style={{ fontSize: 12, color: "var(--warna-bahaya)", fontWeight: 700, display: "flex", alignItems: "center", gap: 4 }}>Unduh <ChevronRight size={14}/></span>
            </a>
          ))}
        </div>
        {tombolSelesai("dokumen")}
      </div>
    );

    return null;
  }

  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      {/* Dashboard Header */}
      <header style={{ background: "color-mix(in srgb, var(--warna-latar) 94%, transparent)", backdropFilter: "blur(10px)", borderBottom: "1px solid var(--warna-garis)", padding: "14px clamp(16px, 4vw, 24px)", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ width: "100%", maxWidth: 1100, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16 }}>
        <div>
          <div style={{ fontSize: 12.5, fontWeight: 600, color: "var(--warna-teks-lembut)" }}>Ciburial Eco Digital</div>
          <div className="fnt" style={{ fontSize: 26, fontWeight: 500, color: "var(--warna-utama)", lineHeight: 1.15 }}>
            Ruang Belajar
          </div>
        </div>
        {user.tipe === "warga" && (<div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="hidden sm:block" style={{ textAlign: "right" }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: "var(--warna-teks)" }}>{user.nama}</div>
            <div style={{ fontSize: 11, color: "var(--warna-aksi)", fontWeight: 600 }}>
              {user.tipe === "warga" ? `${poinUser} poin` : "Pengguna Umum"}
            </div>
          </div>
          <button onClick={onLogout} className="lh-btn" style={{ padding: "9px 16px", borderRadius: 99, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontSize: 13, fontWeight: 700 }}>Keluar</button>
        </div>)}
        </div>
      </header>

      <div className="lh-isi">
        {!activeTab && (
          <div style={{ marginBottom: 28, animation: "fadeInUp .5s ease both" }}>
            <h2 className="fnt" style={{ fontSize: "clamp(28px,4.5vw,40px)", fontWeight: 500, color: "var(--warna-utama)", letterSpacing: "-.02em", marginBottom: 6 }}>
              {user.tipe === "warga" ? <>Wilujeng sumping, <span style={{ fontWeight: 600 }}>{user.nama}</span></> : "Wilujeng sumping di Ruang Belajar"}
            </h2>
            <p style={{ fontSize: 15.5, color: "var(--warna-teks-lembut)", lineHeight: 1.7, maxWidth: "56ch" }}>Mangga, pilih yang mau dibaca atau ditonton. Ruang Belajar terbuka untuk umum — tidak perlu login, tidak perlu menempel kartu.</p>
          </div>
        )}
        {renderContent()}
      </div>
    </div>
  );
}
