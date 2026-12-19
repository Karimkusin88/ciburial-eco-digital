"use client";
// Riwayat Pembelian — pembeli masuk pakai nomor WhatsApp yang dipakai
// checkout + OTP yang dikirim ke nomor itu. Tanpa akun/password.
// Sesi cookie httpOnly 7 hari; riwayat hanya milik nomor tersebut.
import { useCallback, useEffect, useRef, useState } from "react";
import { ambilSnap } from "@/lib/muat-snap";
import { BATAS_BAYAR_MENIT, sisaBayarMs, formatSisaBayar } from "@/lib/batas-bayar";

interface Item {
  id: string;
  nama: string;
  harga: number;
  qty: number;
}

interface Pesanan {
  order_id: string;
  nama_pembeli: string;
  metode_kirim: string;
  metode_bayar: string;
  total_harga: number;
  ongkos_kirim: number;
  total_bayar: number;
  items: Item[];
  status: "pending" | "dibayar" | "diproses" | "dikirim" | "selesai" | "dibatalkan";
  no_resi: string | null;
  ekspedisi?: string | null;
  estimasi_kirim?: string | null;
  created_at: string;
}

const STATUS_INFO: Record<Pesanan["status"], { label: string; warna: string; latar: string }> = {
  pending: { label: "Menunggu Pembayaran", warna: "var(--warna-peringatan)", latar: "var(--warna-peringatan-latar)" },
  dibayar: { label: "Pembayaran Diterima", warna: "var(--warna-sukses)", latar: "var(--warna-sukses-latar)" },
  diproses: { label: "Sedang Diproses Penjual", warna: "var(--warna-info)", latar: "var(--warna-info-latar)" },
  dikirim: { label: "Sedang Dikirim", warna: "var(--warna-peringatan)", latar: "var(--warna-peringatan-latar)" },
  selesai: { label: "Pesanan Selesai", warna: "var(--warna-sukses)", latar: "var(--warna-sukses-latar)" },
  dibatalkan: { label: "Pesanan Dibatalkan", warna: "var(--warna-bahaya)", latar: "var(--warna-bahaya-latar)" },
};

const LABEL_KIRIM: Record<string, string> = {
  ambil_sendiri: "Ambil sendiri di Pos Kampung",
  kurir_kampung: "Diantar kurir kampung",
  ekspedisi: "Ekspedisi",
};

const fRp = (num: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num || 0);

const inputStyle: React.CSSProperties = {
  width: "100%",
  minHeight: 52,
  padding: "12px 16px",
  borderRadius: 12,
  border: "1.5px solid var(--warna-garis)",
  fontSize: 17.5,
  outline: "none",
  boxSizing: "border-box",
  background: "var(--warna-permukaan)",
  color: "var(--warna-teks)",
  fontFamily: "inherit",
};

const tombolUtama: React.CSSProperties = {
  width: "100%",
  minHeight: 52,
  padding: "12px 24px",
  borderRadius: 12,
  background: "var(--warna-aksi)",
  color: "#FFFDF8",
  border: "none",
  fontSize: 16.5,
  fontWeight: 700,
  cursor: "pointer",
  fontFamily: "inherit",
};


/** Hitung mundur batas bayar 60 menit; lewat batas pesanan batal otomatis. */
function HitungMundurBayar({ createdAt }: { createdAt: string }) {
  const [sisa, setSisa] = useState(() => sisaBayarMs(createdAt));
  useEffect(() => {
    const id = setInterval(() => setSisa(sisaBayarMs(createdAt)), 1000);
    return () => clearInterval(id);
  }, [createdAt]);
  return (
    <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10, background: "var(--warna-peringatan-latar)", color: "var(--warna-peringatan)", fontSize: 14.5, fontWeight: 700, textAlign: "center" }}>
      {sisa > 0
        ? `Selesaikan pembayaran dalam ${formatSisaBayar(sisa)} — lewat batas ${BATAS_BAYAR_MENIT} menit pesanan batal otomatis.`
        : "Batas pembayaran sudah lewat, pesanan dibatalkan otomatis. Muat ulang halaman ini."}
    </div>
  );
}

type Tahap = "memuat" | "nomor" | "otp" | "riwayat";

export default function RiwayatPembelianPage() {
  const [tahap, setTahap] = useState<Tahap>("memuat");
  const [noWa, setNoWa] = useState("");
  const [otp, setOtp] = useState("");
  const [pesanan, setPesanan] = useState<Pesanan[]>([]);
  const [waTersamar, setWaTersamar] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [hitungMundur, setHitungMundur] = useState(0);
  const [bayarSibuk, setBayarSibuk] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const ambilRiwayat = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch("/api/pembeli/riwayat", { cache: "no-store" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return false;
      setPesanan(Array.isArray(data.pesanan) ? data.pesanan : []);
      setWaTersamar(data.no_wa_tersamar || "");
      setTahap("riwayat");
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    void (async () => {
      if (!(await ambilRiwayat())) setTahap("nomor");
    })();
  }, [ambilRiwayat]);

  useEffect(() => () => {
    if (timer.current) clearInterval(timer.current);
  }, []);

  const mulaiHitungMundur = () => {
    setHitungMundur(60);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setHitungMundur((s) => {
        if (s <= 1) {
          if (timer.current) clearInterval(timer.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  };

  const kirimOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (noWa.replace(/\D/g, "").length < 10) {
      setError("Masukkan nomor WhatsApp yang dipakai saat memesan.");
      return;
    }
    setSibuk(true);
    setError("");
    setInfo("");
    try {
      const res = await fetch("/api/pembeli/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_wa: noWa }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Gagal mengirim kode OTP. Coba lagi nanti.");
      } else {
        setInfo(data.pesan || "Kode OTP dikirim ke WhatsApp nomor tersebut.");
        setOtp("");
        setTahap("otp");
        mulaiHitungMundur();
      }
    } catch {
      setError("Error menghubungi server. Periksa koneksi lalu coba lagi.");
    }
    setSibuk(false);
  };

  const verifikasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.replace(/\D/g, "").length !== 6) {
      setError("Masukkan kode OTP 6 digit dari pesan WhatsApp.");
      return;
    }
    setSibuk(true);
    setError("");
    try {
      const res = await fetch("/api/pembeli/verifikasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_wa: noWa, otp }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error || "Kode OTP salah atau sudah kedaluwarsa.");
      } else if (!(await ambilRiwayat())) {
        setError("Berhasil masuk, tetapi riwayat gagal dimuat. Muat ulang halaman ini.");
      }
    } catch {
      setError("Error menghubungi server. Periksa koneksi lalu coba lagi.");
    }
    setSibuk(false);
  };

  const keluar = async () => {
    await fetch("/api/pembeli/keluar", { method: "POST" }).catch(() => null);
    setPesanan([]);
    setWaTersamar("");
    setOtp("");
    setInfo("");
    setError("");
    setTahap("nomor");
  };

  const bayarLagi = async (orderId: string) => {
    setBayarSibuk(orderId);
    setError("");
    try {
      const res = await fetch("/api/midtrans/tokenize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis: "pesanan", order_id: orderId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token) {
        setError(data?.error || "Pembayaran belum bisa dimulai. Coba lagi sebentar lagi.");
        return;
      }
      const snap = await ambilSnap();
      if (snap) {
        snap.pay(data.token, {
          onSuccess: () => void ambilRiwayat(),
          onPending: () => void ambilRiwayat(),
          onError: () => setError("Pembayaran gagal. Kamu bisa coba bayar lagi dari tombol yang sama."),
          onClose: () => void ambilRiwayat(),
        });
      } else if (data.redirect_url) {
        window.open(data.redirect_url, "_blank", "noopener");
      } else {
        setError("Pembayaran belum bisa dibuka di browser ini. Coba muat ulang halaman.");
      }
    } catch {
      setError("Gagal menghubungi server. Coba lagi sebentar lagi.");
    } finally {
      setBayarSibuk(null);
    }
  };

  return (
    <div className="latar-terrazzo" style={{ minHeight: "100vh", paddingTop: 40, paddingBottom: 110 }}>
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <h1 className="fnt" style={{ margin: "0 0 8px", color: "var(--warna-utama)", fontSize: "calc(clamp(28px,5vw,40px) + 1.5px)", fontWeight: 560, letterSpacing: "-.02em" }}>
            Riwayat Pembelian
          </h1>
          <p style={{ margin: 0, color: "var(--warna-teks-lembut)", fontSize: 15.5, lineHeight: 1.6 }}>
            {tahap === "riwayat"
              ? `Pesanan dari nomor WhatsApp ${waTersamar}.`
              : "Masuk pakai nomor WhatsApp yang dipakai saat memesan, tanpa akun dan tanpa password."}
          </p>
        </div>

        {error && (
          <div role="alert" style={{ padding: 12, marginBottom: 16, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-bahaya)", borderRadius: 10, color: "var(--warna-bahaya)", fontSize: 14.5, fontWeight: 600, lineHeight: 1.6 }}>
            {error}
          </div>
        )}
        {info && tahap !== "riwayat" && (
          <div role="status" style={{ padding: 12, marginBottom: 16, background: "var(--warna-info-latar)", border: "1px solid var(--warna-info)", borderRadius: 10, color: "var(--warna-info)", fontSize: 14.5, fontWeight: 600, lineHeight: 1.6 }}>
            {info}
          </div>
        )}

        {tahap === "memuat" && (
          <p style={{ textAlign: "center", color: "var(--warna-teks-lembut)", fontSize: 15.5 }}>Memuat…</p>
        )}

        {tahap === "nomor" && (
          <form onSubmit={kirimOtp} style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440, margin: "0 auto" }}>
            <label htmlFor="wa-riwayat" style={{ fontSize: 14.5, fontWeight: 700, color: "var(--warna-utama)" }}>
              Nomor WhatsApp saat memesan
            </label>
            <input
              id="wa-riwayat"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={noWa}
              onChange={(e) => { setNoWa(e.target.value); setError(""); }}
              placeholder="Contoh: 0812-3456-7890"
              style={inputStyle}
            />
            <button type="submit" disabled={sibuk} style={{ ...tombolUtama, opacity: sibuk ? 0.6 : 1 }}>
              {sibuk ? "Mengirim kode…" : "Kirim Kode OTP ke WhatsApp"}
            </button>
            <p style={{ margin: "4px 0 0", fontSize: 14, color: "var(--warna-teks-samar)", lineHeight: 1.65, textAlign: "center" }}>
              Kode 6 digit dikirim ke nomor itu dan berlaku 5 menit. Riwayat hanya bisa
              dilihat pemilik nomor. Lupa nomor pesanan tidak apa-apa, semua pesananmu tampil di sini.
            </p>
          </form>
        )}

        {tahap === "otp" && (
          <form onSubmit={verifikasi} style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 440, margin: "0 auto" }}>
            <label htmlFor="otp-riwayat" style={{ fontSize: 14.5, fontWeight: 700, color: "var(--warna-utama)" }}>
              Kode OTP dari WhatsApp
            </label>
            <input
              id="otp-riwayat"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={otp}
              onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }}
              placeholder="6 digit"
              style={{ ...inputStyle, textAlign: "center", fontSize: 25.5, fontWeight: 800, letterSpacing: "0.35em" }}
            />
            <button type="submit" disabled={sibuk} style={{ ...tombolUtama, opacity: sibuk ? 0.6 : 1 }}>
              {sibuk ? "Memeriksa…" : "Lihat Riwayat Pembelian"}
            </button>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
              <button
                type="button"
                onClick={() => { setTahap("nomor"); setError(""); setInfo(""); }}
                style={{ minHeight: 44, padding: "0 6px", background: "none", border: "none", color: "var(--warna-aksi)", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
              >
                Ganti nomor
              </button>
              <button
                type="button"
                disabled={sibuk || hitungMundur > 0}
                onClick={() => void kirimOtp()}
                style={{ minHeight: 44, padding: "0 6px", background: "none", border: "none", color: hitungMundur > 0 ? "var(--warna-teks-samar)" : "var(--warna-aksi)", fontSize: 15, fontWeight: 700, cursor: hitungMundur > 0 ? "default" : "pointer", fontFamily: "inherit" }}
              >
                {hitungMundur > 0 ? `Kirim ulang (${hitungMundur} dtk)` : "Kirim ulang kode"}
              </button>
            </div>
          </form>
        )}

        {tahap === "riwayat" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {pesanan.length === 0 ? (
              <div style={{ background: "var(--warna-permukaan)", border: "1.5px solid var(--warna-garis)", borderRadius: 16, padding: 28, textAlign: "center" }}>
                <p style={{ margin: "0 0 6px", fontSize: 17.5, fontWeight: 800, color: "var(--warna-utama)" }}>
                  Belum ada pesanan
                </p>
                <p style={{ margin: 0, fontSize: 15, color: "var(--warna-teks-lembut)", lineHeight: 1.65 }}>
                  Nomor ini belum pernah dipakai memesan di Marketplace Ciburial.
                </p>
              </div>
            ) : (
              pesanan.map((o) => {
                const st = STATUS_INFO[o.status] ?? STATUS_INFO.pending;
                const labelSt = o.status === "dikirim" && o.metode_kirim === "ambil_sendiri" ? "Siap Diambil di Pos" : st.label;
                return (
                  <article key={o.order_id} style={{ background: "var(--warna-permukaan)", border: "1.5px solid var(--warna-garis)", borderRadius: 16, padding: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
                      <div>
                        <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 15.5, color: "var(--warna-utama)", wordBreak: "break-all" }}>
                          {o.order_id}
                        </div>
                        <div style={{ fontSize: 14, color: "var(--warna-teks-samar)", marginTop: 3 }}>
                          {new Date(o.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                          {" • "}
                          {new Date(o.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB
                        </div>
                      </div>
                      <span style={{ flex: "0 0 auto", padding: "5px 12px", borderRadius: 99, background: st.latar, color: st.warna, fontSize: 13.5, fontWeight: 800 }}>
                        {labelSt}
                      </span>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
                      {o.items.map((it) => (
                        <div key={it.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, fontSize: 15 }}>
                          <span style={{ color: "var(--warna-teks)" }}>
                            <strong>{it.nama}</strong>
                            <span style={{ color: "var(--warna-teks-samar)" }}> ×{it.qty} · {fRp(it.harga)}</span>
                          </span>
                          <span style={{ fontWeight: 700, color: "var(--warna-utama)", whiteSpace: "nowrap" }}>
                            {fRp(it.harga * it.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div style={{ borderTop: "1px solid var(--warna-garis)", paddingTop: 12, fontSize: 14.5, color: "var(--warna-teks-lembut)", lineHeight: 1.8 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>Subtotal</span><span>{fRp(o.total_harga)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span>
                          Ongkir · {o.metode_kirim === "ekspedisi" && o.ekspedisi
                            ? `${o.ekspedisi}${o.estimasi_kirim ? ` · estimasi ${o.estimasi_kirim}` : ""}`
                            : LABEL_KIRIM[o.metode_kirim] || o.metode_kirim}
                        </span>
                        <span>{o.ongkos_kirim === 0 ? "Gratis" : fRp(o.ongkos_kirim)}</span>
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 17, fontWeight: 800, color: "var(--warna-utama)", marginTop: 4 }}>
                        <span>Total</span><span>{fRp(o.total_bayar)}</span>
                      </div>
                      {o.no_resi && o.status !== "pending" && o.status !== "dibatalkan" && (
                        <div style={{ marginTop: 10, padding: 12, background: "var(--warna-sukses-latar)", borderRadius: 10 }}>
                          <span style={{ fontSize: 12.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em", color: "var(--warna-teks-lembut)" }}>
                            No. Resi{o.ekspedisi ? ` ${o.ekspedisi}` : ""}
                          </span>
                          <div style={{ fontFamily: "monospace", fontWeight: 800, fontSize: 17.5, color: "var(--warna-sukses)", wordBreak: "break-all" }}>
                            {o.no_resi}
                          </div>
                        </div>
                      )}
                    </div>

                    {o.status === "pending" && <HitungMundurBayar createdAt={o.created_at} />}
                    {o.status === "pending" && (
                      <button
                        type="button"
                        disabled={bayarSibuk === o.order_id}
                        onClick={() => void bayarLagi(o.order_id)}
                        style={{ ...tombolUtama, marginTop: 14, opacity: bayarSibuk === o.order_id ? 0.6 : 1 }}
                      >
                        {bayarSibuk === o.order_id ? "Menyiapkan pembayaran…" : `Bayar Lagi · ${fRp(o.total_bayar)}`}
                      </button>
                    )}
                  </article>
                );
              })
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <a href="/cek-pesanan" style={{ fontSize: 15, fontWeight: 700, color: "var(--warna-aksi)" }}>
                Lacak satu pesanan pakai nomor pesanan
              </a>
              <button
                type="button"
                onClick={() => void keluar()}
                style={{ minHeight: 44, padding: "0 16px", borderRadius: 99, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", fontSize: 15, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}
              >
                Keluar
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
