"use client";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import dynamic from "next/dynamic";
import { ambilTabelPublik, dataPublikSiap } from "@/lib/data-publik";
import { useBahasa, t as teks } from "@/lib/bahasa";

import { TabType, Kegiatan, Produk, Transaksi, Iklan } from "@/components/home/types";
import Navbar from "@/components/home/Navbar";
import TentangTab from "@/components/home/TentangTab";
const Footer = dynamic(() => import("@/components/home/Footer"));

// Tab selain beranda dimuat terpisah (code splitting): pengunjung
// beranda tidak ikut mengunduh JS marketplace/galeri/proposal/
// transparansi. Chunk-nya baru diambil saat tab itu dibuka.
const PenampungTab = () => <div style={{ minHeight: "60dvh" }} aria-hidden="true" />;
const KegiatanTab = dynamic(() => import("@/components/home/KegiatanTab"), { loading: PenampungTab });
const ProposalTab = dynamic(() => import("@/components/home/ProposalTab"), { loading: PenampungTab });
const TransparansiTab = dynamic(() => import("@/components/home/TransparansiTab"), { loading: PenampungTab });
const MarketplaceTab = dynamic(() => import("@/components/home/MarketplaceTab"), { loading: PenampungTab });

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
  const view = await ambilTabelPublik<TokoPublik>("toko_publik", `select=${KOLOM_TOKO_PUBLIK}`);
  if (!view.error) return view.data ?? [];
  const tabel = await ambilTabelPublik<TokoPublik>("toko", `select=${KOLOM_TOKO_PUBLIK}&status=eq.aktif`);
  if (tabel.error) return null;
  return tabel.data ?? [];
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
  const [iklan, setIklan] = useState<Iklan[]>([]);
  const [dataLoad, setDataLoad] = useState(true);
  const [dataGagal, setDataGagal] = useState(false);
  const searchParams = useSearchParams();
  const [bahasa] = useBahasa();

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

  // Transaksi hanya dipakai tab Proposal. Diambil saat tab itu
  // dibuka (atau sesudah halaman tenang), bukan berebut jaringan
  // dan main thread dengan hero di muatan awal mobile.
  const transaksiDimuat = useRef(false);
  useEffect(() => {
    if (transaksiDimuat.current) return;
    if (!dataPublikSiap()) { setDataLoad(false); setDataGagal(true); return; }
    let hidup = true;
    const muat = () => {
      if (transaksiDimuat.current) return;
      transaksiDimuat.current = true;
      fetch("/api/transparansi")
        .then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j?.ok ? { data: j.transaksi, error: null } : { data: null, error: true }; })
        .catch(() => ({ data: null, error: true }))
        .then((t) => {
          if (!hidup) return;
          if (t.error) setDataGagal(true);
          setTransaksi((t.data ?? []) as Transaksi[]);
        });
    };
    if (tab === "proposal") { muat(); return () => { hidup = false; }; }
    const idle = window.requestIdleCallback?.(muat, { timeout: 4000 });
    const t = idle === undefined ? setTimeout(muat, 2500) : undefined;
    return () => { hidup = false; if (idle !== undefined) window.cancelIdleCallback?.(idle); if (t) clearTimeout(t); };
  }, [tab]);

  const dataTabDimuat = useRef(false);
  useEffect(() => {
    if (tab !== "kegiatan" && tab !== "marketplace") return;
    if (dataTabDimuat.current) return;
    dataTabDimuat.current = true;
    if (!dataPublikSiap()) { setDataLoad(false); return; }
    (async () => {
      setDataLoad(true);
      const [k, p, tokoPublik, ikl, tj] = await Promise.all([
        ambilTabelPublik<Kegiatan>("kegiatan", "select=id,judul,deskripsi,tanggal,kategori,foto_url,created_at,jam_mulai,jam_selesai,lokasi,foto&order=tanggal.desc"),
        // Tanpa embed toko(*): info toko digabung dari toko_publik di bawah
        // agar kolom sensitif toko tidak ikut terkirim ke browser.
        ambilTabelPublik<Produk>("produk", "select=id,nama,deskripsi,harga,tag,icon,foto_url,stok,aktif,created_at,foto,fotos,toko_id,foto_urls,rating_avg,rating_count,terjual,berat_gram&order=created_at.desc"),
        ambilTokoPublik(),
        ambilTabelPublik<Iklan>("iklan", "select=id,created_at,judul,deskripsi,tipe,mediaUrl,linkTujuan&order=created_at.desc"),
        // Jumlah terjual dihitung server dari pesanan terbayar.
        fetch("/api/marketplace/terjual").then(async (r) => { const j = await r.json().catch(() => null); return r.ok && j?.ok ? { data: j.terjual as Record<string, number>, error: null } : { data: null, error: true }; }).catch(() => ({ data: null, error: true })),
      ]);
      if (k.error || p.error || ikl.error || tj.error || tokoPublik === null) setDataGagal(true);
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
      setIklan((ikl.data ?? []) as Iklan[]);
      setDataLoad(false);
    })();
  }, [tab]);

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
    if (!dataPublikSiap()) return;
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

  return (
    <main style={{ minHeight: "100dvh" }}>
      <Navbar tab={tab} checkout={checkout} scrolled={scrolled} onNavigate={go} />

      {dataGagal && (
        <p role={dataGagal ? "alert" : "status"} style={{ margin: 0, padding: "10px 20px", textAlign: "center", fontSize: 13, fontWeight: 600, background: dataGagal ? "var(--warna-peringatan-latar)" : "var(--warna-permukaan-lembut)", color: dataGagal ? "var(--warna-peringatan)" : "var(--warna-teks-lembut)" }}>
{teks(bahasa, "Sebagian data gagal dimuat. Yang tampil hanya data yang berhasil diambil; coba muat ulang halaman.", "Some data failed to load. Only successfully loaded data is shown; please reload the page.")}
        </p>
      )}

      {tab === "tentang" && !checkout && (
        <TentangTab onNavigate={go} onPaymentSuccess={handlePaymentSuccess} />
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