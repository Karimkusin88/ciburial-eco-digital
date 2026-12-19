"use client";
import { useState, useEffect } from "react";
import { Landmark, Home, User, HandHeart, Zap, FileText, Coins, Building, Monitor, Wheat } from "@/components/ui/IkonTangan";
import Image from "next/image";
import { supabase, isSupabaseReady } from "@/lib/supabase";

// ─── STRUKTUR ORGANISASI ─────────────────────────────────────────────────
const dwnPelindung = [
  { role: "Tokoh Agama", name: "— Hasil Musyawarah —", icon: <Landmark size={21.5} />, foto: "/uploads/pengurus/dewan/tokoh-agama.jpg" },
  { role: "Kepala Kewilayahan", name: "Bpk. Enang (Ketua RW)", icon: <Home size={21.5} />, foto: "/uploads/pengurus/dewan/kepala-kewilayahan.jpg" },
  { role: "Koordinator RT 01", name: "Sarip Hidayat", icon: <User size={21.5} />, foto: "/uploads/pengurus/dewan/rt01.jpg" },
  { role: "Koordinator RT 02", name: "Oneng", icon: <User size={21.5} />, foto: "/uploads/pengurus/dewan/rt02.jpg" },
  { role: "Koordinator RT 03", name: "Mumun", icon: <User size={21.5} />, foto: "/uploads/pengurus/dewan/rt03.jpg" },
];
const dwnPengawas = [
  { role: "Pengawas Dana", name: "Bpk. Pupu Apipudin", icon: <HandHeart size={21.5} />, foto: "/uploads/pengurus/dewan/kas-dkm.jpg" },
];
const timEksekutif = [
  { role: "Ketua Pelaksana", name: "— Hasil Voting —", icon: <Zap size={21.5} />, foto: "/uploads/pengurus/tim-eksekutif/ketua-pm.jpg" },
  { role: "Sekretaris", name: "— Hasil Voting —", icon: <FileText size={21.5} />, foto: "/uploads/pengurus/tim-eksekutif/sekretaris.jpg" },
  { role: "Bendahara", name: "— Hasil Voting —", icon: <Coins size={21.5} />, foto: "/uploads/pengurus/tim-eksekutif/bendahara.jpg" },
];
const divisi = [
  {
    icon: <HandHeart size={21.5} />, nama: "Keagamaan dan dana sosial", full: "Pengajian, santunan, dan tanggap bencana", tugas: "Pengajian, PHBI, tanggap bencana, & santunan",
    ketua: { nama: "— Hasil Voting —" }, wakil: { nama: "— Hasil Voting —" }
  },
  {
    icon: <Building size={21.5} />, nama: "Bangunan dan lingkungan kampung", full: "Balai warga, lampu jalan, dan saluran air", tugas: "Balai warga, lampu jalan, saluran air, dan aset kampung",
    ketua: { nama: "— Hasil Voting —" }, wakil: { nama: "— Hasil Voting —" }
  },
  {
    icon: <Wheat size={21.5} />, nama: "Pertanian dan usaha warga", full: "Kebun warga, bank sampah, dan lapak jualan", tugas: "Kebun warga, bank sampah, dan lapak jualan warga",
    ketua: { nama: "— Hasil Voting —" }, wakil: { nama: "— Hasil Voting —" }
  },
  {
    icon: <Monitor size={21.5} />, nama: "Website dan publikasi", full: "Website kampung, internet warga, dan laporan dana", tugas: "Website kampung, internet warga, dan laporan dana",
    ketua: { nama: "— Hasil Voting —" }, wakil: { nama: "— Hasil Voting —" }
  },
];

export default function TentangPage() {
  const [pengurusDb, setPengurusDb] = useState<any[]>([]);

  useEffect(() => {
    if (!isSupabaseReady()) return;
    (async () => {
      try {
        const pgRes = await supabase.from("pengurus_desa").select("id,kategori,jabatan,nama,foto,urutan,created_at").order("urutan", { ascending: true });
        if (pgRes.data && pgRes.data.length > 0) {
          setPengurusDb(pgRes.data);
        }
      } catch (e) {
        // Abaikan jika tabel belum ada
      }
    })();
  }, []);

  return (
    <main style={{ minHeight: "100dvh", background: "var(--warna-latar)", paddingBottom: "clamp(30px, 6vw, 60px)" }}>
      {/* HEADER PAGE */}
      <header style={{ background: "var(--warna-utama-pekat)", padding: "clamp(40px,6vw,60px) 20px clamp(40px, 8vw, 80px)", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.05, backgroundImage: "radial-gradient(circle at 2px 2px, rgba(255,255,255,1) 1px, transparent 0)", backgroundSize: "24px 24px" }} />
        <div style={{ position: "relative", zIndex: 1 }}>
          <h1 className="fnt" style={{ fontSize: "calc(clamp(32px, 5vw, 48px) + 1.5px)", fontWeight: 300, color: "var(--warna-permukaan)", letterSpacing: "-.02em", marginBottom: 12 }}>Tentang Kampung Ciburial</h1>
        </div>
      </header>

      {/* VISI MISI - HEROIC */}
      <section className="sec visi-section" style={{ padding: "clamp(40px,8vw,100px) clamp(16px,4vw,32px)", background: "var(--warna-latar)" }}>
        <div className="visi-wrap" style={{ maxWidth: 1320, margin: "0 auto", display: "flex", flexWrap: "wrap", gap: "clamp(20px, 4vw, 64px)", alignItems: "flex-start" }}>
          <div className="visi-left" style={{ flex: "1 1 280px", minWidth: 240 }}>
            <div className="dl" />
            <h2 className="fnt" style={{ fontSize: "calc(clamp(24px,4vw,48px) + 1.5px)", fontWeight: 300, color: "var(--warna-utama)", lineHeight: 1.1, letterSpacing: "-.03em", marginBottom: "clamp(12px, 3vw, 20px)" }}>Yang kami kerjakan<br />di kampung</h2>
            <p style={{ fontSize: "calc(clamp(11px, 2.8vw, 14px) + 1.5px)", lineHeight: 1.7, color: "var(--warna-tanah)", marginBottom: "clamp(16px, 4vw, 24px)", fontWeight: 500 }}>
              Ciburial Eco Digital adalah program digital Karang Taruna Ciburial. Di masjid ada kegiatan. Anak-anak punya tempat belajar. Warga yang jualan dibantu lewat marketplace. Urusan uangnya dibuka di Transparansi.
            </p>
            <a href="/proposal" style={{ display: "inline-flex", alignItems: "center", gap: 6, minHeight: 44, fontSize: "calc(clamp(11px, 2.8vw, 13px) + 1.5px)", fontWeight: 600, color: "var(--warna-aksi)", textDecoration: "none", padding: "clamp(8px, 2vw, 10px) clamp(12px, 3vw, 16px)", borderRadius: 8, background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", transition: "all .3s ease", cursor: "pointer" }}
              onMouseEnter={e => {
                (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan-lembut)";
                (e.currentTarget as HTMLElement).style.transform = "translateX(4px)";
              }}
              onMouseLeave={e => {
                (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan)";
                (e.currentTarget as HTMLElement).style.transform = "translateX(0)";
              }}>
              Lihat rencana & anggaran kampung <span style={{ fontSize: 15.5 }}>→</span>
            </a>
          </div>
          <div className="visi-cards" style={{ flex: 1, minWidth: 240, display: "flex", flexDirection: "column", gap: "clamp(8px, 2vw, 14px)" }}>
            {[
              { icon: "", t: "Masjid Al Husain pusat ibadah, Balai Warga pusat kegiatan", d: "Masjid Al Husain tempat warga beribadah dan mengaji. Kegiatan warga, kepemudaan, dan urusan sosial berjalan di Balai Warga. Kegiatan dan kabarnya dicatat di website ini." },
              { icon: "", t: "Ruang Belajar dan perpustakaan kampung", d: "Ruang belajar dan perpustakaan kampung: komputer, buku, dan video pelajaran untuk anak dan pemuda Ciburial." },
              { icon: "", t: "Jualan warga dan bank sampah", d: "Ada hasil kebun dan barang warga yang bisa dibeli di marketplace. Sampah yang masih bernilai ditimbang di bank sampah." },
              { icon: "", t: "Uang kampung dicatat terbuka", d: "Uang yang masuk dicatat di sini. Yang keluar juga. Kalau ada yang mau ngecek, tinggal buka." },
            ].map((v, i) => (
              <div key={i} className={`rv ch d${i + 1} visi-card`}
                style={{ padding: "clamp(14px, 3.5vw, 24px) clamp(16px, 4vw, 28px)", background: "var(--warna-permukaan)", borderRadius: "clamp(10px, 2.5vw, 16px)", border: "1px solid var(--warna-garis)", display: "flex", gap: "clamp(10px, 2.5vw, 18px)", alignItems: "flex-start", transition: "all .35s cubic-bezier(.22,1,.36,1)", cursor: "pointer" }}
                onMouseEnter={e => {
                  (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan)";
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-6px)";
                  (e.currentTarget as HTMLElement).style.boxShadow = "var(--bayangan-angkat)";
                  (e.currentTarget as HTMLElement).style.borderColor = "var(--warna-utama-lembut)";
                }}
                onMouseLeave={e => {
                  (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan)";
                  (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                  (e.currentTarget as HTMLElement).style.boxShadow = "0 0 0 transparent";
                  (e.currentTarget as HTMLElement).style.borderColor = "rgba(46,125,79,.15)";
                }}
              >
                <span style={{ fontSize: "calc(clamp(20px, 5vw, 28px) + 1.5px)" }}>{v.icon}</span>
                <div>
                  <div style={{ fontSize: "calc(clamp(12px, 3.2vw, 16px) + 1.5px)", fontWeight: 700, color: "var(--warna-utama)", marginBottom: "clamp(4px, 1vw, 6px)" }}>{v.t}</div>
                  <div style={{ fontSize: "calc(clamp(10px, 2.8vw, 13px) + 1.5px)", lineHeight: 1.6, color: "var(--warna-tanah)", fontWeight: 500 }}>{v.d}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PAGUYUBAN + DIVISI */}
      <section className="sec" style={{ padding: "clamp(48px,8vw,104px) clamp(16px,4vw,32px)", background: "var(--warna-latar)" }}>
        <div style={{ maxWidth: 1320, margin: "0 auto" }}>
          <div style={{ textAlign: "center", marginBottom: 60 }}>
            <div className="dl dlc" />
            <h2 className="fnt" style={{ fontSize: "calc(clamp(30px,5vw,54px) + 1.5px)", fontWeight: 300, color: "var(--warna-utama-pekat)", letterSpacing: "-.02em" }}>Struktur Kepengurusan</h2>
            <p style={{ color: "var(--warna-teks-lembut)", fontSize: 15.5, marginTop: 10 }}>Diurus warga sendiri, dipilih dan diawasi bersama. Nama yang masih kosong menunggu hasil musyawarah dan pemilihan warga.</p>
          </div>

          {/* Dewan Pelindung */}
          <div style={{ marginBottom: 40 }}>
            <div style={{ fontSize: "calc(clamp(10px, 2.5vw, 13px) + 1.5px)", fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-aksen)", marginBottom: 16, textAlign: "center" }}>A. Dewan Pelindung & Penasihat</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(10px, 2.5vw, 32px)", justifyContent: "center" }} className="pengurus-grid">
              {(pengurusDb.filter(p => p.kategori === 'pelindung').length > 0 ? pengurusDb.filter(p => p.kategori === 'pelindung') : dwnPelindung.map((p, i) => ({ ...p, jabatan: p.role, nama: p.name, id: `p-${i}` }))).map((item: any, i) => (
                <div key={item.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: "clamp(30px, 8vw, 50px)", position: 'relative', width: "clamp(100px, 28vw, 220px)", minWidth: 100 }}>
                  <div style={{ width: "clamp(60px, 18vw, 140px)", height: "clamp(60px, 18vw, 140px)", borderRadius: "clamp(14px, 4vw, 28px)", padding: 3, background: "var(--warna-permukaan)", border: `2px solid var(--warna-aksen)`, zIndex: 2, position: "relative", marginBottom: "clamp(-24px, -6vw, -40px)", boxShadow: "var(--bayangan-kartu)", overflow: "hidden" }}>
                    {item.foto ? (
                      <Image src={item.foto} alt={item.nama} width={200} height={200} style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", objectFit: "cover" }} />
                    ) : (
                      <div style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", background: "var(--warna-utama-pekat)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "calc(clamp(24px, 6vw, 44px) + 1.5px)" }}></div>
                    )}
                  </div>
                  <div style={{ background: "var(--warna-tanah)", padding: "clamp(36px, 10vw, 64px) clamp(8px, 2vw, 16px) clamp(14px, 4vw, 24px)", borderRadius: "clamp(10px, 2.5vw, 16px) clamp(10px, 2.5vw, 16px) clamp(14px, 3.5vw, 24px) clamp(14px, 3.5vw, 24px)", width: "100%", textAlign: "center", borderTop: "none", boxShadow: "var(--bayangan-kartu)" }}>
                    <div style={{ fontSize: "calc(clamp(10px, 2.8vw, 15px) + 1.5px)", fontWeight: 800, color: "white", marginBottom: 4, textShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>{item.nama}</div>
                    <div style={{ fontSize: "calc(clamp(7px, 2vw, 10px) + 1.5px)", fontWeight: 700, color: "rgba(255,255,255,0.9)", textTransform: "uppercase", letterSpacing: ".06em" }}>{item.jabatan}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* DKM + Tim Eksekutif */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 40, marginBottom: 40 }}>
            {/* Pengawas Dana */}
            <div>
              <div style={{ fontSize: "calc(clamp(10px, 2.5vw, 13px) + 1.5px)", fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-aksi-terang)", marginBottom: 16, textAlign: "center" }}>B. Pengawas Dana</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(10px, 2.5vw, 32px)", justifyContent: "center", maxWidth: 800, margin: "0 auto" }} className="pengurus-grid">
                {(pengurusDb.filter(p => p.kategori === 'pengawas').length > 0 ? pengurusDb.filter(p => p.kategori === 'pengawas') : dwnPengawas.map((p, i) => ({ ...p, jabatan: p.role, nama: p.name, id: `w-${i}` }))).map((item: any, i) => (
                  <div key={item.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: "clamp(24px, 6vw, 40px)", position: 'relative', width: "clamp(100px, 28vw, 220px)", minWidth: 100 }}>
                    <div style={{ width: "clamp(60px, 18vw, 140px)", height: "clamp(60px, 18vw, 140px)", borderRadius: "clamp(14px, 4vw, 28px)", padding: 3, background: "var(--warna-permukaan)", border: `2px solid var(--warna-aksi)`, zIndex: 2, position: "relative", marginBottom: "clamp(-24px, -6vw, -40px)", boxShadow: "var(--bayangan-kartu)", overflow: "hidden" }}>
                      {item.foto ? (
                        <Image src={item.foto} alt={item.nama} width={200} height={200} style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", background: "var(--warna-utama-pekat)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "calc(clamp(24px, 6vw, 44px) + 1.5px)" }}></div>
                      )}
                    </div>
                    <div style={{ background: "var(--warna-utama-pekat)", padding: "clamp(36px, 10vw, 64px) clamp(8px, 2vw, 16px) clamp(14px, 4vw, 24px)", borderRadius: "clamp(10px, 2.5vw, 16px) clamp(10px, 2.5vw, 16px) clamp(14px, 3.5vw, 24px) clamp(14px, 3.5vw, 24px)", width: "100%", textAlign: "center", borderTop: "none", boxShadow: "var(--bayangan-kartu)" }}>
                      <div style={{ fontSize: "calc(clamp(10px, 2.8vw, 15px) + 1.5px)", fontWeight: 800, color: "white", marginBottom: 4, textShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>{item.nama}</div>
                      <div style={{ fontSize: "calc(clamp(7px, 2vw, 10px) + 1.5px)", fontWeight: 700, color: "rgba(255,255,255,0.8)", textTransform: "uppercase", letterSpacing: ".06em" }}>{item.jabatan}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tim Eksekutif */}
            <div>
              <div style={{ fontSize: "calc(clamp(10px, 2.5vw, 13px) + 1.5px)", fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-aksen)", marginBottom: 16, textAlign: "center" }}>C. Tim Eksekutif Lapangan</div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "clamp(10px, 2.5vw, 32px)", justifyContent: "center" }} className="pengurus-grid">
                {(pengurusDb.filter(p => p.kategori === 'eksekutif').length > 0 ? pengurusDb.filter(p => p.kategori === 'eksekutif') : timEksekutif.map((p, i) => ({ ...p, jabatan: p.role, nama: p.name, id: `e-${i}` }))).map((item: any, i) => (
                  <div key={item.id} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: "clamp(24px, 6vw, 40px)", position: 'relative', width: "clamp(100px, 28vw, 220px)", minWidth: 100 }}>
                    <div style={{ width: "clamp(60px, 18vw, 140px)", height: "clamp(60px, 18vw, 140px)", borderRadius: "clamp(14px, 4vw, 28px)", padding: 3, background: "var(--warna-permukaan)", border: `2px solid var(--warna-aksen)`, zIndex: 2, position: "relative", marginBottom: "clamp(-24px, -6vw, -40px)", boxShadow: "var(--bayangan-kartu)", overflow: "hidden" }}>
                      {item.foto ? (
                        <Image src={item.foto} alt={item.nama} width={200} height={200} style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", objectFit: "cover" }} />
                      ) : (
                        <div style={{ width: "100%", height: "100%", borderRadius: "clamp(12px, 3.5vw, 22px)", background: "var(--warna-utama-pekat)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "calc(clamp(24px, 6vw, 44px) + 1.5px)" }}></div>
                      )}
                    </div>
                    <div style={{ background: "var(--warna-tanah)", padding: "clamp(36px, 10vw, 64px) clamp(8px, 2vw, 16px) clamp(14px, 4vw, 24px)", borderRadius: "clamp(10px, 2.5vw, 16px) clamp(10px, 2.5vw, 16px) clamp(14px, 3.5vw, 24px) clamp(14px, 3.5vw, 24px)", width: "100%", textAlign: "center", borderTop: "none", boxShadow: "var(--bayangan-kartu)" }}>
                      <div style={{ fontSize: "calc(clamp(10px, 2.8vw, 15px) + 1.5px)", fontWeight: 800, color: "white", marginBottom: 4, textShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>{item.nama}</div>
                      <div style={{ fontSize: "calc(clamp(7px, 2vw, 10px) + 1.5px)", fontWeight: 700, color: "rgba(255,255,255,0.9)", textTransform: "uppercase", letterSpacing: ".06em" }}>{item.jabatan}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 5 Divisi */}
          <div style={{ marginTop: 8 }}>
            <div style={{ fontSize: "calc(clamp(9px, 2.2vw, 11px) + 1.5px)", fontWeight: 700, letterSpacing: ".14em", textTransform: "uppercase", color: "var(--warna-aksi)", marginBottom: 16, borderBottom: "2px solid var(--warna-garis)", paddingBottom: 10 }}>D. Empat bidang kerja</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(140px,1fr))", gap: "clamp(8px, 2vw, 16px)" }} className="divisi-grid">
              {divisi.map((d, i) => (
                <div key={i} className={`div-card card-heroic d${i + 1}`} style={{ background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: "clamp(10px, 2.5vw, 16px)", padding: "clamp(14px, 3.5vw, 24px)", transition: "all .35s cubic-bezier(.22,1,.36,1)", cursor: "pointer", position: "relative", overflow: "hidden" }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan)";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(-6px)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "var(--bayangan-angkat)";
                    (e.currentTarget as HTMLElement).style.borderColor = "var(--warna-utama-lembut)";
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLElement).style.background = "var(--warna-permukaan)";
                    (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                    (e.currentTarget as HTMLElement).style.boxShadow = "0 0 0 transparent";
                    (e.currentTarget as HTMLElement).style.borderColor = "rgba(46,125,79,.15)";
                  }}
                >
                  <div style={{ fontSize: "calc(clamp(24px, 6vw, 36px) + 1.5px)", marginBottom: 10, color: "var(--warna-utama-lembut)" }}>{d.icon}</div>
                  <div style={{ fontSize: "calc(clamp(10px, 2.5vw, 13px) + 1.5px)", fontWeight: 800, color: "var(--warna-utama)", marginBottom: 3, textTransform: "uppercase", letterSpacing: ".04em" }}>{d.nama}</div>
                  <div style={{ fontSize: "calc(clamp(9px, 2.2vw, 12px) + 1.5px)", fontWeight: 600, color: "var(--warna-tanah)", marginBottom: 8, minHeight: 24, lineHeight: 1.3 }}>{d.full}</div>
                  <div style={{ fontSize: "calc(clamp(9px, 2.2vw, 12px) + 1.5px)", lineHeight: 1.5, color: "var(--warna-tanah)", marginBottom: 10, paddingBottom: 10, borderBottom: "1px solid var(--warna-garis)" }}>{d.tugas}</div>

                  {/* Ketua & Wakil (Nama saja) */}
                  <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ fontSize: "calc(clamp(8px, 2vw, 10px) + 1.5px)", fontWeight: 700, color: "var(--warna-aksi)", textTransform: "uppercase", letterSpacing: ".05em" }}> Ketua</div>
                    <div style={{ fontSize: "calc(clamp(9px, 2.2vw, 12px) + 1.5px)", fontWeight: 600, color: "var(--warna-utama)", fontStyle: (pengurusDb.find(p => p.kategori === 'divisi' && p.jabatan.includes("Ketua") && p.jabatan.includes(d.nama))?.nama || d.ketua.nama).includes("—") ? "italic" : "normal", marginBottom: 6 }}>
                      {pengurusDb.find(p => p.kategori === 'divisi' && p.jabatan.includes("Ketua") && p.jabatan.includes(d.nama))?.nama || d.ketua.nama}
                    </div>

                    <div style={{ fontSize: "calc(clamp(8px, 2vw, 10px) + 1.5px)", fontWeight: 700, color: "var(--warna-aksi)", textTransform: "uppercase", letterSpacing: ".05em" }}> Wakil</div>
                    <div style={{ fontSize: "calc(clamp(9px, 2.2vw, 12px) + 1.5px)", fontWeight: 600, color: "var(--warna-utama)", fontStyle: (pengurusDb.find(p => p.kategori === 'divisi' && p.jabatan.includes("Wakil") && p.jabatan.includes(d.nama))?.nama || d.wakil.nama).includes("—") ? "italic" : "normal" }}>
                      {pengurusDb.find(p => p.kategori === 'divisi' && p.jabatan.includes("Wakil") && p.jabatan.includes(d.nama))?.nama || d.wakil.nama}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

    </main>
  );
}
