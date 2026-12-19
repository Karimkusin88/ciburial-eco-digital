"use client";
import { useState } from "react";
import { ambilSnap } from "@/lib/muat-snap";
import { DONASI_MINIMUM } from "@/lib/konstanta";

/* Form donasi QRIS & E-Wallet (Midtrans Snap).
   Dulu klik kartu langsung memanggil window.prompt() untuk nominal
   dan nama — prompt bawaan browser tidak tampil di sebagian
   browser/webview sehingga kartu terasa tidak merespons. Sekarang
   form nama + nominal tampil inline di dalam kartu, lalu tombol
   membuka popup Snap. Dipakai di TentangTab dan ProposalTab. */

const PILIHAN_NOMINAL = [10_000, 25_000, 50_000, 100_000, 250_000];

interface Props {
  onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
}

export default function FormDonasiMidtrans({ onPaymentSuccess }: Props) {
  const [nama, setNama] = useState("");
  const [nominal, setNominal] = useState<string>("50000");
  const [memuat, setMemuat] = useState(false);
  const [pesan, setPesan] = useState<{ jenis: "error" | "info"; teks: string } | null>(null);

  const nominalAngka = parseInt(nominal.replace(/[^0-9]/g, ""), 10) || 0;

  const bayar = async () => {
    if (memuat) return;
    if (nominalAngka < DONASI_MINIMUM) {
      setPesan({
        jenis: "error",
        teks: `Nominal dukungan minimal Rp${DONASI_MINIMUM.toLocaleString("id-ID")}.`,
      });
      return;
    }
    setMemuat(true);
    setPesan(null);
    try {
      const res = await fetch("/api/midtrans/tokenize", {
        method: "POST",
        headers: { "Content-type": "application/json" },
        body: JSON.stringify({
          jenis: "donasi",
          gross_amount: nominalAngka,
          nama: nama.trim(),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token) {
        setPesan({
          jenis: "error",
          teks: data?.error || "Gagal memulai pembayaran. Coba lagi sebentar lagi.",
        });
        return;
      }
      const snap = await ambilSnap();
      if (snap?.pay) {
        snap.pay(data.token, {
          onSuccess: (r: any) => {
            setPesan({ jenis: "info", teks: "Dukungan diterima, terima kasih. Catatannya masuk ke buku kas Transparansi." });
            onPaymentSuccess?.(nominalAngka, false, data.order_id || r?.order_id || "", r?.payment_type || "Midtrans");
          },
          onPending: () => setPesan({ jenis: "info", teks: "Menunggu status pembayaran dukungan." }),
          onError: () => setPesan({ jenis: "error", teks: "Pembayaran gagal. Silakan coba lagi." }),
          onClose: () => setPesan({ jenis: "info", teks: "Popup pembayaran ditutup sebelum selesai. Klik tombol bayar lagi bila ingin melanjutkan." }),
        });
      } else if (data.redirect_url) {
        // Snap.js belum termuat: buka halaman pembayaran Midtrans langsung.
        window.open(data.redirect_url, "_blank", "noopener");
        setPesan({ jenis: "info", teks: "Halaman pembayaran Midtrans dibuka di tab baru." });
      } else {
        setPesan({ jenis: "error", teks: "Pembayaran online belum siap. Coba muat ulang halaman." });
      }
    } catch {
      setPesan({ jenis: "error", teks: "Tidak bisa menghubungi server. Periksa koneksi lalu coba lagi." });
    } finally {
      setMemuat(false);
    }
  };

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 10.5, fontWeight: 800, letterSpacing: ".06em",
    textTransform: "uppercase", color: "#147A42", marginBottom: 6,
  };
  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 12,
    border: "1.5px solid #E6DCC8", background: "#FFFDF8", color: "#17251D",
    fontSize: 16.5, outline: "none",
  };

  return (
    <div style={{ background: "white", padding: "clamp(16px, 4vw, 20px)", color: "#17251D", textAlign: "left" }}>
      <label style={labelStyle} htmlFor="donasi-nama">Nama donatur</label>
      <input
        id="donasi-nama"
        type="text"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="Kosongkan bila ingin anonim (Hamba Allah)"
        maxLength={60}
        autoComplete="name"
        style={inputStyle}
      />
      <p style={{ fontSize: 11.5, color: "#71806F", margin: "6px 0 14px" }}>
        Nama dicatat di buku kas Transparansi.
      </p>

      <label style={labelStyle} htmlFor="donasi-nominal">Nominal dukungan (Rp)</label>
      <input
        id="donasi-nominal"
        type="text"
        inputMode="numeric"
        value={nominalAngka ? nominalAngka.toLocaleString("id-ID") : ""}
        onChange={(e) => setNominal(e.target.value.replace(/[^0-9]/g, ""))}
        placeholder={DONASI_MINIMUM.toLocaleString("id-ID")}
        style={{ ...inputStyle, fontWeight: 800 }}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 4px" }}>
        {PILIHAN_NOMINAL.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setNominal(String(n))}
            style={{
              padding: "7px 12px", borderRadius: 99, cursor: "pointer", fontSize: 12.5, fontWeight: 700,
              border: nominalAngka === n ? "1.5px solid #178A4C" : "1.5px solid #E6DCC8",
              background: nominalAngka === n ? "#E4F2E6" : "#FFFDF8",
              color: nominalAngka === n ? "#0E4D2E" : "#5C4A38",
            }}
          >
            Rp{n.toLocaleString("id-ID")}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 11.5, color: "#71806F", margin: "6px 0 14px" }}>
        Minimal Rp{DONASI_MINIMUM.toLocaleString("id-ID")}. Bayar via QRIS, e-wallet, atau virtual account di popup Midtrans.
      </p>

      {pesan && (
        <div
          role="alert"
          style={{
            fontSize: 12.5, lineHeight: 1.6, borderRadius: 10, padding: "10px 12px", marginBottom: 12,
            color: pesan.jenis === "error" ? "#8C2F1B" : "#0E4D2E",
            background: pesan.jenis === "error" ? "#FAE9E2" : "#E4F2E6",
            border: `1px solid ${pesan.jenis === "error" ? "#F3D9CC" : "#BFE6CC"}`,
          }}
        >
          {pesan.teks}
        </div>
      )}

      <button
        type="button"
        onClick={bayar}
        disabled={memuat}
        style={{
          width: "100%", padding: "14px 20px", borderRadius: 12, border: "none",
          background: memuat ? "#7FC79B" : "#178A4C", color: "white",
          fontSize: 14.5, fontWeight: 800, letterSpacing: ".02em",
          cursor: memuat ? "wait" : "pointer",
        }}
      >
        {memuat ? "Membuka pembayaran…" : `Dukung Rp${nominalAngka.toLocaleString("id-ID")} via QRIS & E-Wallet`}
      </button>
    </div>
  );
}
