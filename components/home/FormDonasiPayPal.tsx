"use client";
import { useEffect, useId, useRef, useState } from "react";

/* Form donasi PayPal Checkout.
   Donatur isi nama + nominal USD, lalu membayar di popup resmi PayPal
   (tombol SDK PayPal) tanpa menyalin alamat/handle manual. Order
   dibuat dan di-capture server; pencatatan Transparansi juga server.
   SDK hanya dimuat saat form ini dibuka, tidak ikut muatan awal.
   Bila kredensial PayPal belum diisi di server, form menampilkan
   handle manual lama sebagai cadangan supaya donasi tidak putus. */

const PILIHAN_USD = [5, 10, 25, 50, 100];

interface Props {
  onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
}

interface Konfig {
  aktif: boolean;
  clientId?: string;
  sandbox?: boolean;
  kursPerkiraan?: number | null;
}

export default function FormDonasiPayPal({ onPaymentSuccess }: Props) {
  const [nama, setNama] = useState("");
  const [nominal, setNominal] = useState("10");
  const [konfig, setKonfig] = useState<Konfig | null>(null);
  const [pesan, setPesan] = useState<{ jenis: "error" | "info"; teks: string } | null>(null);
  const wadahId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const namaRef = useRef(nama);
  const nominalRef = useRef(nominal);
  namaRef.current = nama;
  nominalRef.current = nominal;
  const suksesRef = useRef(onPaymentSuccess);
  suksesRef.current = onPaymentSuccess;

  const nominalAngka = Number(nominal.replace(",", ".")) || 0;

  useEffect(() => {
    let hidup = true;
    fetch("/api/paypal/config")
      .then((r) => r.json())
      .then((j) => {
        if (hidup) setKonfig(j?.ok ? j : { aktif: false });
      })
      .catch(() => {
        if (hidup) setKonfig({ aktif: false });
      });
    return () => {
      hidup = false;
    };
  }, []);

  useEffect(() => {
    if (!konfig?.aktif || !konfig.clientId) return;
    let dibatalkan = false;
    let tombol: any = null;
    const host = konfig.sandbox ? "https://www.sandbox.paypal.com" : "https://www.paypal.com";
    const src = `${host}/sdk/js?client-id=${encodeURIComponent(konfig.clientId)}&currency=USD&intent=capture`;

    const render = () => {
      const paypal = (window as any).paypal;
      const wadah = document.getElementById(`paypal-tombol-${wadahId}`);
      if (dibatalkan || !paypal?.Buttons || !wadah || wadah.childElementCount > 0) return;
      tombol = paypal.Buttons({
        style: { layout: "vertical", shape: "rect", label: "donate" },
        onClick: (_data: any, actions: any) => {
          const n = Number(String(nominalRef.current).replace(",", ".")) || 0;
          if (n < 1 || n > 10_000) {
            setPesan({ jenis: "error", teks: "Nominal dukungan PayPal antara US$1 dan US$10.000." });
            return actions.reject();
          }
          setPesan(null);
          return actions.resolve();
        },
        createOrder: async () => {
          const res = await fetch("/api/paypal/orders", {
            method: "POST",
            headers: { "Content-type": "application/json" },
            body: JSON.stringify({
              nominalUsd: Number(String(nominalRef.current).replace(",", ".")),
              nama: namaRef.current.trim(),
            }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.orderId) {
            throw new Error(data?.error || "Gagal memulai pembayaran PayPal.");
          }
          return data.orderId;
        },
        onApprove: async (data: any) => {
          setPesan({ jenis: "info", teks: "Pembayaran disetujui, menyelesaikan di server…" });
          const res = await fetch(`/api/paypal/orders/${encodeURIComponent(data.orderID)}/capture`, {
            method: "POST",
          });
          const hasil = await res.json().catch(() => null);
          if (!res.ok || !hasil?.ok) {
            setPesan({
              jenis: "error",
              teks: hasil?.error || "Pembayaran diterima PayPal, pencatatan menyusul otomatis.",
            });
            return;
          }
          if (hasil.status === "pending") {
            setPesan({ jenis: "info", teks: hasil.pesan });
            return;
          }
          setPesan({
            jenis: "info",
            teks: "Dukungan PayPal diterima, terima kasih. Tercatat otomatis di Transparansi (nilai rupiah perkiraan, saldo tetap dolar).",
          });
          suksesRef.current?.(Number(hasil.jumlahIdrPerkiraan) || 0, false, data.orderID, "PayPal");
        },
        onCancel: () =>
          setPesan({ jenis: "info", teks: "Popup PayPal ditutup sebelum selesai." }),
        onError: () =>
          setPesan({ jenis: "error", teks: "Pembayaran PayPal gagal. Silakan coba lagi." }),
      });
      tombol.render(wadah).catch(() => {
        if (!dibatalkan) {
          setPesan({ jenis: "error", teks: "Tombol PayPal gagal dimuat. Muat ulang halaman." });
        }
      });
    };

    const lama = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (lama) {
      if ((window as any).paypal) render();
      else lama.addEventListener("load", render);
    } else {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = render;
      script.onerror = () => {
        if (!dibatalkan) {
          setPesan({ jenis: "error", teks: "PayPal tidak bisa dimuat. Periksa koneksi lalu coba lagi." });
        }
      };
      document.body.appendChild(script);
    }
    return () => {
      dibatalkan = true;
      try {
        tombol?.close?.();
      } catch {
        /* tombol sudah tertutup */
      }
    };
  }, [konfig, wadahId]);

  const labelStyle: React.CSSProperties = {
    display: "block", fontSize: 11.5, fontWeight: 800, letterSpacing: ".06em",
    textTransform: "uppercase", color: "#147A42", marginBottom: 6,
  };
  const inputStyle: React.CSSProperties = {
    width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: 12,
    border: "1.5px solid #E6DCC8", background: "#FFFDF8", color: "#17251D",
    fontSize: 17.5, outline: "none",
  };

  return (
    <div style={{ background: "white", padding: "clamp(16px, 4vw, 20px)", color: "#17251D", textAlign: "left" }}>
      <label style={labelStyle} htmlFor={`paypal-nama-${wadahId}`}>Nama donatur</label>
      <input
        id={`paypal-nama-${wadahId}`}
        type="text"
        value={nama}
        onChange={(e) => setNama(e.target.value)}
        placeholder="Kosongkan bila ingin anonim (Hamba Allah)"
        maxLength={60}
        autoComplete="name"
        style={inputStyle}
      />
      <p style={{ fontSize: 12.5, color: "#71806F", margin: "6px 0 14px" }}>
        Nama dicatat di buku kas Transparansi.
      </p>

      <label style={labelStyle} htmlFor={`paypal-nominal-${wadahId}`}>Nominal dukungan (US$)</label>
      <input
        id={`paypal-nominal-${wadahId}`}
        type="text"
        inputMode="decimal"
        value={nominal}
        onChange={(e) => setNominal(e.target.value.replace(/[^0-9.,]/g, ""))}
        placeholder="10"
        style={{ ...inputStyle, fontWeight: 800 }}
      />
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "10px 0 4px" }}>
        {PILIHAN_USD.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setNominal(String(n))}
            style={{
              padding: "7px 12px", borderRadius: 99, cursor: "pointer", fontSize: 13.5, fontWeight: 700,
              border: nominalAngka === n ? "1.5px solid #178A4C" : "1.5px solid #E6DCC8",
              background: nominalAngka === n ? "#E4F2E6" : "#FFFDF8",
              color: nominalAngka === n ? "#0E4D2E" : "#5C4A38",
            }}
          >
            US${n}
          </button>
        ))}
      </div>
      <p style={{ fontSize: 12.5, color: "#71806F", margin: "6px 0 14px" }}>
        Minimal US$1. Saldo masuk tetap dolar di PayPal kampung; di Transparansi
        tercatat nilai rupiah perkiraan
        {konfig?.kursPerkiraan && nominalAngka > 0
          ? ` (US$${nominalAngka} ≈ Rp${Math.round(nominalAngka * konfig.kursPerkiraan).toLocaleString("id-ID")} sebelum fee PayPal)`
          : ""}
        .
      </p>

      {pesan && (
        <div
          role="alert"
          style={{
            fontSize: 13.5, lineHeight: 1.6, borderRadius: 10, padding: "10px 12px", marginBottom: 12,
            color: pesan.jenis === "error" ? "#8C2F1B" : "#0E4D2E",
            background: pesan.jenis === "error" ? "#FAE9E2" : "#E4F2E6",
            border: `1px solid ${pesan.jenis === "error" ? "#F3D9CC" : "#BFE6CC"}`,
          }}
        >
          {pesan.teks}
        </div>
      )}

      {konfig === null && (
        <p style={{ fontSize: 13.5, color: "#71806F", margin: 0 }}>Memuat PayPal…</p>
      )}
      {konfig && !konfig.aktif && (
        <div style={{ fontSize: 13.5, lineHeight: 1.7, color: "#5C4A38" }}>
          <p style={{ margin: "0 0 8px" }}>
            Tombol PayPal otomatis sedang disiapkan. Sementara itu dukungan bisa
            dikirim manual ke akun PayPal resmi:
          </p>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ fontFamily: "monospace", fontSize: 15.5 }}>@ciburialecodigital</strong>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText("@ciburialecodigital");
                setPesan({ jenis: "info", teks: "Handle PayPal disalin." });
              }}
              style={{
                background: "#178A4C", border: "none", color: "white",
                padding: "6px 12px", borderRadius: 8, fontSize: 12.5, fontWeight: 700, cursor: "pointer",
              }}
            >
              SALIN
            </button>
          </div>
        </div>
      )}
      {konfig?.aktif && <div id={`paypal-tombol-${wadahId}`} style={{ minHeight: 48 }} />}
    </div>
  );
}
