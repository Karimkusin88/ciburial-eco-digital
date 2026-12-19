"use client";
import { useState, useEffect } from "react";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";

interface Kegiatan {
  id: string;
  judul: string;
  deskripsi: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai?: string;
  lokasi: string;
  kategori: string;
  foto?: string;
  foto_url?: string;
}

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

const KAT_COLOR: Record<string, string> = {
  keagamaan: "#b8943f",
  kemasyarakatan: "#2d5a40",
  kesehatan: "#1C3A2B",
  pendidikan: "#1C3A2B",
  lingkungan: "#2d7a40",
  olahraga: "#8b0000",
  lainnya: "#4E5B52",
};

export default function KalenderPage() {
  const [kegiatan, setKegiatan] = useState<Kegiatan[]>([]);
  const [loading, setLoading] = useState(true);
  const [now] = useState(new Date());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [filterKat, setFilterKat] = useState("semua");

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    judul: "",
    deskripsi: "",
    tanggal: "",
    jam_mulai: "",
    jam_selesai: "",
    lokasi: "",
    kategori: "kemasyarakatan" as string,
    foto: "",
  });

  async function fetchData() {
    if (!isSupabaseReady()) return;
    setLoading(true);
    const { data, error } = await supabase
      .from("kegiatan")
      .select("*")
      .order("tanggal", { ascending: true });
    if (error) console.error(error);
    else setKegiatan(data || []);
    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  async function handleSave() {
    if (!isSupabaseReady()) return;
    if (!form.judul.trim()) { alert("Judul kegiatan wajib diisi."); return; }
    if (!form.tanggal || Number.isNaN(Date.parse(form.tanggal))) { alert("Tanggal kegiatan belum benar."); return; }
    if (form.jam_mulai && form.jam_selesai && form.jam_selesai < form.jam_mulai) { alert("Jam selesai tidak boleh sebelum jam mulai."); return; }

    const payload = { ...form, judul: form.judul.trim() };

    const { error } = editingId
      ? await supabase.from("kegiatan").update(payload).eq("id", editingId)
      : await supabase.from("kegiatan").insert([payload]);
    if (error) {
      // Form JANGAN ditutup/dibuang saat gagal — isian admin tetap utuh.
      alert("Gagal menyimpan kegiatan. Isianmu tidak hilang, coba lagi sebentar lagi.");
      return;
    }

    setShowModal(false);
    setEditingId(null);
    setForm({
      judul: "",
      deskripsi: "",
      tanggal: "",
      jam_mulai: "",
      jam_selesai: "",
      lokasi: "",
      kategori: "kemasyarakatan",
      foto: "",
    });
    fetchData();
  }

  async function handleDelete(id: string) {
    if (!confirm("Hapus kegiatan ini? Kegiatan yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("kegiatan").delete().eq("id", id);
    if (error) alert("Gagal menghapus kegiatan. Coba lagi sebentar lagi.");
    else fetchData();
  }

  function openModal(kegiatanEdit?: Kegiatan) {
    if (kegiatanEdit) {
      setEditingId(kegiatanEdit.id);
      setForm({
        judul: kegiatanEdit.judul,
        deskripsi: kegiatanEdit.deskripsi || "",
        tanggal: kegiatanEdit.tanggal,
        jam_mulai: kegiatanEdit.jam_mulai || "",
        jam_selesai: kegiatanEdit.jam_selesai || "",
        lokasi: kegiatanEdit.lokasi || "",
        kategori: kegiatanEdit.kategori,
        foto: kegiatanEdit.foto || kegiatanEdit.foto_url || "",
      });
    } else {
      setEditingId(null);
      setForm({
        judul: "",
        deskripsi: "",
        tanggal: "",
        jam_mulai: "",
        jam_selesai: "",
        lokasi: "",
        kategori: "kemasyarakatan",
        foto: "",
      });
    }
    setShowModal(true);
  }

  const filtered = kegiatan
    .filter((k) => {
      const d = new Date(k.tanggal + "T00:00:00");
      return d.getMonth() === viewMonth && d.getFullYear() === viewYear && (filterKat === "semua" || k.kategori === filterKat);
    })
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
          <h1 style={{ fontSize: 29.5, fontWeight: 800, color: "#1a2e1f" }}>Kalender Kegiatan</h1>
          <button onClick={() => openModal()} style={{ background: "#2d5a40", color: "white", border: "none", borderRadius: 12, padding: "12px 24px", fontWeight: 600, cursor: "pointer" }}>
            + Tambah Kegiatan
          </button>
        </div>

        {loading && <p style={{ textAlign: "center", color: "#7a9a7e" }}>Memuat kegiatan…</p>}

        {/* Navigasi bulan + saring kategori */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button aria-label="Bulan sebelumnya" onClick={() => { const d = new Date(viewYear, viewMonth - 1, 1); setViewMonth(d.getMonth()); setViewYear(d.getFullYear()); }}
              style={{ minWidth: 44, minHeight: 44, borderRadius: 10, border: "1px solid rgba(45,90,64,0.25)", background: "white", cursor: "pointer", fontWeight: 800 }}>←</button>
            <strong style={{ fontSize: 17.5, color: "#1a2e1f", minWidth: 140, textAlign: "center" }}>{BULAN[viewMonth]} {viewYear}</strong>
            <button aria-label="Bulan berikutnya" onClick={() => { const d = new Date(viewYear, viewMonth + 1, 1); setViewMonth(d.getMonth()); setViewYear(d.getFullYear()); }}
              style={{ minWidth: 44, minHeight: 44, borderRadius: 10, border: "1px solid rgba(45,90,64,0.25)", background: "white", cursor: "pointer", fontWeight: 800 }}>→</button>
          </div>
          <span style={{ fontSize: 14.5, color: "#4E5B52" }}>{filtered.length} kegiatan bulan ini</span>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 20 }}>
          {Object.entries(KAT_COLOR).map(([kat, warna]) => (
            <button key={kat} onClick={() => setFilterKat(filterKat === kat ? "semua" : kat)} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 44, padding: "0 14px", borderRadius: 9999, border: `2px solid ${filterKat === kat ? warna : "rgba(0,0,0,0.1)"}`, background: filterKat === kat ? warna + "15" : "white", color: filterKat === kat ? warna : "#4E5B52", fontSize: 13.5, fontWeight: 600, cursor: "pointer" }}>
              <span style={{ width: 9, height: 9, borderRadius: "50%", background: warna }} />
              {kat.charAt(0).toUpperCase() + kat.slice(1)}
            </button>
          ))}
        </div>

        {/* Daftar kegiatan urut tanggal */}
        {!loading && filtered.length === 0 && (
          <p style={{ textAlign: "center", color: "#7a9a7e", padding: 32 }}>
            Belum ada kegiatan pada {BULAN[viewMonth]} {viewYear}{filterKat !== "semua" ? ` untuk kategori ${filterKat}` : ""}.
          </p>
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {filtered.map((k) => (
            <article key={k.id} className="card-heroic" style={{ padding: 18, display: "flex", gap: 16, flexWrap: "wrap" }}>
              <div style={{ textAlign: "center", minWidth: 58, background: "rgba(45,90,64,0.07)", borderRadius: 12, padding: "10px 6px", height: "fit-content" }}>
                <div style={{ fontSize: 23.5, fontWeight: 900, color: "#1a2e1f", lineHeight: 1 }}>{new Date(k.tanggal + "T00:00:00").getDate()}</div>
                <div style={{ fontSize: 12.5, fontWeight: 700, color: "#7a9a7e" }}>{HARI[new Date(k.tanggal + "T00:00:00").getDay()]}</div>
              </div>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginBottom: 4 }}>
                  <h2 style={{ fontSize: 17.5, fontWeight: 800, color: "#1a2e1f", margin: 0 }}>{k.judul}</h2>
                  <span style={{ fontSize: 12.5, fontWeight: 800, padding: "3px 9px", borderRadius: 999, background: `${KAT_COLOR[k.kategori] || "#4E5B52"}18`, color: KAT_COLOR[k.kategori] || "#4E5B52", textTransform: "capitalize" }}>{k.kategori}</span>
                </div>
                <div style={{ fontSize: 14.5, color: "#4E5B52", marginBottom: 4 }}>
                  {new Date(k.tanggal + "T00:00:00").toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                  {k.jam_mulai ? ` · ${k.jam_mulai.slice(0, 5)}${k.jam_selesai ? `–${k.jam_selesai.slice(0, 5)}` : ""}` : ""}
                  {k.lokasi ? ` · 📍 ${k.lokasi}` : ""}
                </div>
                {k.deskripsi && <p style={{ fontSize: 15.5, color: "#41544a", lineHeight: 1.6, margin: 0 }}>{k.deskripsi}</p>}
              </div>
              <div style={{ display: "flex", gap: 8, height: "fit-content" }}>
                <button onClick={() => openModal(k)} style={{ minHeight: 44, padding: "0 16px", borderRadius: 10, border: "1px solid rgba(45,90,64,0.3)", background: "white", color: "#2d5a40", fontWeight: 700, cursor: "pointer" }}>Ubah</button>
                <button onClick={() => handleDelete(k.id)} style={{ minHeight: 44, padding: "0 16px", borderRadius: 10, border: "1px solid rgba(139,32,32,0.3)", background: "white", color: "#8b2020", fontWeight: 700, cursor: "pointer" }}>Hapus</button>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* MODAL FULL DENGAN UPLOAD FOTO */}
      {showModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div style={{ background: "white", borderRadius: 20, width: "100%", maxWidth: 520, padding: 28, maxHeight: "90vh", overflowY: "auto" }}>
            <h2 style={{ margin: 0, fontSize: 23.5, fontWeight: 800 }}>{editingId ? "Ubah Kegiatan" : "Tambah Kegiatan Baru"}</h2>

            <div style={{ marginTop: 24, display: "flex", flexDirection: "column", gap: 16 }}>
              <input type="text" placeholder="Judul kegiatan" value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }} />

              <textarea placeholder="Deskripsi" value={form.deskripsi} onChange={(e) => setForm({ ...form, deskripsi: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd", minHeight: 100 }} />

              <input type="date" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }} />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <input type="time" value={form.jam_mulai} onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }} />
                <input type="time" value={form.jam_selesai} onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }} />
              </div>

              <input type="text" placeholder="Lokasi" value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }} />

              <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} style={{ padding: 14, borderRadius: 10, border: "1px solid #ddd" }}>
                {Object.keys(KAT_COLOR).map((k) => <option key={k} value={k}>{k.charAt(0).toUpperCase() + k.slice(1)}</option>)}
              </select>

              {/* UPLOAD FOTO SUPABASE */}
              <div>
                <label style={{ display: "block", fontSize: 14.5, color: "#555", marginBottom: 6 }}>Foto Kegiatan (Maks 20)</label>
                <input type="file" accept="image/*" multiple onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  if (!files.length) return;
                  
                  const existingFotos = form.foto ? form.foto.split(',').filter(Boolean) : [];
                  if (existingFotos.length + files.length > 20) {
                     alert("Total maksimal foto adalah 20!");
                     return;
                  }

                  const newUrls = [];
                  for (const file of files) {
                    const fileExt = file.name.split('.').pop();
                    const fileName = `kegiatan-${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
                    const { error } = await supabase.storage.from('kegiatan-foto').upload(fileName, file, { upsert: true });
                    if (error) {
                      alert("Foto " + file.name + " gagal diunggah. Coba lagi.");
                      continue;
                    }
                    const { data: urlData } = supabase.storage.from('kegiatan-foto').getPublicUrl(fileName);
                    newUrls.push(urlData.publicUrl);
                  }
                  
                  const updatedFotos = [...existingFotos, ...newUrls].join(',');
                  setForm({ ...form, foto: updatedFotos });
                  if (newUrls.length > 0) alert(`✅ ${newUrls.length} foto berhasil diunggah!`);
                  e.target.value = ''; // Reset input so same files can be selected again
                }} style={{ padding: 10, border: "1px solid #ddd", borderRadius: 10, width: "100%" }} />

                {form.foto && (
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                    {form.foto.split(',').filter(Boolean).map((url, i) => (
                      <div key={i} style={{ position: "relative" }}>
                        <img src={url} alt={`Preview ${i+1}`} style={{ width: 80, height: 80, borderRadius: 8, objectFit: "cover", boxShadow: "0 2px 4px rgba(0,0,0,0.1)" }} />
                        <button onClick={(e) => {
                          e.preventDefault();
                          const arr = form.foto.split(',').filter(Boolean);
                          arr.splice(i, 1);
                          setForm({ ...form, foto: arr.join(',') });
                        }} style={{ position: "absolute", top: -6, right: -6, background: "#C4533A", color: "white", borderRadius: "50%", width: 20, height: 20, fontSize: 15.5, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>&times;</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div style={{ marginTop: 28, display: "flex", gap: 12 }}>
              <button onClick={() => { setShowModal(false); setEditingId(null); }} style={{ flex: 1, padding: 14, borderRadius: 12, border: "1px solid #ddd", background: "white" }}>Batal</button>
              <button onClick={handleSave} className="btn-heroic">Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}