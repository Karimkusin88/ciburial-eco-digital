"use client";
// Halaman lacak pesanan RESMI satu-satunya (/tracking mengarah ke sini).
// Bukti yang diminta: nomor pesanan DAN nomor WhatsApp yang dipakai saat
// memesan — keduanya harus cocok, nomor WA saja tidak cukup.
import { useState, useEffect } from "react";
import { BATAS_BAYAR_MENIT, sisaBayarMs, formatSisaBayar } from "@/lib/batas-bayar";

interface Item {
  id: string;
  nama: string;
  harga: number;
  qty: number;
}

interface Order {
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

const STATUS_INFO = {
  pending: { label: "Menunggu Pembayaran", warna: "#C9A961", progress: 10 },
  dibayar: { label: "Pembayaran Diterima", warna: "#6FAF87", progress: 35 },
  diproses: { label: "Sedang Diproses Penjual", warna: "#2D5A40", progress: 55 },
  dikirim: { label: "Sedang Dikirim", warna: "#7A5A1B", progress: 80 },
  selesai: { label: "Pesanan Selesai", warna: "#2E7D4F", progress: 100 },
  dibatalkan: { label: "Pesanan Dibatalkan", warna: "#B8472F", progress: 0 },
};

const LABEL_KIRIM: Record<string, string> = {
  ambil_sendiri: "Ambil sendiri di Pos Kampung",
  kurir_kampung: "Diantar kurir kampung (area Ciburial)",
  ekspedisi: "Ekspedisi",
};

const fRp = (num: number) =>
  new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(num || 0);

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "14px 16px",
  borderRadius: 12,
  border: "1.5px solid rgba(46,125,79,.2)",
  fontSize: 14.5,
  outline: "none",
  boxSizing: "border-box",
  background: "white",
};


/** Hitung mundur batas bayar 60 menit; lewat batas pesanan batal otomatis. */
function HitungMundurBayar({ createdAt }: { createdAt: string }) {
  const [sisa, setSisa] = useState(() => sisaBayarMs(createdAt));
  useEffect(() => {
    const id = setInterval(() => setSisa(sisaBayarMs(createdAt)), 1000);
    return () => clearInterval(id);
  }, [createdAt]);
  return (
    <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 10, background: "rgba(201,169,97,.14)", color: "#8A6D2F", fontSize: 13.5, fontWeight: 700, textAlign: "center" }}>
      {sisa > 0
        ? `Selesaikan pembayaran dalam ${formatSisaBayar(sisa)} — lewat batas ${BATAS_BAYAR_MENIT} menit pesanan batal otomatis.`
        : "Batas pembayaran sudah lewat, pesanan dibatalkan otomatis. Muat ulang halaman ini."}
    </div>
  );
}

export default function CekPesananPage() {
  const [orderId, setOrderId] = useState("");
  const [noWa, setNoWa] = useState("");
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [error, setError] = useState("");

  // Nomor pesanan boleh datang dari tautan lama /tracking?order_id=…
  useEffect(() => {
    const dariUrl = new URLSearchParams(window.location.search).get("order_id");
    if (dariUrl) setOrderId(dariUrl.toUpperCase().slice(0, 40));
  }, []);

  const cariPesanan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId.trim() || noWa.replace(/\D/g, "").length < 9) {
      setError("Masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.");
      return;
    }
    setLoading(true);
    setSearched(true);
    setError("");
    setOrder(null);
    try {
      const res = await fetch("/api/pesanan/cari", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, no_wa: noWa }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error || "Pencarian gagal. Coba lagi nanti.");
      } else if (!data?.order) {
        setError("Pesanan tidak ditemukan. Periksa nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.");
      } else {
        setOrder(data.order as Order);
      }
    } catch {
      setError("Error mencari pesanan. Periksa koneksi lalu coba lagi.");
    }
    setLoading(false);
  };

  const statusInfo = order ? STATUS_INFO[order.status] : null;

  return (
    <div style={{ minHeight: "100vh", background: "var(--warna-latar)", paddingTop: 40, paddingBottom: 60 }}>
      <div style={{ maxWidth: 700, margin: "0 auto", padding: "0 20px" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <h1 className="fnt" style={{ margin: "0 0 8px", color: "var(--warna-utama)", fontSize: "calc(clamp(28px,5vw,40px) + 0.5px)", fontWeight: 560, letterSpacing: "-.02em" }}>
            Cek Pesanan
          </h1>
          <p style={{ margin: 0, color: "#4E5B52", fontSize: 14.5, lineHeight: 1.6 }}>
            Masukkan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.
            Keduanya harus cocok. Lupa nomor pesanannya?{" "}
            <a href="/riwayat-pembelian" style={{ color: "var(--warna-aksi)", fontWeight: 700 }}>
              Lihat semua pembelianmu
            </a>{" "}
            pakai nomor WhatsApp + kode OTP.
          </p>
        </div>

        <form onSubmit={cariPesanan} style={{ marginBottom: 32, display: "flex", flexDirection: "column", gap: 10 }}>
          <input
            type="text"
            value={orderId}
            onChange={(e) => { setOrderId(e.target.value.toUpperCase()); setError(""); }}
            placeholder="Nomor pesanan, contoh: MKT-…"
            aria-label="Nomor pesanan"
            style={{ ...inputStyle, fontFamily: "monospace", fontWeight: 600 }}
          />
          <input
            type="tel"
            value={noWa}
            onChange={(e) => { setNoWa(e.target.value); setError(""); }}
            placeholder="Nomor WhatsApp saat memesan, contoh: 0812-3456-7890"
            aria-label="Nomor WhatsApp"
            style={inputStyle}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "14px 24px",
              borderRadius: 12,
              background: loading ? "rgba(46,125,79,.3)" : "var(--warna-aksi)",
              color: "white",
              border: "none",
              fontSize: 14.5,
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              letterSpacing: "0.05em",
            }}
          >
            {loading ? "Mencari..." : "Lacak Pesanan"}
          </button>
          {error && (
            <div role="alert" style={{ padding: 12, background: "rgba(184,72,48,.12)", border: "1px solid rgba(184,72,48,.3)", borderRadius: 10, color: "#B8472F", fontSize: 13.5, fontWeight: 600 }}>
              {error}
            </div>
          )}
        </form>

        {searched && order && statusInfo && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ background: "white", borderRadius: 16, padding: 24, border: `1.5px solid ${statusInfo.warna}40`, boxShadow: "0 8px 24px rgba(46,125,79,.1)" }}>
              <h2 style={{ margin: "0 0 8px", color: "#1C3A2B", fontSize: 22.5, fontWeight: 800 }}>{order.status === "dikirim" && order.metode_kirim === "ambil_sendiri" ? "Siap Diambil di Pos Kampung" : statusInfo.label}</h2>
              <div style={{ fontSize: 13.5, color: "#4E5B52", marginBottom: 16 }}>
                Nomor pesanan: <span style={{ fontFamily: "monospace", fontWeight: 700, color: "#2E7D4F" }}>{order.order_id}</span>
                {" • "}
                {new Date(order.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
              </div>
              <div style={{ height: 8, background: "rgba(46,125,79,.1)", borderRadius: 4, overflow: "hidden", marginBottom: 8 }}>
                <div style={{ height: "100%", background: statusInfo.warna, width: `${statusInfo.progress}%`, transition: "width 0.6s ease" }} />
              </div>
              <div style={{ fontSize: 12.5, color: "#4E5B52", fontWeight: 600 }}>{statusInfo.progress}% Selesai</div>
              {order.status === "pending" && <HitungMundurBayar createdAt={order.created_at} />}
              {order.no_resi && order.status !== "pending" && order.status !== "dibatalkan" && (
                <div style={{ marginTop: 16, padding: 14, background: "rgba(46,125,79,.06)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.15)" }}>
                  <div style={{ fontSize: 11.5, fontWeight: 700, color: "#4E5B52", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 6 }}>
                    No. Resi Pengiriman
                  </div>
                  <div style={{ fontSize: 16.5, fontFamily: "monospace", fontWeight: 800, color: "#2E7D4F" }}>{order.no_resi}</div>
                </div>
              )}
            </div>

            <div style={{ background: "white", borderRadius: 14, border: "1.5px solid rgba(46,125,79,.12)" }}>
              <div style={{ padding: 20, borderBottom: "1px solid rgba(46,125,79,.1)" }}>
                <h3 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Produk ({order.items.length})
                </h3>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {order.items.map((item) => (
                    <div key={item.id} style={{ padding: 10, background: "rgba(46,125,79,.02)", borderRadius: 8, border: "1px solid rgba(46,125,79,.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#1C3A2B" }}>{item.nama}</div>
                        <div style={{ fontSize: 11.5, color: "#9A8C85", marginTop: 2 }}>×{item.qty} • {fRp(item.harga)}</div>
                      </div>
                      <div style={{ fontSize: 13.5, fontWeight: 700, color: "#2E7D4F" }}>{fRp(item.harga * item.qty)}</div>
                    </div>
                  ))}
                </div>
                <div style={{ marginTop: 14, fontSize: 12.5, color: "#4E5B52", lineHeight: 1.7 }}>
                  Pembeli: <strong style={{ color: "#1C3A2B" }}>{order.nama_pembeli}</strong><br />
                  Pengiriman: {order.metode_kirim === "ekspedisi" && order.ekspedisi
                    ? `${order.ekspedisi}${order.estimasi_kirim ? ` · estimasi sampai ${order.estimasi_kirim}` : ""}`
                    : LABEL_KIRIM[order.metode_kirim] || order.metode_kirim}
                </div>
              </div>
              <div style={{ padding: 20 }}>
                <h3 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                  Ringkasan Pembayaran
                </h3>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginBottom: 8 }}>
                  <span>Subtotal</span>
                  <span style={{ fontWeight: 600, color: "#1C3A2B" }}>{fRp(order.total_harga)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13.5, marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid rgba(46,125,79,.1)" }}>
                  <span>Ongkos Kirim</span>
                  <span style={{ fontWeight: 600, color: order.ongkos_kirim === 0 ? "#2E7D4F" : "#1C3A2B" }}>
                    {order.ongkos_kirim === 0 ? (order.metode_kirim === "ekspedisi" ? "Dikonfirmasi penjual" : "Gratis") : fRp(order.ongkos_kirim)}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 16.5, fontWeight: 700 }}>
                  <span>Total</span>
                  <span style={{ color: "#2E7D4F" }}>{fRp(order.total_bayar)}</span>
                </div>
              </div>
            </div>

            {order.status === "selesai" && (
              <a
                href={`/review/${encodeURIComponent(order.order_id)}`}
                style={{ display: "block", padding: 14, borderRadius: 12, background: "var(--warna-aksi)", color: "white", textAlign: "center", textDecoration: "none", fontSize: 14.5, fontWeight: 700 }}
              >
                ⭐ Beri Ulasan Produk
              </a>
            )}
          </div>
        )}

        <div style={{ marginTop: 40, padding: 20, background: "rgba(46,125,79,.08)", borderRadius: 14, border: "1.5px solid rgba(46,125,79,.15)" }}>
          <div style={{ fontSize: 12.5, color: "#4E5B52", lineHeight: 1.8 }}>
            <strong style={{ color: "#1C3A2B" }}>Nomor pesanan dan nomor WhatsApp harus sama</strong> dengan yang dipakai saat memesan.
            Nomor pesanan tampil di layar setelah pembayaran dan diawali <span style={{ fontFamily: "monospace", fontWeight: 700 }}>MKT-</span>.
            Jika tetap tidak ketemu, hubungi penjual toko tempat kamu membeli atau datang ke Pos Kampung Ciburial.
          </div>
        </div>
      </div>
    </div>
  );
}
