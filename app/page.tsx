"use client";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { supabase, isSupabaseReady } from "@/lib/supabase";

import { TabType, Kegiatan, Produk, Transaksi, Testimoni, Iklan, ALOKASI } from "@/components/home/types";
import Navbar from "@/components/home/Navbar";
import TentangTab from "@/components/home/TentangTab";
import KegiatanTab from "@/components/home/KegiatanTab";
import ProposalTab from "@/components/home/ProposalTab";
import TransparansiTab from "@/components/home/TransparansiTab";
import MarketplaceTab from "@/components/home/MarketplaceTab";
import Footer from "@/components/home/Footer";

// Kolom toko yang aman tampil publik. nfc_uid/nfc_uid_hash/no_wa/saldo
// TIDAK PERNAH diambil browser publik (dulu bocor lewat toko(*)).
const KOLOM_TOKO_PUBLIK = "id,nama_toko,deskripsi,foto_toko,status";
type TokoPublik = {
  id: string; nama_toko: string;
  deskripsi?: string | null; foto_toko?: string | null; status: string;
};

/**
 * Daftar toko aktif untuk marketplace. Sumber utama view toko_publik
 * (supabase/kunci-toko.sql). Sebelum SQL itu dijalankan view belum ada,
 * jadi fallback ke tabel toko dengan kolom aman saja + status aktif.
 * null = kedua jalur gagal (pemanggil menampilkan produk tanpa info toko,
 * bukan mengosongkan marketplace).
 */
async function ambilTokoPublik(): Promise<TokoPublik[] | null> {
  const view = await supabase.from("toko_publik").select(KOLOM_TOKO_PUBLIK);
  if (!view.error) return (view.data ?? []) as TokoPublik[];
  const tabel = await supabase.from("toko").select(KOLOM_TOKO_PUBLIK).eq("status", "aktif");
  if (tabel.error) return null;
  return (tabel.data ?? []) as TokoPublik[];
}

export default function Home() {
  const [tab, setTab] = useState<TabType>("tentang");
  const [checkout, setCheckout] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Tanpa data contoh: mulai kosong, isi hanya dari database. Keadaan
  // memuat/gagal/kosong ditampilkan apa adanya (lihat bilah status).
  const [kegiatan, setKegiatan] = useState<Kegiatan[]>([]);
  const [produk, setProduk] = useState<Produk[]>([]);
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [testimoni, setTestimoni] = useState<Testimoni[]>([]);
  const [iklan, setIklan] = useState<Iklan[]>([]);
  const [dataLoad, setDataLoad] = useState(true);
  const [dataGagal, setDataGagal] = useState(false);
  const searchParams = useSearchParams();

  // Undangan/reset Supabase Auth mendarat di beranda dengan token di hash;
  // teruskan ke halaman atur password admin (token tetap di hash, tidak disimpan).
  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const type = params.get("type");
    if (params.get("access_token") && (type === "invite" || type === "recovery")) {
      window.location.replace(`/admin/atur-password${window.location.hash}`);
    }
  }, []);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", f);
    return () => window.removeEventListener("scroll", f);
  }, []);

  useEffect(() => {
    if (!isSupabaseReady()) { setDataLoad(false); setDataGagal(true); return; }
    (async () => {
      setDataLoad(true);
      const [k, p, t, tokoPublik, tm, ikl, tj] = await Promise.all([
        supabase.from("kegiatan").select("*").order("tanggal", { ascending: false }),
        // Tanpa embed toko(*): info toko digabung dari toko_publik di bawah
        // agar kolom sensitif toko tidak ikut terkirim ke browser.
        supabase.from("produk").select("*").order("created_at", { ascending: false }),
        fetch("/api/transparansi").then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j?.ok ? { data: j.transaksi, error: null } : { data: null, error: true }; }).catch(() => ({ data: null, error: true })),
        ambilTokoPublik(),
        supabase.from("testimoni").select("*").order("created_at", { ascending: false }),
        supabase.from("iklan").select("*").order("created_at", { ascending: false }),
        // Jumlah terjual dihitung server dari pesanan terbayar.
        fetch("/api/marketplace/terjual").then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j?.ok ? { data: j.terjual as Record<string, number>, error: null } : { data: null, error: true }; }).catch(() => ({ data: null, error: true })),
      ]);
      setDataGagal(Boolean(k.error || p.error || t.error || tm.error || ikl.error || tj.error || tokoPublik === null));
      setKegiatan((k.data ?? []) as Kegiatan[]);
      // Bila daftar toko aktif berhasil dimuat, produk milik toko
      // nonaktif/terhapus disembunyikan. Bila gagal dimuat, produk tetap
      // tampil tanpa nama toko (jangan kosongkan marketplace).
      const peta = tokoPublik ? new Map(tokoPublik.map((x) => [x.id, x])) : null;
      setProduk(((p.data ?? []) as Produk[])
        .filter((pr) => !peta || !pr.toko_id || peta.has(pr.toko_id))
        .map((pr) => ({
          ...pr,
          terjual: tj.data?.[pr.id] ?? 0,
          toko: pr.toko_id && peta ? peta.get(pr.toko_id) : undefined,
        })));
      setTransaksi((t.data ?? []) as Transaksi[]);
      setTestimoni((tm.data ?? []) as Testimoni[]);
      setIklan((ikl.data ?? []) as Iklan[]);
      setDataLoad(false);
    })();
  }, []);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["tentang", "kegiatan", "proposal", "transparansi", "marketplace"].includes(tabParam)) {
      setTab(tabParam as TabType);
    } else if (!tabParam) {
      // Reset to default tab when no tab param (e.g., navigating to "/" from "/?tab=marketplace")
      setTab("tentang");
    }
  }, [searchParams]);

  const go = (t: TabType) => { 
    setTab(t); 
    setCheckout(false); 
  };

  // Pencatatan resmi transaksi dilakukan webhook Midtrans di server
  // (service role). Browser TIDAK menambah transaksi optimistis — itu
  // membuat angka transparansi dobel begitu webhook masuk. Di sini cukup
  // muat ulang transaksi dari database (webhook bisa telat beberapa
  // detik, jadi coba sekali lagi setelah jeda singkat).
  const handlePaymentSuccess = async (_total: number, _isMkt: boolean, _orderId: string, _payType: string) => {
    if (!isSupabaseReady()) return;
    const muat = async () => {
      try {
        const r = await fetch("/api/transparansi");
        const j = await r.json().catch(() => null);
        if (r.ok && j?.ok) setTransaksi(j.transaksi as Transaksi[]);
      } catch { /* abaikan, coba lagi di jeda berikutnya */ }
    };
    await muat();
    setTimeout(() => { void muat(); }, 3000);
  };

  // keuangan
  const totMasuk = transaksi.filter(t => t.tipe === "masuk").reduce((s, t) => s + t.jumlah, 0);
  const totKeluar = transaksi.filter(t => t.tipe === "keluar").reduce((s, t) => s + t.jumlah, 0);
  const saldo = totMasuk - totKeluar;
  const totTarget = ALOKASI.reduce((s, a) => s + a.target, 0); // 250.000.000

  return (
    <main style={{ minHeight: "100dvh" }}>
      <Navbar tab={tab} checkout={checkout} scrolled={scrolled} onNavigate={go} />

      {dataGagal && (
        <p role={dataGagal ? "alert" : "status"} style={{ margin: 0, padding: "10px 20px", textAlign: "center", fontSize: 13, fontWeight: 600, background: dataGagal ? "var(--warna-peringatan-latar)" : "var(--warna-permukaan-lembut)", color: dataGagal ? "var(--warna-peringatan)" : "var(--warna-teks-lembut)" }}>
"Sebagian data gagal dimuat. Yang tampil hanya data yang berhasil diambil; coba muat ulang halaman."
        </p>
      )}

      {tab === "tentang" && !checkout && (
        <TentangTab onNavigate={go} testimoni={testimoni} transaksi={transaksi} onPaymentSuccess={handlePaymentSuccess} />
      )}

      {tab === "kegiatan" && (
        <KegiatanTab kegiatan={kegiatan} dataLoad={dataLoad} />
      )}

      {tab === "proposal" && (
        <ProposalTab transaksi={transaksi} />
      )}

      {tab === "transparansi" && (
        <TransparansiTab />
      )}

      {tab === "marketplace" && (
        <MarketplaceTab 
          produk={produk} 
          iklan={iklan}
          dataLoad={dataLoad} 
          checkout={checkout} 
          setCheckout={setCheckout} 
          onPaymentSuccess={handlePaymentSuccess}
        />
      )}

      <Footer onNavigate={go} />
    </main>
  );
}