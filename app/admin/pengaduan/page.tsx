"use client";
// Kelola pengaduan warga. Data lewat /api/admin/data (server, sesi admin);
// nama dan nomor WA pelapor hanya tampil di sini, tidak di halaman publik.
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
  created_at: string;
}

const STATUS = [
  { v: "semua", label: "Semua" },
  { v: "masuk", label: "Baru masuk" },
  { v: "diproses", label: "Sedang diproses" },
  { v: "selesai", label: "Selesai" },
];
const STATUS_WARNA: Record<string, string> = {
  masuk: "#b8943f", diproses: "#1a3a6b", selesai: "#2d5a40", ditolak: "#8b0000",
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

  const ambil = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("pengaduan")
      .select("id,nama_pelapor,no_wa_pelapor,kategori,judul,deskripsi,status,created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) setGagal("Gagal memuat pengaduan. Coba muat ulang halaman ini.");
    else { setGagal(""); setList(data || []); }
    setLoading(false);
  }, []);

  useEffect(() => { ambil(); }, [ambil]);

  async function ubahStatus(p: Pengaduan, status: string) {
    if (status === p.status) return;
    setMenyimpan(p.id);
    const { error } = await supabase.from("pengaduan").update({ status }).eq("id", p.id);
    setMenyimpan(null);
    if (error) { setGagal("Gagal mengubah status. Coba lagi sebentar lagi."); return; }
    setList((lama) => lama.map((x) => (x.id === p.id ? { ...x, status } : x)));
  }

  const tampil = list.filter((p) => {
    if (filter !== "semua" && p.status !== filter) return false;
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return [p.judul, p.deskripsi, p.kategori, p.nama_pelapor || ""]
      .join(" ").toLowerCase().includes(q);
  });

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "24px 16px 48px" }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: "#1a2e1f", margin: "0 0 4px" }}>📢 Pengaduan Warga</h1>
        <p style={{ color: "#6b7c6d", fontSize: 14, margin: "0 0 20px" }}>
          Baca laporan warga dan ubah statusnya. Nama pelapor hanya terlihat di halaman admin ini.
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 14 }}>
          {STATUS.map((s) => {
            const jumlah = s.v === "semua" ? list.length : list.filter((p) => p.status === s.v).length;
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

        <input
          type="search" value={cari} onChange={(e) => setCari(e.target.value)}
          placeholder="Cari judul, isi laporan, kategori, atau nama pelapor…"
          aria-label="Cari pengaduan"
          style={{ width: "100%", padding: "12px 14px", borderRadius: 12, border: "1px solid rgba(45,90,64,0.25)", marginBottom: 18, boxSizing: "border-box" }}
        />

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
                <span style={{ fontSize: 11, fontWeight: 800, padding: "4px 10px", borderRadius: 999, background: `${STATUS_WARNA[p.status] || "#6b7c6d"}18`, color: STATUS_WARNA[p.status] || "#6b7c6d" }}>
                  {STATUS_LABEL[p.status] || p.status}
                </span>
                <span style={{ fontSize: 12, color: "#93a596" }}>
                  {new Date(p.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                </span>
              </div>
              <h2 style={{ fontSize: 17, fontWeight: 800, color: "#1a2e1f", margin: "0 0 6px" }}>{p.judul}</h2>
              <p style={{ fontSize: 14, lineHeight: 1.65, color: "#41544a", margin: "0 0 12px", whiteSpace: "pre-wrap" }}>{p.deskripsi}</p>
              <div style={{ fontSize: 13, color: "#6b7c6d", marginBottom: 14 }}>
                Pelapor: <strong>{p.nama_pelapor?.trim() ? p.nama_pelapor : "Anonim"}</strong>
                {p.no_wa_pelapor?.trim() && (
                  <> · <a href={`https://wa.me/${p.no_wa_pelapor.replace(/[^0-9]/g, "").replace(/^0/, "62")}`} target="_blank" rel="noreferrer" style={{ color: "#2d5a40", fontWeight: 700 }}>Balas lewat WhatsApp</a></>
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
                </select>
                {menyimpan === p.id && <span style={{ color: "#7a9a7e" }}>Menyimpan…</span>}
              </label>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
