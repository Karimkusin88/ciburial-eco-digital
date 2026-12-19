"use client";
// Admin sponsor panel putih di atas footer: tambah sponsor berikutnya
// sesudah IYS Works (logo warna asli di atas, nama perusahaan kecil di bawahnya).
import { useEffect, useState } from "react";
import "../admin-styles-heroic.css";

interface Sponsor {
    id: string; nama: string; perusahaan: string; logo_url: string;
    tautan: string; urutan: number; aktif: boolean;
}

const IS: React.CSSProperties = {
    width: "100%", padding: "14px 16px", borderRadius: 14, border: "2px solid #E3DCCF",
    fontSize: 17.5, background: "white", outline: "none", boxSizing: "border-box",
    fontFamily: "inherit", color: "#16211B", fontWeight: 600,
};
const LS: React.CSSProperties = {
    fontSize: 13.5, fontWeight: 800, color: "#6E7A70", letterSpacing: ".08em",
    display: "block", marginBottom: 8, textTransform: "uppercase",
};
const KOSONG = { nama: "", perusahaan: "", logo_url: "", tautan: "", urutan: "2", aktif: true };

export default function AdminSponsorPage() {
    const [daftar, setDaftar] = useState<Sponsor[]>([]);
    const [tabelSiap, setTabelSiap] = useState(true);
    const [form, setForm] = useState(KOSONG);
    const [editId, setEditId] = useState<string | null>(null);
    const [menyimpan, setMenyimpan] = useState(false);
    const [toast, setToast] = useState({ msg: "", ok: true });

    function showToast(msg: string, ok = true) {
        setToast({ msg, ok });
        setTimeout(() => setToast({ msg: "", ok: true }), 6000);
    }

    async function muat() {
        try {
            const res = await fetch("/api/sponsor?semua=1");
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.ok) {
                setDaftar(data.sponsor ?? []);
                setTabelSiap(data.tabel_siap !== false);
            }
        } catch { /* daftar tetap apa adanya */ }
    }
    useEffect(() => { muat(); }, []);

    async function kirim(aksi: string, extra: Record<string, unknown> = {}) {
        setMenyimpan(true);
        try {
            const res = await fetch("/api/sponsor", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ aksi, ...form, urutan: Number(form.urutan) || 1, ...extra }),
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data.ok) showToast(data.error || "Sponsor gagal disimpan.", false);
            else {
                showToast(data.msg || "Sponsor tersimpan.");
                setForm(KOSONG); setEditId(null); muat();
            }
        } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
        setMenyimpan(false);
    }

    return (
        <div style={{ maxWidth: 760, margin: "0 auto", padding: "24px 16px 64px" }}>
            <h1 style={{ fontSize: 29.5, fontWeight: 800, color: "#173D29", margin: "0 0 6px" }}>Iklan &amp; Sponsor</h1>
            <p style={{ color: "#5C4A38", fontSize: 15.5, lineHeight: 1.6, margin: "0 0 20px" }}>
                Sponsor tampil di panel putih &ldquo;Didukung oleh&rdquo; di atas footer beranda.
                Iklan promo diatur di <a href="/admin?tab=iklan" style={{ color: "#178A4C", fontWeight: 800 }}>tab Iklan</a>. Logo tampil
                warna aslinya di tengah, nama perusahaan kecil di bawahnya. Sponsor pertama
                IYS Works sudah tampil; tambahkan sponsor berikutnya di sini.
            </p>

            {!tabelSiap && (
                <div style={{ background: "#FFF4E0", border: "1px solid #E8C87A", borderRadius: 14, padding: "14px 16px", fontSize: 15.5, color: "#6B4E12", marginBottom: 20, lineHeight: 1.6 }}>
                    Penyimpanan sponsor belum siap, jadi sponsor baru belum bisa disimpan.
                    Hubungi Admin Utama. IYS Works tetap tampil di beranda sebagai bawaan.
                </div>
            )}

            {toast.msg && (
                <div role="status" style={{
                    background: toast.ok ? "#E4F2E6" : "#FAE9E2",
                    border: `1px solid ${toast.ok ? "#BFE6CC" : "#F3D9CC"}`,
                    color: toast.ok ? "#0E4D2E" : "#8A3B22",
                    borderRadius: 14, padding: "12px 16px", fontSize: 15.5, fontWeight: 600, marginBottom: 20,
                }}>{toast.msg}</div>
            )}

            <div style={{ background: "white", border: "1px solid #E3DCCF", borderRadius: 18, padding: 20, display: "grid", gap: 16, marginBottom: 24 }}>
                <strong style={{ color: "#173D29" }}>{editId ? "Ubah sponsor" : "Tambah sponsor"}</strong>
                <label><span style={LS}>Nama sponsor</span>
                    <input style={IS} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} placeholder="mis. IYS Works" /></label>
                <label><span style={LS}>Nama perusahaan (kecil di bawah logo)</span>
                    <input style={IS} value={form.perusahaan} onChange={(e) => setForm({ ...form, perusahaan: e.target.value })} placeholder="mis. PT Intikarya Yasa Sejahtera" /></label>
                <label><span style={LS}>Logo (URL gambar https://)</span>
                    <input style={IS} value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} placeholder="https://…/logo.png" inputMode="url" /></label>
                <label><span style={LS}>Tautan sponsor (boleh kosong)</span>
                    <input style={IS} value={form.tautan} onChange={(e) => setForm({ ...form, tautan: e.target.value })} placeholder="https://www.iys.works" inputMode="url" /></label>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, alignItems: "end" }}>
                    <label><span style={LS}>Urutan tampil</span>
                        <input style={IS} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: e.target.value })} inputMode="numeric" /></label>
                    <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 16.5, fontWeight: 700, color: "#173D29", minHeight: 52 }}>
                        <input type="checkbox" checked={form.aktif} onChange={(e) => setForm({ ...form, aktif: e.target.checked })} style={{ width: 22, height: 22 }} />
                        Tampil di beranda
                    </label>
                </div>
                {form.logo_url && (
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, background: "#FAF7F1", borderRadius: 14, padding: 16 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={form.logo_url} alt="Pratinjau logo sponsor" style={{ height: 42, width: "auto", objectFit: "contain" }} />
                        {form.perusahaan && <span style={{ fontSize: 11, fontWeight: 600, color: "#71806F" }}>{form.perusahaan}</span>}
                    </div>
                )}
                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <button disabled={menyimpan} onClick={() => kirim(editId ? "ubah" : "tambah", editId ? { id: editId } : {})}
                        style={{ minHeight: 52, padding: "0 26px", borderRadius: 99, border: "none", background: "#178A4C", color: "white", fontSize: 16.5, fontWeight: 800, cursor: "pointer" }}>
                        {menyimpan ? "Menyimpan…" : editId ? "Simpan perubahan" : "Tambah sponsor"}
                    </button>
                    {editId && (
                        <button onClick={() => { setEditId(null); setForm(KOSONG); }}
                            style={{ minHeight: 52, padding: "0 22px", borderRadius: 99, border: "1.5px solid #E3DCCF", background: "white", color: "#173D29", fontSize: 16.5, fontWeight: 700, cursor: "pointer" }}>
                            Batal ubah
                        </button>
                    )}
                </div>
            </div>

            <strong style={{ color: "#173D29", display: "block", marginBottom: 12 }}>Sponsor tercatat ({daftar.length})</strong>
            {daftar.length === 0 ? (
                <p style={{ color: "#5C4A38", fontSize: 15.5, lineHeight: 1.6 }}>
                    Belum ada sponsor tercatat di database. IYS Works tampil sebagai bawaan sampai sponsor pertama disimpan di sini.
                </p>
            ) : daftar.map((s) => (
                <div key={s.id} style={{ background: "white", border: "1px solid #E3DCCF", borderRadius: 16, padding: 16, display: "flex", alignItems: "center", gap: 16, marginBottom: 10, flexWrap: "wrap" }}>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3, minWidth: 92 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={s.logo_url} alt={`Logo ${s.nama}`} style={{ height: 40, width: "auto", objectFit: "contain" }} />
                        {s.perusahaan && <span style={{ fontSize: 10.5, fontWeight: 600, color: "#71806F", textAlign: "center" }}>{s.perusahaan}</span>}
                    </div>
                    <div style={{ flex: 1, minWidth: 160 }}>
                        <div style={{ fontWeight: 800, color: "#173D29" }}>{s.nama}</div>
                        <div style={{ fontSize: 14.5, color: "#5C4A38" }}>
                            Urutan {s.urutan} · {s.aktif ? "Tampil" : "Disembunyikan"}{s.tautan ? ` · ${s.tautan}` : ""}
                        </div>
                    </div>
                    <button onClick={() => {
                        setEditId(s.id);
                        setForm({ nama: s.nama, perusahaan: s.perusahaan || "", logo_url: s.logo_url, tautan: s.tautan || "", urutan: String(s.urutan ?? 1), aktif: s.aktif });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                    }} style={{ minHeight: 44, padding: "0 18px", borderRadius: 99, border: "1.5px solid #E3DCCF", background: "white", fontWeight: 700, cursor: "pointer", color: "#173D29" }}>Ubah</button>
                    <button onClick={() => { if (confirm(`Hapus sponsor ${s.nama}?`)) kirim("hapus", { id: s.id }); }}
                        style={{ minHeight: 44, padding: "0 18px", borderRadius: 99, border: "1px solid #F3D9CC", background: "#FAE9E2", fontWeight: 700, cursor: "pointer", color: "#8A3B22" }}>Hapus</button>
                </div>
            ))}
        </div>
    );
}
