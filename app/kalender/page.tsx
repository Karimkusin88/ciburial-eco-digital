"use client";
import SelipanInfo from "@/components/SelipanInfo";
import { useState, useEffect } from "react";
import { CalendarDays, MapPin, ArrowLeft, ChevronLeft, ChevronRight, Clock, Info } from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/supabase";

interface Kegiatan { id: string; judul: string; deskripsi: string; tanggal: string; jam_mulai: string; lokasi: string; kategori: string; foto_url?: string; foto?: string; }

// Admin menyimpan foto di kolom `foto` (beberapa URL dipisah koma);
// data lama mungkin di `foto_url`. Terima dua-duanya.
function daftarFoto(k: Kegiatan): string[] {
  return [k.foto, k.foto_url].filter(Boolean).join(",").split(",").map(s => s.trim()).filter(Boolean);
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const KAT_COLOR: Record<string, string> = {
  keagamaan: "#b8943f", kemasyarakatan: "#2d5a40", kesehatan: "#1C3A2B",
  pendidikan: "#1C3A2B", lingkungan: "#2d7a40", olahraga: "#8b0000", lainnya: "#4E5B52",
};

export default function KalenderPage() {
  // Hanya agenda dari database; tidak ada kegiatan contoh bawaan.
  const [kegiatan, setKegiatan] = useState<Kegiatan[]>([]);
  const [statusData, setStatusData] = useState<"memuat" | "ok" | "gagal">("memuat");
  const [now] = useState(new Date());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [selected, setSelected] = useState<string | null>(null);
  const [filterKat, setFilterKat] = useState("semua");

  async function fetchData() {
    if (!isSupabaseReady()) { setStatusData("gagal"); return; }
    const { data, error } = await supabase.from("kegiatan").select("id,judul,deskripsi,tanggal,kategori,foto_url,created_at,jam_mulai,jam_selesai,lokasi,foto").order("tanggal");
    if (error) { setStatusData("gagal"); return; }
    setKegiatan((data ?? []) as Kegiatan[]);
    setStatusData("ok");
  }

  useEffect(() => { fetchData(); }, []);

  // Kalender
  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) => i < firstDay ? null : i - firstDay + 1);

  function kegiatanOnDate(day: number) {
    const dateStr = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return kegiatan.filter(k => k.tanggal === dateStr);
  }

  const filtered = kegiatan.filter(k => {
    const d = new Date(k.tanggal);
    return d.getMonth() === viewMonth && d.getFullYear() === viewYear && (filterKat === "semua" || k.kategori === filterKat);
  }).sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  const selectedKegiatan = selected ? kegiatan.find(k => k.id === selected) : null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--warna-latar)" }}>
      <header style={{ background: "var(--warna-latar)", borderBottom: "1px solid rgba(45,90,64,0.12)", padding: "clamp(12px, 3vw, 14px) clamp(16px, 4vw, 20px)", position: "sticky", top: 0, zIndex: 10, display: "flex", alignItems: "center", gap: 12 }}>
        <a href="/" style={{ color: "#4E5B52", textDecoration: "none", fontSize: 14.5, display: "flex", alignItems: "center", gap: 4 }}><ArrowLeft size={15.5}/> Beranda</a>
        <span style={{ color: "#c8bfaa" }}>|</span>
        <div>
          <div style={{ fontWeight: 800, fontSize: 16.5, color: "#1a2e1f", display: "flex", alignItems: "center", gap: 8 }}><CalendarDays size={19.5} /> Kalender Kegiatan</div>
        </div>
      </header>

      <div style={{ maxWidth: 900, margin: "0 auto", padding: "clamp(16px, 4vw, 20px) clamp(12px, 3vw, 16px)" }}>
        <div className="kalender-grid" style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}>
          <style>{`@media (max-width: 640px){.kalender-grid{grid-template-columns:1fr !important}}`}</style>

          {/* Kalender */}
          <div>
            <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1px solid rgba(45,90,64,0.1)", boxShadow: "0 1px 6px rgba(0,0,0,0.04)", marginBottom: 16 }}>
              {/* Nav bulan */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
                <button onClick={() => { if (viewMonth === 0) { setViewMonth(11); setViewYear(y => y - 1); } else setViewMonth(m => m - 1); }}
                  style={{ background: "none", border: "1px solid rgba(45,90,64,0.2)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", color: "#2d5a40", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronLeft size={17.5}/></button>
                <div style={{ fontWeight: 800, fontSize: 17.5, color: "#1a2e1f" }}>{BULAN[viewMonth]} {viewYear}</div>
                <button onClick={() => { if (viewMonth === 11) { setViewMonth(0); setViewYear(y => y + 1); } else setViewMonth(m => m + 1); }}
                  style={{ background: "none", border: "1px solid rgba(45,90,64,0.2)", borderRadius: 8, padding: "6px 12px", cursor: "pointer", color: "#2d5a40", display: "flex", alignItems: "center", justifyContent: "center" }}><ChevronRight size={17.5}/></button>
              </div>
              {/* Grid hari */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2, marginBottom: 6 }}>
                {HARI.map(h => <div key={h} style={{ textAlign: "center", fontSize: 12.5, fontWeight: 700, color: "#a8b5a9", padding: "4px 0" }}>{h}</div>)}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(7,1fr)", gap: 2 }}>
                {cells.map((day, i) => {
                  if (!day) return <div key={i}/>;
                  const kgs = kegiatanOnDate(day);
                  const isToday = day === now.getDate() && viewMonth === now.getMonth() && viewYear === now.getFullYear();
                  return (
                    <div key={i} onClick={() => kgs.length > 0 && setSelected(kgs[0].id)}
                      style={{
                        aspectRatio: "1", display: "flex", flexDirection: "column",
                        alignItems: "center", justifyContent: "center", borderRadius: 10,
                        cursor: kgs.length > 0 ? "pointer" : "default",
                        background: isToday ? "#2d5a40" : kgs.length > 0 ? "rgba(45,90,64,0.08)" : "transparent",
                        border: kgs.length > 0 && !isToday ? "1.5px solid rgba(45,90,64,0.2)" : "1.5px solid transparent",
                        position: "relative",
                      }}>
                      <span style={{ fontSize: 14.5, fontWeight: isToday ? 800 : 400, color: isToday ? "white" : "#1a2e1f" }}>{day}</span>
                      {kgs.length > 0 && (
                        <div style={{ display: "flex", gap: 2, marginTop: 2 }}>
                          {kgs.slice(0, 3).map(k => (
                            <div key={k.id} style={{ width: 5, height: 5, borderRadius: "50%", background: isToday ? "rgba(255,255,255,0.7)" : (KAT_COLOR[k.kategori] || "#2d5a40") }}/>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {Object.entries(KAT_COLOR).map(([k, c]) => (
                <button key={k} onClick={() => setFilterKat(filterKat === k ? "semua" : k)}
                  style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 10px", borderRadius: 20, border: `1.5px solid ${filterKat === k ? c : "rgba(0,0,0,0.1)"}`, background: filterKat === k ? c + "15" : "white", cursor: "pointer", fontSize: 12.5, color: filterKat === k ? c : "#4E5B52", fontWeight: 500 }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: c }}/>
                  {k.charAt(0).toUpperCase() + k.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* List kegiatan */}
          <div>
            {selectedKegiatan && (
              <div style={{ background: "#2d5a40", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", marginBottom: 14, color: "white" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <div style={{ fontSize: 12.5, opacity: 0.7, marginBottom: 4, textTransform: "uppercase", letterSpacing: "0.06em" }}>{selectedKegiatan.kategori}</div>
                    <div style={{ fontWeight: 800, fontSize: 17.5, marginBottom: 6 }}>{selectedKegiatan.judul}</div>
                    <div style={{ fontSize: 14.5, opacity: 0.8, lineHeight: 1.5 }}>{selectedKegiatan.deskripsi}</div>
                    {daftarFoto(selectedKegiatan).length > 0 && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                        {daftarFoto(selectedKegiatan).map((url, i) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img key={i} src={url} alt={`Foto ${selectedKegiatan.judul}`} loading="lazy" style={{ width: daftarFoto(selectedKegiatan).length === 1 ? "100%" : 120, maxWidth: "100%", height: daftarFoto(selectedKegiatan).length === 1 ? "auto" : 90, objectFit: "cover", borderRadius: 10 }} />
                        ))}
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 10, fontSize: 13.5, opacity: 0.8 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}><CalendarDays size={15.5} /> {new Date(selectedKegiatan.tanggal).toLocaleDateString("id-ID", { day: "numeric", month: "long" })}</div>
                      {selectedKegiatan.jam_mulai && <div style={{ display: "flex", alignItems: "center", gap: 6 }}><Clock size={15.5} /> {selectedKegiatan.jam_mulai}</div>}
                      {selectedKegiatan.lokasi && <div style={{ display: "flex", alignItems: "center", gap: 6 }}><MapPin size={15.5} /> {selectedKegiatan.lokasi}</div>}
                    </div>
                  </div>
                  <button onClick={() => setSelected(null)} style={{ background: "rgba(255,255,255,0.2)", border: "none", borderRadius: 8, padding: "4px 8px", color: "white", cursor: "pointer", fontSize: 14.5 }}>X</button>
                </div>
              </div>
            )}

            <h3 style={{ margin: "0 0 12px", color: "#1a2e1f", fontSize: 15.5, fontWeight: 700 }}>
              Agenda {BULAN[viewMonth]} {viewYear}
              <span style={{ fontSize: 13.5, color: "#7a9a7e", fontWeight: 400, marginLeft: 8 }}>({filtered.length} kegiatan)</span>
            </h3>

            {filtered.length === 0 ? (
              <div role="status" style={{ background: "white", borderRadius: 16, padding: "clamp(24px, 5vw, 40px)", textAlign: "center", border: "1px solid rgba(45,90,64,0.1)", color: "#4E5B52", lineHeight: 1.6 }}>
                {statusData === "memuat"
                  ? "Memuat agenda dari server…"
                  : statusData === "gagal"
                    ? "Agenda gagal dimuat dari server. Coba muat ulang halaman ini sebentar lagi."
                    : kegiatan.length === 0
                      ? "Belum ada agenda kegiatan yang tercatat."
                      : "Belum ada kegiatan pada bulan ini."}
              </div>
            ) : filtered.map(k => {
              const color = KAT_COLOR[k.kategori] || "#2d5a40";
              const tgl = new Date(k.tanggal);
              return (
                <div key={k.id} onClick={() => setSelected(k.id)}
                  style={{ background: "white", borderRadius: 14, padding: "clamp(12px, 3vw, 14px) clamp(14px, 4vw, 16px)", marginBottom: 10, border: `1.5px solid ${selected === k.id ? color : "rgba(45,90,64,0.1)"}`, cursor: "pointer", boxShadow: "0 1px 6px rgba(0,0,0,0.04)", display: "flex", gap: 14 }}>
                  <div style={{ background: color + "15", border: `1px solid ${color}30`, borderRadius: 10, padding: "8px 10px", textAlign: "center", minWidth: 44, flexShrink: 0 }}>
                    <div style={{ fontSize: 19.5, fontWeight: 900, color, lineHeight: 1 }}>{tgl.getDate()}</div>
                    <div style={{ fontSize: 10.5, color, textTransform: "uppercase", fontWeight: 600 }}>{BULAN[tgl.getMonth()].slice(0, 3)}</div>
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, fontSize: 15.5, color: "#1a2e1f", marginBottom: 3 }}>{k.judul}</div>
                    <div style={{ fontSize: 13.5, color: "#4E5B52", lineHeight: 1.4, marginBottom: 4 }}>{k.deskripsi?.slice(0, 80)}{k.deskripsi?.length > 80 ? "..." : ""}</div>
                    <div style={{ display: "flex", gap: 12, fontSize: 12.5, color: "#a8b5a9" }}>
                      {k.jam_mulai && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Clock size={13.5} /> {k.jam_mulai}</span>}
                      {k.lokasi && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={13.5} /> {k.lokasi}</span>}
                    </div>
                  </div>
                  {daftarFoto(k)[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={daftarFoto(k)[0]} alt={`Foto ${k.judul}`} loading="lazy" style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", flexShrink: 0 }} />
                  ) : (
                    <div style={{ width: 8, borderRadius: 4, background: color, flexShrink: 0 }}/>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <SelipanInfo topik="kalender" judul="Berita terkait" />
      </div>
    </div>
  );
}
