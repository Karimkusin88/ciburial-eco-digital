"use client";
import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, RefreshCw } from "@/components/ui/IkonTangan";

// Laporan warga lewat /api/pengaduan (server). Daftar publik tidak
// pernah memuat nama/nomor WA pelapor; yang tampil judul, isi, status,
// dan tanggapan admin kampung.
interface Pengaduan {
  id: string;
  kode_lacak: string;
  kategori: string;
  judul: string;
  deskripsi?: string | null;
  status: string;
  tampil_publik?: boolean;
  tanggapan?: string | null;
  created_at: string;
}

const KATEGORI: { nilai: string; label: string }[] = [
  { nilai: "infrastruktur", label: "Jalan & bangunan" },
  { nilai: "kebersihan", label: "Sampah & kebersihan" },
  { nilai: "keamanan", label: "Keamanan" },
  { nilai: "sosial", label: "Sosial" },
  { nilai: "aspirasi", label: "Usulan" },
  { nilai: "lainnya", label: "Lainnya" },
];
const LABEL_KATEGORI: Record<string, string> = Object.fromEntries(
  KATEGORI.map((k) => [k.nilai, k.label])
);
const STATUS: Record<string, { label: string; kelas: string }> = {
  masuk: { label: "Baru masuk", kelas: "chip-peringatan" },
  diproses: { label: "Sedang ditangani", kelas: "chip-info" },
  selesai: { label: "Selesai", kelas: "chip-sukses" },
  ditolak: { label: "Tidak diteruskan", kelas: "chip-bahaya" },
};

const formKosong = { nama_pelapor: "", no_wa_pelapor: "", kategori: "infrastruktur", judul: "", deskripsi: "" };

const gayaInput: React.CSSProperties = {
  width: "100%", minHeight: 44, padding: "10px 14px", borderRadius: 12,
  border: "1px solid var(--warna-garis)", fontSize: 14,
  background: "var(--warna-permukaan)", color: "var(--warna-teks)",
  outline: "none", boxSizing: "border-box", fontFamily: "inherit",
};
const gayaLabel: React.CSSProperties = {
  fontSize: 13, fontWeight: 700, color: "var(--warna-teks-lembut)",
  display: "block", marginBottom: 6,
};
const gayaKartu: React.CSSProperties = {
  background: "var(--warna-permukaan)", borderRadius: "var(--radius-kartu)",
  border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)",
};

export default function PengaduanPage() {
  const [form, setForm] = useState(formKosong);
  const [list, setList] = useState<Pengaduan[]>([]);
  const [masihAda, setMasihAda] = useState(false);
  const [offsetBerikutnya, setOffsetBerikutnya] = useState(0);
  const [memuatDaftar, setMemuatDaftar] = useState(false);
  const [mengirim, setMengirim] = useState(false);
  const [kodeTerkirim, setKodeTerkirim] = useState("");
  const [gagalKirim, setGagalKirim] = useState("");
  const [gagalMuat, setGagalMuat] = useState(false);
  const [tab, setTab] = useState<"form" | "list">("form");
  const [terbuka, setTerbuka] = useState<Set<string>>(new Set());
  const [kodeCari, setKodeCari] = useState("");
  const [hasilLacak, setHasilLacak] = useState<Pengaduan | null>(null);
  const [pesanLacak, setPesanLacak] = useState("");
  const [melacak, setMelacak] = useState(false);

  const ambilDaftar = useCallback(async (offset: number, ganti: boolean) => {
    setMemuatDaftar(true);
    try {
      const res = await fetch(`/api/pengaduan?offset=${offset}`, { cache: "no-store" });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.ok) throw new Error("gagal");
      setGagalMuat(false);
      setList((lama) => (ganti ? j.laporan : [...lama, ...j.laporan]));
      setMasihAda(Boolean(j.masihAda));
      setOffsetBerikutnya(j.offsetBerikutnya ?? offset + 20);
    } catch {
      if (ganti) setGagalMuat(true);
    }
    setMemuatDaftar(false);
  }, []);

  useEffect(() => { ambilDaftar(0, true); }, [ambilDaftar]);

  async function kirim() {
    if (!form.judul.trim() || !form.deskripsi.trim()) {
      setGagalKirim("Judul dan isi laporan wajib diisi dulu.");
      return;
    }
    setMengirim(true);
    setGagalKirim("");
    try {
      const res = await fetch("/api/pengaduan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.ok) {
        setGagalKirim(j?.error ?? "Laporan gagal terkirim. Periksa sambungan internetmu, lalu tekan Kirim Laporan lagi. Isianmu masih tersimpan di formulir ini.");
        setMengirim(false);
        return;
      }
      setKodeTerkirim(j.kode_lacak ?? "");
      ambilDaftar(0, true);
    } catch {
      setGagalKirim("Laporan gagal terkirim. Periksa sambungan internetmu, lalu tekan Kirim Laporan lagi. Isianmu masih tersimpan di formulir ini.");
    }
    setMengirim(false);
  }

  async function lacak() {
    if (!kodeCari.trim()) { setPesanLacak("Tulis dulu kode lacaknya, mis. CBR-1A2B3C4D."); return; }
    setMelacak(true);
    setPesanLacak("");
    setHasilLacak(null);
    try {
      const res = await fetch(`/api/pengaduan?kode=${encodeURIComponent(kodeCari.trim())}`, { cache: "no-store" });
      const j = await res.json().catch(() => null);
      if (!res.ok || !j?.ok) setPesanLacak(j?.error ?? "Laporan tidak ditemukan. Periksa lagi kodenya.");
      else setHasilLacak(j.laporan);
    } catch {
      setPesanLacak("Gagal memeriksa kode. Periksa sambungan internetmu, lalu coba lagi.");
    }
    setMelacak(false);
  }

  function kartuLaporan(p: Pengaduan) {
    // Laporan sendiri yang belum lolos moderasi: labelnya jujur menunggu
    // admin, bukan "Baru masuk" seolah sudah tayang.
    const status = p.tampil_publik === false
      ? { label: "Menunggu moderasi admin", kelas: "chip-peringatan" }
      : STATUS[p.status] ?? { label: p.status, kelas: "chip-info" };
    const isi = p.deskripsi?.trim() ?? "";
    const panjang = isi.length > 180;
    const tampilPenuh = terbuka.has(p.id);
    return (
      <article key={p.id} style={{ ...gayaKartu, padding: "clamp(14px, 3vw, 18px)" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10 }}>
          <h3 style={{ margin: 0, fontSize: 15, color: "var(--warna-teks)", lineHeight: 1.4 }}>{p.judul}</h3>
          <span className={`chip-status ${status.kelas}`} style={{ flexShrink: 0 }}>{status.label}</span>
        </div>
        <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", margin: "6px 0 8px" }}>
          {LABEL_KATEGORI[p.kategori] ?? p.kategori} ·{" "}
          {new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })} ·{" "}
          Kode {p.kode_lacak}
        </div>
        {isi && (
          <p style={{ margin: 0, fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>
            {panjang && !tampilPenuh ? isi.slice(0, 180) + "…" : isi}
          </p>
        )}
        {panjang && (
          <button
            onClick={() => setTerbuka((lama) => {
              const baru = new Set(lama);
              if (baru.has(p.id)) baru.delete(p.id); else baru.add(p.id);
              return baru;
            })}
            style={{ minHeight: 44, padding: "0 4px", background: "none", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 700, color: "var(--warna-aksi)" }}
          >
            {tampilPenuh ? "Tutup" : "Baca selengkapnya"}
          </button>
        )}
        {p.tanggapan?.trim() && (
          <div style={{ marginTop: 10, background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", borderRadius: 12, padding: "10px 12px" }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "var(--warna-sukses)", marginBottom: 4 }}>Tanggapan admin kampung</div>
            <p style={{ margin: 0, fontSize: 14, color: "var(--warna-teks)", lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{p.tanggapan}</p>
          </div>
        )}
      </article>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--warna-latar)" }}>
      <header style={{
        background: "var(--warna-latar)", borderBottom: "1px solid var(--warna-garis)",
        padding: "10px clamp(16px, 4vw, 20px)", position: "sticky", top: 0, zIndex: 10,
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <a href="/" style={{ color: "var(--warna-teks-lembut)", textDecoration: "none", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, minHeight: 44 }}>
            <ArrowLeft size={15} /> Beranda
          </a>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "var(--warna-utama)" }}>Pengaduan &amp; Usulan Warga</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 6 }}>
          {([["form", "Buat laporan"], ["list", "Laporan warga"]] as const).map(([nilai, label]) => (
            <button key={nilai} onClick={() => setTab(nilai)} style={{
              minHeight: 44, padding: "6px 16px", borderRadius: 999, fontSize: 13, fontWeight: 700,
              border: "1px solid var(--warna-garis)", cursor: "pointer",
              background: tab === nilai ? "var(--warna-utama-pekat)" : "var(--warna-permukaan)",
              color: tab === nilai ? "#FAF7F1" : "var(--warna-teks-lembut)",
            }}>{label}</button>
          ))}
        </div>
      </header>

      <div style={{ maxWidth: 700, margin: "0 auto", padding: "clamp(16px, 4vw, 24px) clamp(12px, 3vw, 16px) 48px" }}>
        {tab === "form" && (
          kodeTerkirim ? (
            <div style={{ ...gayaKartu, padding: "clamp(24px, 5vw, 36px)", textAlign: "center" }}>
              <h2 style={{ color: "var(--warna-utama)", margin: "0 0 8px", fontSize: 20 }}>Laporanmu sudah masuk</h2>
              <p style={{ color: "var(--warna-teks-lembut)", margin: "0 0 18px", lineHeight: 1.6 }}>
                Admin kampung akan membacanya dulu; laporan yang layak baru tayang di daftar
                publik. Simpan kode ini untuk melihat perkembangannya di tab Laporan warga —
                tidak perlu menulis nama di daftar publik.
              </p>
              <div style={{
                display: "inline-block", fontSize: 22, fontWeight: 800, letterSpacing: "0.06em",
                color: "var(--warna-utama)", background: "var(--warna-permukaan-lembut)",
                border: "1px dashed var(--warna-aksen)", borderRadius: 12, padding: "12px 22px", marginBottom: 22,
              }}>{kodeTerkirim}</div>
              <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                <button onClick={() => { setKodeTerkirim(""); setForm(formKosong); }}
                  style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "1px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-teks)", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                  Buat laporan lain
                </button>
                <button onClick={() => setTab("list")}
                  style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "none", background: "var(--warna-aksi)", color: "#FFFDF8", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>
                  Lihat laporan warga
                </button>
              </div>
            </div>
          ) : (
            <div style={{ ...gayaKartu, padding: "clamp(16px, 4vw, 24px)" }}>
              <h2 style={{ margin: "0 0 6px", color: "var(--warna-utama)", fontSize: 18 }}>Ada yang perlu diperbaiki di kampung?</h2>
              <p style={{ margin: "0 0 20px", color: "var(--warna-teks-lembut)", fontSize: 14, lineHeight: 1.6 }}>
                Lampu jalan mati, jalan berlubang, sampah menumpuk, atau usulan untuk kampung —
                tulis di sini. Laporan dibaca admin dulu sebelum tayang di daftar publik.
                Nama dan nomor WhatsApp boleh dikosongkan; kalau diisi, hanya admin
                kampung yang melihatnya, tidak tampil di daftar publik.
              </p>

              <div style={{ marginBottom: 16 }}>
                <span style={gayaLabel}>Soal apa laporan ini?</span>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {KATEGORI.map((k) => (
                    <button key={k.nilai} onClick={() => setForm({ ...form, kategori: k.nilai })}
                      aria-pressed={form.kategori === k.nilai}
                      style={{
                        minHeight: 44, padding: "7px 14px", borderRadius: 999, fontSize: 13, fontWeight: 600,
                        border: "1px solid var(--warna-garis)", cursor: "pointer",
                        background: form.kategori === k.nilai ? "var(--warna-utama-pekat)" : "var(--warna-permukaan)",
                        color: form.kategori === k.nilai ? "#FAF7F1" : "var(--warna-teks-lembut)",
                      }}>
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={gayaLabel} htmlFor="pg-judul">Judul laporan</label>
                <input id="pg-judul" style={gayaInput} maxLength={120}
                  placeholder="Contoh: Lampu jalan dekat masjid mati"
                  value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} />
              </div>

              <div style={{ marginBottom: 14 }}>
                <label style={gayaLabel} htmlFor="pg-isi">Ceritakan masalahnya</label>
                <textarea id="pg-isi" style={{ ...gayaInput, resize: "vertical", lineHeight: 1.6 }} rows={5} maxLength={2000}
                  placeholder="Di mana letaknya, sejak kapan, dan seberapa mengganggu. Contoh: sudah tiga malam lampu di gang RT 02 mati, jalan gelap kalau pulang pengajian."
                  value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} />
                <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", textAlign: "right", marginTop: 4 }}>
                  {form.deskripsi.length}/2000 huruf
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 20 }}>
                <div>
                  <label style={gayaLabel} htmlFor="pg-nama">Nama (boleh kosong)</label>
                  <input id="pg-nama" style={gayaInput} maxLength={80} autoComplete="name"
                    placeholder="Nama kamu, atau kosongkan"
                    value={form.nama_pelapor} onChange={(e) => setForm({ ...form, nama_pelapor: e.target.value })} />
                </div>
                <div>
                  <label style={gayaLabel} htmlFor="pg-wa">Nomor WhatsApp (boleh kosong)</label>
                  <input id="pg-wa" style={gayaInput} maxLength={20} inputMode="tel" autoComplete="tel"
                    placeholder="Supaya admin bisa menghubungimu"
                    value={form.no_wa_pelapor} onChange={(e) => setForm({ ...form, no_wa_pelapor: e.target.value })} />
                </div>
              </div>

              {gagalKirim && (
                <div role="alert" style={{ background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", borderRadius: 12, padding: "12px 16px", marginBottom: 14, fontSize: 14, lineHeight: 1.55 }}>
                  {gagalKirim}
                </div>
              )}
              <button onClick={kirim} disabled={mengirim}
                style={{
                  width: "100%", minHeight: 48, background: "var(--warna-aksi)", color: "#FFFDF8",
                  border: "none", borderRadius: 12, fontSize: 15, fontWeight: 700,
                  cursor: mengirim ? "wait" : "pointer", opacity: mengirim ? 0.7 : 1,
                }}>
                {mengirim ? "Mengirim…" : gagalKirim ? "Coba kirim lagi" : "Kirim laporan"}
              </button>
            </div>
          )
        )}

        {tab === "list" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ ...gayaKartu, padding: "clamp(14px, 3vw, 18px)" }}>
              <label style={gayaLabel} htmlFor="pg-kode">Sudah pernah melapor? Masukkan kode lacakmu</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <input id="pg-kode" style={{ ...gayaInput, flex: "1 1 180px", width: "auto", textTransform: "uppercase" }}
                  placeholder="Contoh: CBR-1A2B3C4D" maxLength={16}
                  value={kodeCari} onChange={(e) => setKodeCari(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") lacak(); }} />
                <button onClick={lacak} disabled={melacak}
                  style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "none", background: "var(--warna-aksi)", color: "#FFFDF8", fontSize: 14, fontWeight: 700, cursor: melacak ? "wait" : "pointer" }}>
                  {melacak ? "Memeriksa…" : "Lihat status"}
                </button>
              </div>
              {pesanLacak && <p role="alert" style={{ margin: "10px 0 0", fontSize: 14, color: "var(--warna-bahaya)", lineHeight: 1.55 }}>{pesanLacak}</p>}
            </div>

            {hasilLacak && kartuLaporan(hasilLacak)}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginTop: 6 }}>
              <h2 style={{ margin: 0, fontSize: 16, color: "var(--warna-utama)" }}>Laporan terbaru warga</h2>
              <button onClick={() => ambilDaftar(0, true)} disabled={memuatDaftar}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 999, border: "1px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-teks-lembut)", fontSize: 13, fontWeight: 700, cursor: memuatDaftar ? "wait" : "pointer", display: "flex", alignItems: "center", gap: 6 }}>
                <RefreshCw size={14} /> {memuatDaftar ? "Memuat…" : "Muat ulang"}
              </button>
            </div>
            <p style={{ margin: 0, fontSize: 13, color: "var(--warna-teks-samar)", lineHeight: 1.55 }}>
              Hanya laporan yang sudah dibaca dan disetujui admin kampung yang tayang di sini.
              Nama pelapor tidak ditampilkan. Tanggapan admin kampung tampil di bawah laporan yang sudah dijawab.
            </p>

            {gagalMuat ? (
              <div role="alert" style={{ ...gayaKartu, textAlign: "center", padding: "clamp(24px, 5vw, 36px)" }}>
                <p style={{ margin: "0 0 14px", color: "var(--warna-bahaya)" }}>Daftar laporan gagal dimuat.</p>
                <button onClick={() => ambilDaftar(0, true)} style={{ minHeight: 44, padding: "0 20px", borderRadius: 12, border: "none", background: "var(--warna-aksi)", color: "#FFFDF8", fontWeight: 700, cursor: "pointer" }}>Coba muat lagi</button>
              </div>
            ) : list.length === 0 ? (
              <div style={{ ...gayaKartu, textAlign: "center", padding: "clamp(24px, 5vw, 36px)", color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                {memuatDaftar ? "Memuat laporan…" : "Belum ada laporan yang tayang. Kalau ada yang perlu diperbaiki di kampung, laporan pertamamu bisa mulai dari tab Buat laporan."}
              </div>
            ) : (
              <>
                {list.map(kartuLaporan)}
                {masihAda && (
                  <button onClick={() => ambilDaftar(offsetBerikutnya, false)} disabled={memuatDaftar}
                    style={{ minHeight: 48, borderRadius: 12, border: "1px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-teks)", fontSize: 14, fontWeight: 700, cursor: memuatDaftar ? "wait" : "pointer" }}>
                    {memuatDaftar ? "Memuat…" : "Muat laporan yang lebih lama"}
                  </button>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
