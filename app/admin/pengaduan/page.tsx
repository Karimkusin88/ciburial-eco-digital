"use client";
// Kelola + moderasi pengaduan warga. Laporan baru TIDAK langsung tayang:
// admin membaca di sini lalu menekan "Tayangkan" untuk yang layak
// (tampil_publik), atau membiarkannya tertahan. Data lewat
// /api/admin/data (server, sesi admin); nama dan nomor WA pelapor hanya
// tampil di sini, tidak di halaman publik.
import { useCallback, useEffect, useState } from "react";
import "../admin-styles-heroic.css";
import { supabase } from "@/lib/admin-supabase";

interface Pengaduan {
  id: string;
  nama_pelapor?: string | null;
  no_wa_pelapor?: string | null;
  kategori: string;
  judul: string;
  deskripsi: string;
  status: string;
  tampil_publik?: boolean | null;
  tanggapan?: string | null;
  created_at: string;
}

const STATUS = [
  { v: "semua", label: "Semua" },
  { v: "menunggu", label: "Menunggu moderasi" },
  { v: "masuk", label: "Baru masuk" },
  { v: "diproses", label: "Sedang diproses" },
  { v: "selesai", label: "Selesai" },
  { v: "ditolak", label: "Ditolak" },
];
const STATUS_WARNA: Record<string, string> = {
  masuk: "#b8943f", diproses: "#1C3A2B", selesai: "#2d5a40", ditolak: "#8b0000",
};
const STATUS_LABEL: Record<string, string> = {
  masuk: "Baru masuk", diproses: "Sedang diproses", selesai: "Selesai", ditolak: "Ditolak",
};

export default function AdminPengaduanPage() {
  const [list, setList] = useState<Pengaduan[]>([]);
  const [loading, setLoading] = useState(true);
  const [gagal, setGagal] = useState("");
  const [filter, setFilter] = useState("semua");
  const [cari, setCari] = useState("");
  const [menyimpan, setMenyimpan] = useState<string | null>(null);
  const [draftTanggapan, setDraftTanggapan] = useState<Record<string, string>>({});
  const [menyimpanTanggapan, setMenyimpanTanggapan] = useState<string | null>(null);
  const [kolomTanggapanAda, setKolomTanggapanAda] = useState<boolean | null>(null);
  const [kolomModerasiAda, setKolomModerasiAda] = useState<boolean | null>(null);
  const [memoderasi, setMemoderasi] = useState<string | null>(null);
  const [pesan, setPesan] = useState("");

  const ambil = useCallback(async () => {
    setLoading(true);
    // Kolom tanggapan mungkin belum dibuat di basis data. Coba dengan kolom
    // itu dulu; bila gagal, ulangi tanpa kolomnya supaya halaman tetap jalan.
    let hasil = await supabase
      .from("pengaduan")
      .select("id,nama_pelapor,no_wa_pelapor,kategori,judul,deskripsi,status,tampil_publik,tanggapan,created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (!hasil.error) { setKolomTanggapanAda(true); setKolomModerasiAda(true); }
    if (hasil.error) {
      // Kolom tampil_publik belum ada (SQL moderasi belum jalan): turun
      // bertahap supaya halaman tetap jalan dan admin diberi tahu.
      const tanpaModerasi = await supabase
        .from("pengaduan")
        .select("id,nama_pelapor,no_wa_pelapor,kategori,judul,deskripsi,status,tanggapan,created_at")
        .order("created_at", { ascending: false })
        .limit(500);
      if (!tanpaModerasi.error) {
        setKolomTanggapanAda(true); setKolomModerasiAda(false); hasil = tanpaModerasi;
      } else {
        const tanpa = await supabase
          .from("pengaduan")
          .select("id,nama_pelapor,no_wa_pelapor,kategori,judul,deskripsi,status,created_at")
          .order("created_at", { ascending: false })
          .limit(500);
        if (!tanpa.error) { setKolomTanggapanAda(false); setKolomModerasiAda(false); hasil = tanpa; }
      }
    }
    if (hasil.error) setGagal("Gagal memuat pengaduan. Coba muat ulang halaman ini.");
    else { setGagal(""); setList(hasil.data || []); }
    setLoading(false);
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  async function ubahStatus(p: Pengaduan, status: string) {
    if (status === p.status) return;
    setMenyimpan(p.id);
    const { error } = await supabase.from("pengaduan").update({ status }).eq("id", p.id);
    setMenyimpan(null);
    if (error) { setGagal("Gagal mengubah status. Coba lagi sebentar lagi."); return; }
    setGagal("");
    setList((lama) => lama.map((x) => (x.id === p.id ? { ...x, status } : x)));
  }

  async function ubahTayang(p: Pengaduan, tayang: boolean) {
    setMemoderasi(p.id);
    const { error } = await supabase.from("pengaduan").update({ tampil_publik: tayang }).eq("id", p.id);
    setMemoderasi(null);
    if (error) {
      setKolomModerasiAda(false);
      setGagal("Gagal mengubah tayangan — kolom moderasi tampaknya belum ada di basis data. Jalankan SQL yang tertera di atas, lalu coba lagi.");
      return;
    }
    setGagal("");
    setPesan(tayang
      ? "Laporan ditayangkan di daftar publik (tanpa nama pelapor)."
      : "Laporan disembunyikan dari daftar publik. Isinya tetap tersimpan di admin.");
    setList((lama) => lama.map((x) => (x.id === p.id ? { ...x, tampil_publik: tayang } : x)));
  }

  async function simpanTanggapan(p: Pengaduan) {
    const isi = (draftTanggapan[p.id] ?? p.tanggapan ?? "").trim();
    setMenyimpanTanggapan(p.id);
    const { error } = await supabase.from("pengaduan").update({ tanggapan: isi || null }).eq("id", p.id);
    setMenyimpanTanggapan(null);
    if (error) {
      // Jujur, draft dipertahankan. Penyebab tersering: kolom belum dibuat.
      setKolomTanggapanAda(false);
      setGagal("Tanggapan gagal disimpan — kolom tanggapan tampaknya belum ada di basis data. Jalankan SQL yang tertera di atas, lalu coba lagi. Tulisanmu masih ada di kotak tanggapan.");
      return;
    }
    setGagal("");
    setPesan(p.tampil_publik
      ? "Tanggapan tersimpan dan tampil di daftar pengaduan publik (tanpa nama pelapor)."
      : "Tanggapan tersimpan. Laporan ini belum tayang, jadi tanggapan ikut tampil setelah laporan ditayangkan.");
    setList((lama) => lama.map((x) => (x.id === p.id ? { ...x, tanggapan: isi || null } : x)));
  }

  function eksporCsv() {
    const sel = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const baris = [
      ["Tanggal", "Kategori", "Judul", "Isi laporan", "Status", "Tayang publik", "Nama pelapor", "No. WhatsApp pelapor", "Tanggapan admin"].map(sel).join(";"),
      ...tampil.map((p) => [
        new Date(p.created_at).toLocaleDateString("id-ID"),
        p.kategori, p.judul, p.deskripsi,
        STATUS_LABEL[p.status] || p.status,
        p.tampil_publik ? "Tayang" : "Belum tayang",
        p.nama_pelapor || "Anonim", p.no_wa_pelapor || "", p.tanggapan || "",
      ].map(sel).join(";")),
    ];
    const blob = new Blob(["\ufeff" + baris.join("\r\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pengaduan-ciburial-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tampil = list.filter((p) => {
    if (filter === "menunggu" && p.tampil_publik) return false;
    if (filter !== "semua" && filter !== "menunggu" && p.status !== filter) return false;
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return [p.judul, p.deskripsi, p.kategori, p.nama_pelapor || ""]
      .join(" ").toLowerCase().includes(q);
  });

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px 48px" }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#1a2e1f", margin: "0 0 4px" }}>📢 Pengaduan Warga</h1>
        <p style={{ color: "#4E5B52", fontSize: 14, margin: "0 0 20px" }}>
          Laporan baru tidak langsung tayang. Baca dulu di sini, lalu tayangkan yang layak;
          yang berisi fitnah atau nomor orang lain biar tertahan. Nama pelapor hanya terlihat di halaman admin ini.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {STATUS.map((s) => {
            const jumlah = s.v === "semua" ? list.length
              : s.v === "menunggu" ? list.filter((p) => !p.tampil_publik).length
              : list.filter((p) => p.status === s.v).length;
            return (
              <button key={s.v} onClick={() => setFilter(s.v)} style={{
                minHeight: 44, padding: "0 16px", borderRadius: 999, cursor: "pointer",
                border: `2px solid ${filter === s.v ? "#2d5a40" : "rgba(45,90,64,0.2)"}`,
                background: filter === s.v ? "#2d5a40" : "white",
                color: filter === s.v ? "white" : "#33503d", fontWeight: 700, fontSize: 13,
              }}>{s.label} ({jumlah})</button>
            );
          })}
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          <button onClick={eksporCsv} disabled={tampil.length === 0} style={{
            minHeight: 44, padding: "0 16px", borderRadius: 999, cursor: tampil.length ? "pointer" : "not-allowed",
            border: "2px solid rgba(45,90,64,0.25)", background: "white", color: "#33503d", fontWeight: 700, fontSize: 13,
            opacity: tampil.length ? 1 : 0.5,
          }}>Unduh CSV ({tampil.length} laporan tampil)</button>
        </div>

        <input
          type="search" value={cari} onChange={(e) => setCari(e.target.value)}
          placeholder="Cari judul, isi laporan, kategori, atau nama pelapor…"
          aria-label="Cari pengaduan"
          style={{ width: "100%", minHeight: 44, padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(45,90,64,0.25)", marginBottom: 18, boxSizing: "border-box" }}
        />

        {kolomModerasiAda === false && (
          <div role="alert" style={{ background: "#fdf6e3", border: "1px solid #e3cf8f", color: "#6b5510", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 14, lineHeight: 1.6 }}>
            Kolom <strong>tampil_publik</strong> belum ada di basis data, jadi moderasi belum aktif dan laporan masih tayang seperti sebelumnya.
            Jalankan sekali <code style={{ background: "rgba(0,0,0,0.06)", padding: "2px 6px", borderRadius: 6 }}>supabase/pengaduan-moderasi.sql</code> di SQL Editor Supabase,
            lalu muat ulang halaman ini.
          </div>
        )}
        {kolomTanggapanAda === false && (
          <div role="alert" style={{ background: "#fdf6e3", border: "1px solid #e3cf8f", color: "#6b5510", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 14, lineHeight: 1.6 }}>
            Kolom <strong>tanggapan</strong> belum ada di basis data, jadi tanggapan admin belum bisa disimpan/ditampilkan ke warga.
            Jalankan sekali di SQL Editor Supabase:{" "}
            <code style={{ background: "rgba(0,0,0,0.06)", padding: "2px 6px", borderRadius: 6 }}>alter table pengaduan add column if not exists tanggapan text;</code>{" "}
            lalu muat ulang halaman ini.
          </div>
        )}
        {pesan && (
          <div role="status" style={{ background: "#eef6f0", border: "1px solid #b9d8c2", color: "#2d5a40", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 14 }}>
            {pesan}
          </div>
        )}
        {gagal && (
          <div role="alert" style={{ background: "#fdf0f0", border: "1px solid #e5b4b4", color: "#8b2020", borderRadius: 12, padding: "12px 16px", marginBottom: 16, fontSize: 14 }}>
            {gagal}
          </div>
        )}
        {loading && <p style={{ color: "#7a9a7e", textAlign: "center", padding: 32 }}>Memuat pengaduan…</p>}
        {!loading && tampil.length === 0 && (
          <p style={{ color: "#7a9a7e", textAlign: "center", padding: 32 }}>
            {list.length === 0 ? "Belum ada pengaduan masuk." : "Tidak ada pengaduan yang cocok dengan pencarian ini."}
          </p>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {tampil.map((p) => (
            <article key={p.id} className="card-heroic" style={{ padding: 20 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: "rgba(45,90,64,0.1)", color: "#2d5a40", textTransform: "capitalize" }}>
                  {p.kategori}
                </span>
                <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: `${STATUS_WARNA[p.status] || "#4E5B52"}18`, color: STATUS_WARNA[p.status] || "#4E5B52" }}>
                  {STATUS_LABEL[p.status] || p.status}
                </span>
                <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: p.tampil_publik ? "rgba(45,90,64,0.12)" : "rgba(184,148,63,0.18)", color: p.tampil_publik ? "#2d5a40" : "#8a6d1f" }}>
                  {p.tampil_publik ? "Tayang publik" : "Belum tayang"}
                </span>
                <span style={{ fontSize: 12, color: "#93a596" }}>
                  {new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </div>
              <h2 style={{ fontSize: 17, fontWeight: 800, color: "#1a2e1f", margin: "0 0 6px" }}>{p.judul}</h2>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: "#41544a", margin: "0 0 12px", whiteSpace: "pre-wrap" }}>{p.deskripsi}</p>
              <div style={{ fontSize: 13, color: "#4E5B52", marginBottom: 14 }}>
                Pelapor: <strong>{p.nama_pelapor?.trim() ? p.nama_pelapor : "Anonim"}</strong>
                {p.no_wa_pelapor?.trim() && (
                  <> · <a href={`https://wa.me/${p.no_wa_pelapor.replace(/[^0-9]/g, "").replace(/^0/, "62")}`} target="_blank" rel="noreferrer" style={{ color: "#2d5a40", fontWeight: 700 }}>Balas lewat WhatsApp</a></>
                )}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
                {p.tampil_publik ? (
                  <button onClick={() => ubahTayang(p, false)} disabled={memoderasi === p.id || kolomModerasiAda === false}
                    style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, border: "1px solid rgba(139,32,32,0.35)", background: "white", color: "#8b2020", fontWeight: 700, fontSize: 14, cursor: kolomModerasiAda === false ? "not-allowed" : "pointer", opacity: kolomModerasiAda === false ? 0.5 : 1 }}>
                    {memoderasi === p.id ? "Menyimpan…" : "Sembunyikan dari publik"}
                  </button>
                ) : (
                  <button onClick={() => ubahTayang(p, true)} disabled={memoderasi === p.id || kolomModerasiAda === false}
                    style={{ minHeight: 44, padding: "0 18px", borderRadius: 12, border: "none", background: kolomModerasiAda === false ? "#b9c4ba" : "#2d5a40", color: "white", fontWeight: 700, fontSize: 14, cursor: kolomModerasiAda === false ? "not-allowed" : "pointer" }}>
                    {memoderasi === p.id ? "Menyimpan…" : kolomModerasiAda === false ? "Belum bisa tayang (SQL belum jalan)" : "Tayangkan ke publik"}
                  </button>
                )}
              </div>
              <label style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", fontSize: 13, fontWeight: 700, color: "#33503d" }}>
                Status:
                <select
                  value={p.status} disabled={menyimpan === p.id}
                  onChange={(e) => ubahStatus(p, e.target.value)}
                  style={{ minHeight: 44, padding: "0 12px", borderRadius: 10, border: "1px solid rgba(45,90,64,0.3)", fontWeight: 700 }}
                >
                  <option value="masuk">Baru masuk</option>
                  <option value="diproses">Sedang diproses</option>
                  <option value="selesai">Selesai</option>
                  <option value="ditolak">Ditolak</option>
                </select>
                {menyimpan === p.id && <span style={{ color: "#7a9a7e" }}>Menyimpan…</span>}
              </label>
              <div style={{ marginTop: 16 }}>
                <label htmlFor={`tanggapan-${p.id}`} style={{ display: "block", fontSize: 13, fontWeight: 700, color: "#33503d", marginBottom: 6 }}>
                  Tanggapan untuk warga <span style={{ fontWeight: 400, color: "#7a9a7e" }}>(tampil di daftar publik setelah laporan ditayangkan, tanpa nama pelapor)</span>
                </label>
                <textarea
                  id={`tanggapan-${p.id}`} rows={3}
                  value={draftTanggapan[p.id] ?? p.tanggapan ?? ""}
                  onChange={(e) => setDraftTanggapan((d) => ({ ...d, [p.id]: e.target.value }))}
                  placeholder="Contoh: Terima kasih laporannya. Lampu jalan akan diperbaiki minggu ini oleh tim kampung."
                  style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(45,90,64,0.25)", boxSizing: "border-box", fontFamily: "inherit", fontSize: 14, resize: "vertical" }}
                />
                <button
                  onClick={() => simpanTanggapan(p)}
                  disabled={menyimpanTanggapan === p.id || kolomTanggapanAda === false}
                  style={{
                    marginTop: 8, minHeight: 44, padding: "0 20px", borderRadius: 12, border: "none",
                    background: kolomTanggapanAda === false ? "#b9c4ba" : "#2d5a40", color: "white",
                    fontWeight: 700, fontSize: 14,
                    cursor: kolomTanggapanAda === false ? "not-allowed" : "pointer",
                  }}
                >
                  {menyimpanTanggapan === p.id ? "Menyimpan…" : kolomTanggapanAda === false ? "Belum bisa disimpan (kolom belum ada)" : "Simpan Tanggapan"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
