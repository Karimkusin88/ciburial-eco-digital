"use client";
// Tombol darurat admin: ketik kejadian (mis. kebakaran), konfirmasi
// dengan mengetik KIRIM DARURAT, lalu siaran WA Fonnte ke semua nomor
// WA data warga. Tercatat siapa mengirim dan kapan.
import { useEffect, useState } from "react";
import "../admin-styles-heroic.css";

interface Riwayat {
  id: string; kejadian: string; lokasi: string | null; dikirim_oleh: string;
  jumlah_tujuan: number; jumlah_terkirim: number; jumlah_gagal: number; created_at: string;
}

const IS: React.CSSProperties = {
  width: "100%", padding: "14px 16px", borderRadius: 14, border: "2px solid #E3DCCF",
  fontSize: 16, background: "white", outline: "none", boxSizing: "border-box",
  fontFamily: "inherit", color: "#16211B", fontWeight: 600,
};
const LS: React.CSSProperties = {
  fontSize: 12, fontWeight: 800, color: "#6E7A70", letterSpacing: ".08em",
  display: "block", marginBottom: 8, textTransform: "uppercase",
};

export default function AdminDaruratPage() {
  const [jumlahNomor, setJumlahNomor] = useState<number | null>(null);
  const [fonnteSiap, setFonnteSiap] = useState(true);
  const [logSiap, setLogSiap] = useState(true);
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  const [kejadian, setKejadian] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [tambahan, setTambahan] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [toast, setToast] = useState({ msg: "", ok: true });

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast({ msg: "", ok: true }), 6000);
  }

  async function muat() {
    try {
      const res = await fetch("/api/admin/darurat");
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok) {
        setJumlahNomor(data.jumlah_nomor);
        setFonnteSiap(!!data.fonnte_siap);
        setLogSiap(!!data.log_siap);
        setRiwayat(data.riwayat ?? []);
      }
    } catch { /* halaman tetap bisa dipakai mencoba kirim */ }
  }
  useEffect(() => { muat(); }, []);

  async function kirim() {
    if (!kejadian.trim()) return showToast("Isi kejadiannya dulu, mis. kebakaran di RT 02.", false);
    if (konfirmasi !== "KIRIM DARURAT") {
      return showToast("Ketik KIRIM DARURAT persis untuk konfirmasi, supaya tidak kepencet.", false);
    }
    if (!confirm(`Kirim siaran darurat "${kejadian.trim()}" ke ${jumlahNomor ?? "semua"} nomor WA warga sekarang?`)) return;
    setMengirim(true);
    try {
      const res = await fetch("/api/admin/darurat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kejadian: kejadian.trim(),
          lokasi: lokasi.trim(),
          pesan_tambahan: tambahan.trim(),
          konfirmasi,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) showToast(data.error || "Siaran gagal dikirim.", false);
      else {
        showToast(data.msg);
        setKejadian(""); setLokasi(""); setTambahan(""); setKonfirmasi("");
        muat();
      }
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
    setMengirim(false);
  }

  async function jalankanPengingat() {
    setMengirim(true);
    try {
      const res = await fetch("/api/pengingat-wa", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) showToast(data.error || "Pengingat gagal dijalankan.", false);
      else {
        const total = (data.ringkasan ?? []).reduce((a: number, r: any) => a + (r.terkirim || 0), 0);
        const logBelum = (data.ringkasan ?? []).some((r: any) => r.logBelumAda);
        showToast(`Pengingat hari ini selesai: ${total} WA terkirim.${logBelum ? " Tabel log belum ada, jalankan supabase/posyandu-wa.sql dulu agar pengingat terjadwal bisa terkirim." : ""}`, !logBelum);
      }
    } catch { showToast("Koneksi ke server gagal. Coba lagi.", false); }
    setMengirim(false);
  }

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      {toast.msg && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "#2E7D4F" : "#B42318", color: "white", padding: "12px 24px", borderRadius: 99, zIndex: 999, fontSize: 14, fontWeight: 700, maxWidth: "92vw", textAlign: "center" }}>
          {toast.msg}
        </div>
      )}
      <div style={{ maxWidth: 720, margin: "0 auto", padding: "28px 16px 48px" }}>
        <h1 style={{ margin: "0 0 8px", fontSize: 30, fontWeight: 900, color: "#B42318" }}>🚨 Tombol Darurat</h1>
        <p style={{ margin: "0 0 24px", color: "#4E5B52", fontSize: 15, lineHeight: 1.6, fontWeight: 600 }}>
          Ketik kejadiannya, warga langsung dapat siaran WhatsApp untuk berkumpul. Ini satu-satunya siaran massal; pengingat dan laporan layanan selalu pribadi per warga.
          Nomor diambil dari data warga{jumlahNomor !== null ? <> — saat ini <b>{jumlahNomor} nomor unik</b> siap menerima</> : ""}.
          Setiap siaran tercatat siapa yang mengirim dan kapan.
        </p>

        {!fonnteSiap && (
          <div style={{ background: "#F9ECE8", border: "2px solid #E8A294", borderRadius: 16, padding: 16, marginBottom: 20, color: "#8B2020", fontWeight: 700, fontSize: 14 }}>
            Fonnte belum terpasang (FONNTE_API_KEY kosong di Vercel), siaran belum bisa dikirim.
          </div>
        )}
        {!logSiap && (
          <div style={{ background: "#F7EEDD", border: "2px solid #E8D9B0", borderRadius: 16, padding: 16, marginBottom: 20, color: "#66543F", fontWeight: 700, fontSize: 14 }}>
            Tabel catatan belum dibuat. Jalankan <code>supabase/posyandu-wa.sql</code> di Supabase SQL Editor agar siaran dan pengingat tercatat rapi.
          </div>
        )}

        <div style={{ background: "white", borderRadius: 24, padding: "clamp(20px,4vw,32px)", border: "2px solid #F3C6BC", boxShadow: "0 16px 40px -18px rgba(180,35,24,0.35)" }}>
          <div style={{ marginBottom: 16 }}>
            <label style={LS}>Kejadian *</label>
            <input value={kejadian} onChange={(e) => setKejadian(e.target.value)} placeholder="Mis. Kebakaran rumah warga" style={IS} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={LS}>Lokasi / titik kumpul</label>
            <input value={lokasi} onChange={(e) => setLokasi(e.target.value)} placeholder="Mis. RT 02 dekat Balai Warga, kumpul di halaman masjid" style={IS} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label style={LS}>Pesan tambahan (boleh kosong)</label>
            <textarea value={tambahan} onChange={(e) => setTambahan(e.target.value)} rows={3} placeholder="Mis. Bawa ember dan karung basah. Anak-anak menjauh dari lokasi." style={{ ...IS, resize: "none" }} />
          </div>
          <div style={{ background: "#FAF7F1", borderRadius: 14, padding: 16, marginBottom: 16, fontSize: 14, color: "#4E5B52", lineHeight: 1.6 }}>
            <b>Pratinjau pesan:</b><br />
            🚨 DARURAT — Ciburial 🚨<br />
            <b>{kejadian.trim() || "(kejadian)"}</b>{lokasi.trim() ? <><br />Lokasi: {lokasi.trim()}</> : null}<br />
            Warga diminta segera berkumpul dan membantu. Utamakan keselamatan…
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={LS}>Konfirmasi — ketik KIRIM DARURAT</label>
            <input value={konfirmasi} onChange={(e) => setKonfirmasi(e.target.value)} placeholder="KIRIM DARURAT" autoComplete="off" style={{ ...IS, borderColor: konfirmasi === "KIRIM DARURAT" ? "#B42318" : "#E3DCCF" }} />
          </div>
          <button
            onClick={kirim}
            disabled={mengirim || konfirmasi !== "KIRIM DARURAT" || !kejadian.trim()}
            style={{
              width: "100%", minHeight: 56, borderRadius: 16, border: "none",
              background: konfirmasi === "KIRIM DARURAT" && kejadian.trim() ? "#B42318" : "#D8CFC2",
              color: "white", fontSize: 17, fontWeight: 900,
              cursor: mengirim ? "wait" : "pointer",
            }}
          >
            {mengirim ? "Mengirim siaran…" : "🚨 Kirim Siaran Darurat ke Warga"}
          </button>
        </div>

        <div style={{ background: "white", borderRadius: 24, padding: "clamp(20px,4vw,32px)", border: "1px solid #E3DCCF", marginTop: 24 }}>
          <h2 style={{ margin: "0 0 8px", fontSize: 19, fontWeight: 900, color: "#16211B" }}>Pengingat WA Warga</h2>
          <p style={{ margin: "0 0 16px", color: "#4E5B52", fontSize: 14, lineHeight: 1.6, fontWeight: 600 }}>
            Pengingat Posyandu, imunisasi, Ronda, Zakat, dan E-Voting berjalan otomatis tiap pagi
            dari nomor WA data warga. Tombol ini menjalankannya sekarang juga; pengingat yang sama
            tidak terkirim dua kali.
          </p>
          <button onClick={jalankanPengingat} disabled={mengirim} style={{ minHeight: 48, padding: "0 22px", borderRadius: 14, border: "none", background: "#2E7D4F", color: "white", fontSize: 15, fontWeight: 800, cursor: "pointer" }}>
            Jalankan Pengingat Hari Ini
          </button>
        </div>

        <div style={{ marginTop: 28 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 19, fontWeight: 900, color: "#16211B" }}>Riwayat Siaran Darurat</h2>
          {riwayat.length === 0 ? (
            <p style={{ color: "#6E7A70", fontWeight: 600, fontSize: 14 }}>Belum ada siaran darurat tercatat.</p>
          ) : riwayat.map((r) => (
            <div key={r.id} style={{ background: "white", borderRadius: 16, padding: "14px 18px", border: "1px solid #E3DCCF", marginBottom: 10 }}>
              <div style={{ fontWeight: 900, color: "#16211B" }}>{r.kejadian}{r.lokasi ? ` — ${r.lokasi}` : ""}</div>
              <div style={{ fontSize: 13, color: "#6E7A70", fontWeight: 600, marginTop: 4 }}>
                {new Date(r.created_at).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} WIB · oleh {r.dikirim_oleh} ·
                terkirim {r.jumlah_terkirim}/{r.jumlah_tujuan}{r.jumlah_gagal ? ` (${r.jumlah_gagal} gagal)` : ""}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
