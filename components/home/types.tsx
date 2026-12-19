import React from "react";
import { Landmark, Lightbulb, Recycle, Lamp, Leaf, Sprout } from "@/components/ui/IkonTangan";

// Shared types & data for the home page components

export type TabType = "tentang" | "kegiatan" | "proposal" | "transparansi" | "marketplace";

export interface Kegiatan {
  id: string;
  judul: string;
  tanggal: string;
  kategori: string;
  deskripsi: string;
  foto?: string;
  fotos?: string[];
}

export interface Produk {
  id: string;
  nama: string;
  deskripsi: string;
  harga: number;
  tag: string;
  icon: React.ReactNode | string;
  foto?: string;
  fotos?: string[];
  toko_id?: string;
  // Info toko publik saja. Nomor WA penjual tidak pernah dikirim ke
  // browser publik (lihat KOLOM_TOKO_PUBLIK di app/page.tsx).
  toko?: {
    nama_toko: string;
  };
  stok?: number | null;
  berat_gram?: number | null;
  rating_avg?: number;
  rating_count?: number;
  // Dihitung server dari pesanan terbayar (/api/marketplace/terjual).
  terjual?: number;
}

export interface Transaksi {
  id: string;
  tanggal: string;
  keterangan: string;
  kategori: string;
  tipe: "masuk" | "keluar";
  jumlah: number;
}

export interface Testimoni {
  id: string;
  nama: string;
  jabatan: string;
  pesan: string;
  foto?: string;
  tipe: "tokoh" | "berita";
}

export interface Iklan {
  id: string;
  judul: string;
  deskripsi: string;
  mediaUrl: string;
  tipe: "video" | "foto";
  linkTujuan?: string;
}

export const fRp = (n: number) => "Rp " + n.toLocaleString("id-ID");

export const TABS = [
  { key: "kegiatan" as TabType, label: "Galeri" },
  { key: "proposal" as TabType, label: "Proposal" },
  { key: "transparansi" as TabType, label: "Transparansi Dana" },
  { key: "marketplace" as TabType, label: "Marketplace" },
];

// Kategori kegiatan: sama persis 7 kategori admin/kalender
// (app/admin/kalender/page.tsx). Warna pasangan token status
// DESAIN-CIBURIAL.md, bukan hex liar. Kategori lama di database
// (kemerdekaan/update-kampung) jatuh ke label "Lainnya" di pemakai.
export const KAT_CFG: Record<string, { label: string; bg: string; color: string }> = {
  keagamaan: { label: "Keagamaan", bg: "var(--warna-peringatan-latar)", color: "var(--warna-peringatan)" },
  kemasyarakatan: { label: "Kemasyarakatan", bg: "var(--warna-sukses-latar)", color: "var(--warna-sukses)" },
  kesehatan: { label: "Kesehatan", bg: "var(--warna-info-latar)", color: "var(--warna-info)" },
  pendidikan: { label: "Pendidikan", bg: "var(--warna-permukaan-lembut)", color: "var(--warna-tanah)" },
  lingkungan: { label: "Lingkungan", bg: "var(--warna-sukses-latar)", color: "var(--warna-utama-sedang)" },
  olahraga: { label: "Olahraga", bg: "var(--warna-bahaya-latar)", color: "var(--warna-bahaya)" },
  lainnya: { label: "Lainnya", bg: "var(--warna-permukaan-lembut)", color: "var(--warna-teks-lembut)" },
};

export const ALOKASI = [
  { label: "Tiang PJU Stainless", target: 6920000, icon: <Landmark size={19.5} strokeWidth={1.5} />, color: "#2D5A40", desc: "20 Tiang PJU" },
  { label: "Lampu PJU Cobra 50Watt", target: 2100000, icon: <Lightbulb size={19.5} strokeWidth={1.5} />, color: "#4A7C59", desc: "20 pcs Lampu" },
  { label: "Kabel Twisted SR 2x10mm", target: 2900000, icon: <Lamp size={19.5} strokeWidth={1.5} />, color: "#B8943F", desc: "Kabel instalasi 500m" },
  { label: "Semen & Pasir", target: 500000, icon: <Leaf size={19.5} strokeWidth={1.5} />, color: "#1C3A2B", desc: "Material pondasi" },
  { label: "Cetakan PJU", target: 385000, icon: <Recycle size={19.5} strokeWidth={1.5} />, color: "#6B4F3A", desc: "Cetakan cor" },
  { label: "Cat & Material", target: 150000, icon: <Sprout size={19.5} strokeWidth={1.5} />, color: "#8A7065", desc: "Cat & pendukung lainnya" },
];

// Data publik (kegiatan, transaksi, testimoni, iklan) hanya dari
// database. Tidak ada data contoh bawaan: bila database kosong atau
// gagal dimuat, halaman menampilkan keadaan kosong/gagal apa adanya.
