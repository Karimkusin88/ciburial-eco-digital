"use client";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, CreditCard, Store, AlertTriangle, Smartphone, User } from "@/components/ui/IkonTangan";
import "../globals.css";

export default function SellerLoginPage() {
  const router = useRouter();
  const [loginMethod, setLoginMethod] = useState<"nfc" | "wa">("nfc");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const nfcRef = useRef<any>(null);

  // WA Login State: kode OTP, atau nomor + password yang diatur sendiri
  // dari dashboard. Lupa password = masuk pakai OTP, reset di dashboard.
  const [waMode, setWaMode] = useState<"otp" | "password">("otp");
  const [loginStep, setLoginStep] = useState<"phone" | "otp">("phone");
  const [loginForm, setLoginForm] = useState({ no_wa: "", otp: "", password: "" });
  const [loginLoading, setLoginLoading] = useState(false);
  const [nfcTantangan, setNfcTantangan] = useState("");
  const [nfcOtp, setNfcOtp] = useState("");
  const [nfcWaAkhir, setNfcWaAkhir] = useState("");

  async function startNFC() {
    if (!("NDEFReader" in window)) {
      setError("HP atau browser ini tidak bisa membaca e-KTP. Pakai Chrome di Android yang ada NFC-nya, atau masuk dengan nomor WhatsApp.");
      return;
    }

    try {
      setError("");
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);

      ndef.addEventListener("reading", async ({ serialNumber }: any) => {
        const uid = serialNumber.replace(/:/g, "").toUpperCase();
        stopNFC();
        
        try {
          const res = await fetch("/api/seller/login-nfc", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nfc_id: uid }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok || !data?.ok) {
            setError(data?.error || "e-KTP ini belum terdaftar sebagai penjual. Hubungi admin kampung untuk didaftarkan.");
            return;
          }
          if (data.perlu_otp && data.tantangan_nfc) {
            setNfcTantangan(data.tantangan_nfc);
            setNfcWaAkhir(data.no_wa_akhir || "");
            setNfcOtp("");
            return;
          }
          router.push("/seller/dashboard");
        } catch (err: any) {
          setError(`Gagal memeriksa kartu: ${err.message}`);
        }
      });
    } catch (err: any) {
      setScanning(false);
      setError(`Gagal menyalakan pembaca kartu: ${err.message}`);
    }
  }

  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch {}
    setScanning(false);
  }

  async function handleVerifyNfcOtp() {
    if (!nfcTantangan || nfcOtp.length !== 6) return;
    setLoginLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/seller-verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tantangan_nfc: nfcTantangan, otp: nfcOtp }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.message || "Kode verifikasi tidak cocok. Periksa lagi kodenya.");
        return;
      }
      router.push("/seller/dashboard");
    } catch {
      setError("Ada gangguan. Coba lagi sebentar lagi.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleSendOtp() {
    if (!loginForm.no_wa) return;
    setLoginLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/seller-send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_wa: loginForm.no_wa })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Kode masuk gagal dikirim. Coba lagi sebentar lagi.");
        setLoginLoading(false);
        return;
      }
      setLoginForm(prev => ({ ...prev, otp: "" }));
      setLoginStep("otp");
    } catch (err: any) {
      setError("Ada gangguan. Coba lagi sebentar lagi.");
    }
    setLoginLoading(false);
  }

  async function handleVerifyOtp() {
    if (loginForm.otp.length !== 6) return;
    setLoginLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/seller-verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_wa: loginForm.no_wa, otp: loginForm.otp })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Kode masuk tidak cocok. Periksa lagi kodenya.");
        setLoginLoading(false);
        return;
      }
      
      router.push("/seller/dashboard");
    } catch (err: any) {
      setError("Ada gangguan. Coba lagi sebentar lagi.");
      setLoginLoading(false);
    }
  }

  async function handleLoginPassword() {
    if (!loginForm.no_wa || !loginForm.password) return;
    setLoginLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/seller-login-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ no_wa: loginForm.no_wa, password: loginForm.password })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.message || "Nomor WhatsApp atau password salah.");
        setLoginLoading(false);
        return;
      }
      router.push("/seller/dashboard");
    } catch (err: any) {
      setError("Ada gangguan. Coba lagi sebentar lagi.");
      setLoginLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[var(--warna-latar)] flex flex-col font-sans">
      <header className="p-4 flex items-center gap-4">
        <button onClick={() => router.push("/")} className="w-11 h-11 rounded-full bg-[var(--warna-permukaan)] shadow-sm flex items-center justify-center text-[var(--warna-utama)]">
          <ArrowLeft size={21.5} />
        </button>
        <span className="font-bold text-[var(--warna-teks)]">Kembali</span>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-md mx-auto w-full text-center">
        <div className="w-20 h-20 bg-[var(--warna-utama-pekat)] rounded-full flex items-center justify-center text-white mb-6 ">
          <Store size={37.5} />
        </div>
        
        <h1 className="fnt text-3xl font-bold text-[var(--warna-teks)] mb-2">Masuk sebagai penjual</h1>
        <p className="text-[var(--warna-teks-lembut)] mb-8 text-[16.5px]">
          Untuk penjual warga Ciburial yang sudah didaftarkan admin: tempel e-KTP di belakang HP lalu masukkan kode verifikasi WhatsApp toko, atau masuk dengan nomor WhatsApp terdaftar pakai kode OTP / password.
        </p>
        <p className="text-[var(--warna-teks-lembut)] -mt-4 mb-8 text-[14.5px]">
          Belum terdaftar atau butuh bantuan marketplace? Email <a href="mailto:marketplace@ciburial.org" className="font-bold text-[var(--warna-utama)]">marketplace@ciburial.org</a>
        </p>

        {error && (
          <div className="w-full bg-[var(--warna-bahaya-latar)] border border-[var(--warna-garis)] text-[var(--warna-bahaya)] p-4 rounded-xl mb-6 text-sm flex items-start gap-3 text-left">
            <AlertTriangle size={19.5} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {/* Tab Switcher */}
        <div className="w-full bg-[var(--warna-permukaan)] p-1 rounded-2xl flex mb-8 shadow-sm border border-[var(--warna-garis)]">
          <button 
            onClick={() => { setLoginMethod("nfc"); setError(""); }}
            className={`flex-1 py-3 min-h-[44px] text-sm font-bold rounded-xl transition-all ${loginMethod === "nfc" ? "bg-[var(--warna-utama-pekat)] text-white shadow-md" : "text-[var(--warna-teks-lembut)]"}`}
          >
            e-KTP
          </button>
          <button 
            onClick={() => { setLoginMethod("wa"); setError(""); }}
            className={`flex-1 py-3 min-h-[44px] text-sm font-bold rounded-xl transition-all ${loginMethod === "wa" ? "bg-[var(--warna-utama-pekat)] text-white shadow-md" : "text-[var(--warna-teks-lembut)]"}`}
          >
            Nomor WA
          </button>
        </div>

        {loginMethod === "nfc" && (
          <>
            <button 
              onClick={scanning ? stopNFC : startNFC}
              className={`w-full py-4 rounded-2xl font-bold text-[17.5px] flex items-center justify-center gap-3 transition-all ${
                scanning 
                  ? "bg-[var(--warna-bahaya-latar)] text-[var(--warna-bahaya)] border-2 border-[var(--warna-bahaya)]"
                  : "btn-heroic"
              }`}
            >
              <CreditCard size={21.5} className={scanning ? "animate-pulse" : ""} />
              {scanning ? "Batal" : "Tempel e-KTP"}
            </button>

            <div className="mt-6"><AnimasiTempelKartu scanning={scanning} label="Penjual" /><p className="text-[var(--warna-utama)] font-semibold mt-2">{scanning ? "Tempelkan e-KTP di belakang HP, tahan sampai terbaca…" : "Aktifkan pemindai lalu tempelkan e-KTP"}</p></div>
            {nfcTantangan && (
              <div className="w-full bg-[var(--warna-permukaan)] p-6 rounded-2xl shadow-sm border border-[var(--warna-garis)] text-left mt-6">
                <label className="block text-[13.5px] font-bold text-[var(--warna-utama)] mb-2">Kode verifikasi dari WhatsApp toko{nfcWaAkhir ? ` (…${nfcWaAkhir})` : ""}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="6 angka"
                  maxLength={6}
                  value={nfcOtp}
                  onChange={e => setNfcOtp(e.target.value.replace(/\D/g, ""))}
                  className="w-full p-4 rounded-xl border-2 border-[var(--warna-garis)] text-[21.5px] text-center tracking-[0.5em] font-bold outline-none transition-all focus:border-[var(--warna-aksi)] mb-4"
                />
                <button
                  onClick={handleVerifyNfcOtp}
                  disabled={loginLoading || nfcOtp.length < 6}
                  className="w-full btn-heroic py-4 rounded-xl font-bold text-[16.5px] disabled:opacity-50"
                >
                  {loginLoading ? "Memeriksa…" : "Periksa kode & masuk"}
                </button>
              </div>
            )}
          </>
        )}

        {loginMethod === "wa" && (
          <div className="w-full bg-[var(--warna-permukaan)] p-6 rounded-2xl shadow-sm border border-[var(--warna-garis)] text-left">
            <div className="w-full bg-[var(--warna-latar)] p-1 rounded-xl flex mb-6 border border-[var(--warna-garis)]">
              <button
                onClick={() => { setWaMode("otp"); setLoginStep("phone"); setError(""); }}
                className={`flex-1 py-2.5 min-h-[44px] text-sm font-bold rounded-lg transition-all ${waMode === "otp" ? "bg-[var(--warna-utama-pekat)] text-white" : "text-[var(--warna-teks-lembut)]"}`}
              >
                Kode OTP
              </button>
              <button
                onClick={() => { setWaMode("password"); setError(""); }}
                className={`flex-1 py-2.5 min-h-[44px] text-sm font-bold rounded-lg transition-all ${waMode === "password" ? "bg-[var(--warna-utama-pekat)] text-white" : "text-[var(--warna-teks-lembut)]"}`}
              >
                Password
              </button>
            </div>
            {waMode === "password" ? (
              <div>
                <label className="block text-[13.5px] font-bold text-[var(--warna-utama)] mb-2">Nomor WhatsApp terdaftar</label>
                <input
                  type="tel"
                  autoComplete="username"
                  placeholder="Contoh: 08123456789"
                  value={loginForm.no_wa}
                  onChange={e => setLoginForm({...loginForm, no_wa: e.target.value})}
                  className="w-full p-4 rounded-xl border-2 border-[var(--warna-garis)] text-[16.5px] outline-none transition-all focus:border-[var(--warna-aksi)] mb-4"
                />
                <label className="block text-[13.5px] font-bold text-[var(--warna-utama)] mb-2">Password penjual</label>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Password yang diatur di dashboard"
                  value={loginForm.password}
                  onChange={e => setLoginForm({...loginForm, password: e.target.value})}
                  onKeyDown={e => { if (e.key === "Enter") handleLoginPassword(); }}
                  className="w-full p-4 rounded-xl border-2 border-[var(--warna-garis)] text-[16.5px] outline-none transition-all focus:border-[var(--warna-aksi)] mb-6"
                />
                <button
                  onClick={handleLoginPassword}
                  disabled={loginLoading || !loginForm.no_wa || !loginForm.password}
                  className="w-full btn-heroic py-4 rounded-xl font-bold text-[16.5px] disabled:opacity-50"
                >
                  {loginLoading ? "Memeriksa…" : "Masuk"}
                </button>
                <p className="text-[13.5px] text-center text-[var(--warna-teks-lembut)] mt-4">
                  Belum punya password atau lupa?{" "}
                  <span onClick={() => { setWaMode("otp"); setLoginStep("phone"); setError(""); }} className="text-[var(--warna-aksi)] font-bold cursor-pointer inline-flex items-center min-h-[44px]">Masuk pakai kode OTP</span>
                  , lalu atur password di dashboard.
                </p>
              </div>
            ) : loginStep === "phone" ? (
              <div>
                <label className="block text-[13.5px] font-bold text-[var(--warna-utama)] mb-2">Nomor WhatsApp</label>
                <input 
                  type="tel" 
                  placeholder="Contoh: 08123456789" 
                  value={loginForm.no_wa}
                  onChange={e => setLoginForm({...loginForm, no_wa: e.target.value})}
                  className="w-full p-4 rounded-xl border-2 border-[var(--warna-garis)] text-[16.5px] outline-none transition-all focus:border-[var(--warna-aksi)] mb-6"
                />
                <button 
                  onClick={handleSendOtp}
                  disabled={loginLoading || !loginForm.no_wa}
                  className="w-full btn-heroic py-4 rounded-xl font-bold text-[16.5px] disabled:opacity-50"
                >
                  {loginLoading ? "Memeriksa nomor…" : "Kirim kode masuk"}
                </button>
              </div>
            ) : (
              <div>
                <label className="block text-[13.5px] font-bold text-[var(--warna-utama)] mb-2">Kode masuk dari WhatsApp</label>
                <input 
                  type="text" 
                  placeholder="6 angka" 
                  maxLength={6}
                  value={loginForm.otp}
                  onChange={e => setLoginForm({...loginForm, otp: e.target.value.replace(/\D/g, "")})}
                  className="w-full p-4 rounded-xl border-2 border-[var(--warna-garis)] text-[21.5px] text-center tracking-[0.5em] font-bold outline-none transition-all focus:border-[var(--warna-aksi)] mb-4"
                />
                <p className="text-[13.5px] text-center text-[var(--warna-teks-lembut)] mb-6">
                  Kode dikirim ke WhatsApp {loginForm.no_wa} <br/>
                  <span onClick={() => setLoginStep("phone")} className="text-[var(--warna-aksi)] font-bold cursor-pointer inline-flex items-center min-h-[44px] mt-1">Ganti Nomor</span>
                </p>
                <button 
                  onClick={handleVerifyOtp}
                  disabled={loginLoading || loginForm.otp.length < 6}
                  className="w-full btn-heroic py-4 rounded-xl font-bold text-[16.5px] disabled:opacity-50"
                >
                  {loginLoading ? "Memeriksa…" : "Periksa kode & masuk"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
