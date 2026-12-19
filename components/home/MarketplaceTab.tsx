"use client";
import { Produk, Iklan, fRp } from "./types";
import { ambilSnap } from "@/lib/muat-snap";
import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { playSound } from "@/lib/sound";
import { hitungPilihanOngkir, beratDitagihKg, BERAT_DEFAULT_GRAM, type PilihanOngkir } from "@/lib/ongkir";
import { Home, TreePine, Package, Truck, CheckCircle, Search, MapPin, ShoppingCart, FileText, Lock, Trash2, Store, ChevronLeft, ChevronRight, Star, LayoutGrid, Soup, Leaf, Smartphone, Gift, Wheat, Plus, History, Basket, FlowerPot, Shirt, Wrench } from "@/components/ui/IkonTangan";
import { KATEGORI_PRODUK, normalisasiKategoriProduk, labelKategoriProduk } from "@/lib/kategori-produk";

interface MarketplaceTabProps {
  produk: Produk[];
  iklan?: Iklan[];
  dataLoad: boolean;
  checkout: boolean;
  setCheckout: (val: boolean) => void;
  onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
}

// Tipe data untuk item di keranjang
interface CartItem extends Produk {
  qty: number;
  selected?: boolean;
  catatan?: string;
}

interface OrderForm {
  nama: string;
  no_wa: string;
  alamat: string;
  desa: string;
  kecamatan: string;
  kota: string;
  provinsi: string;
  kode_pos: string;
  ekspedisi: string;
  catatan: string;
  metode_kirim: "ambil_sendiri" | "kurir_kampung" | "ekspedisi";
  metode_bayar: "qris" | "gopay" | "shopeepay" | "va_bca" | "va_bni" | "va_bri" | "va_mandiri";
}

// Ongkir tampil langsung sebelum bayar, ala Tokopedia: ambil sendiri
// gratis, kurir kampung hanya melayani sebagian area Bungbulang
// tetap Rp5.000, ekspedisi dihitung
// dari berat + kode pos memakai tabel tarif kampung (lib/ongkir.ts,
// bisa diubah admin) — bukan tarif resmi ekspedisi, dan server
// menghitung ulang angka finalnya saat pesanan dibuat.
const METODE_KIRIM = [
  { v: "ambil_sendiri", l: <><Home size={14.5} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Ambil Sendiri di Pos Kampung</>, harga: 0, catatan: "Gratis" },
  { v: "kurir_kampung", l: <><Truck size={14.5} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Kurir Kampung hanya melayani sebagian area Bungbulang</>, harga: 5000, catatan: "+Rp 5.000" },
  { v: "ekspedisi", l: <><Package size={14.5} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Ekspedisi</>, harga: 0, catatan: "Ongkir tampil di bawah" },
];

const METODE_BAYAR = [
  { v: "qris", l: "QRIS", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_QRIS.svg" alt="QRIS" style={{ height: 18.5, objectFit: "contain" }} />, grup: "E-Wallet & QRIS" },
  { v: "gopay", l: "GoPay", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/8/86/Gopay_logo.svg" alt="GoPay" style={{ height: 18.5, objectFit: "contain" }} />, grup: "E-Wallet & QRIS" },
  { v: "shopeepay", l: "ShopeePay", icon: <svg viewBox="0 0 140 30" style={{ height: 18.5 }}><text x="70" y="22" fontFamily="sans-serif" fontWeight="800" fontSize="20" fill="#C4533A" textAnchor="middle">ShopeePay</text></svg>, grup: "E-Wallet & QRIS" },
  { v: "va_bca", l: "Virtual Account BCA", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg" alt="BCA" style={{ height: 18.5, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_bni", l: "Virtual Account BNI", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/f/f0/Bank_Negara_Indonesia_logo_%282004%29.svg" alt="BNI" style={{ height: 18.5, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_bri", l: "Virtual Account BRI", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/2/2e/BRI_2020.svg" alt="BRI" style={{ height: 18.5, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_mandiri", l: "Virtual Account Mandiri", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg" alt="Mandiri" style={{ height: 18.5, objectFit: "contain" }} />, grup: "Transfer Bank" },
];

const emptyOrder: OrderForm = {
  nama: "", no_wa: "", alamat: "", desa: "", kecamatan: "Bungbulang", kota: "Garut", provinsi: "Jawa Barat", kode_pos: "", ekspedisi: "", catatan: "",
  metode_kirim: "ambil_sendiri", metode_bayar: "qris",
};

// Ikon tiap kategori baku digambar beda, satu keluarga gambar
// tangan Ciburial (components/ui/IkonTangan.tsx) — tidak ada lagi
// ikon paket yang sama untuk semua kategori tak dikenal.
const IKON_KATEGORI: Record<string, typeof LayoutGrid> = {
  semua: LayoutGrid,
  "makanan-minuman": Soup,
  "hasil-bumi": Wheat,
  "tanaman-hias": FlowerPot,
  kerajinan: Basket,
  eco: Leaf,
  hampers: Gift,
  fashion: Shirt,
  elektronik: Smartphone,
  jasa: Wrench,
  lainnya: Package,
};
function ikonKategori(nilai: string) {
  return IKON_KATEGORI[nilai] ?? Package;
}

// Stok null/kosong = selalu tersedia; angka 0 = habis, tidak bisa
// masuk keranjang, checkout, apalagi minta pembayaran (server juga
// menolaknya di /api/pesanan/buat).
const stokTerbatas = (p: { stok?: number | null }) =>
  p.stok !== null && p.stok !== undefined && Number.isFinite(Number(p.stok));
const stokHabis = (p: { stok?: number | null }) => stokTerbatas(p) && Number(p.stok) <= 0;
const stokKurang = (item: CartItem) => stokTerbatas(item) && item.qty > Number(item.stok);


// Nama toko resmi kampung: "Ciburial Official" (bukan "Warga
// Ciburial" — data lama yang masih memakai nama itu ditampilkan
// dengan nama resmi).
const namaTokoResmi = (nama?: string | null) =>
  !nama || nama.trim().toLowerCase() === "warga ciburial" ? "Ciburial Official" : nama;

function ProductCard({ p, photos, sellerName, onDetail, onAddToCart }: any) {
  const foto = photos?.find(Boolean);
  const habis = stokHabis(p);
  const coret = Number(p.harga_coret) > Number(p.harga) ? Number(p.harga_coret) : 0;
  const diskon = coret ? Math.round((1 - Number(p.harga) / coret) * 100) : 0;
  const terjual = Number(p.terjual) > 0 ? Number(p.terjual) : 0;
  return (
    <article className="mp-kartu" onClick={onDetail} style={{ cursor: "pointer" }}>
      <div style={{ position: "relative" }}>
        {foto ? (
          <img src={foto} alt={p.nama} className="mp-foto" loading="lazy" />
        ) : (
          <div className="mp-foto" style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-lembut)" }}>
            <Package size={44.5} strokeWidth={1.2} />
          </div>
        )}
        {diskon > 0 && !habis && (
          <span style={{ position: "absolute", top: 0, left: 0, background: "var(--warna-bahaya)", color: "#FFFDF8", fontSize: 11.5, fontWeight: 800, padding: "3px 8px", borderRadius: "0 0 8px 0" }}>
            {diskon}%
          </span>
        )}
        {habis && (
          <span style={{ position: "absolute", inset: 0, background: "rgba(250,247,241,.72)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span className="mp-badge mp-badge-habis">Stok habis</span>
          </span>
        )}
        {!habis && (
          <button type="button" aria-label={`Tambah ${p.nama} ke keranjang`} title="Tambah ke keranjang"
            onClick={(e) => { e.stopPropagation(); onAddToCart(); }}
            style={{ position: "absolute", right: 8, bottom: 8, width: 36, height: 36, borderRadius: "50%", border: "none", background: "var(--warna-aksi)", color: "#FFFDF8", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", boxShadow: "0 4px 12px rgba(28,58,43,.28)" }}>
            <Plus size={19.5} />
          </button>
        )}
      </div>
      <div className="mp-isi">
        <div className="mp-nama" style={{ fontSize: 13.5, fontWeight: 500, minHeight: 34 }}>{p.nama}</div>
        <div className="mp-harga" style={{ marginTop: 2, paddingTop: 0, fontSize: 15.5 }}>
          {fRp(p.harga)}
          {coret > 0 && (
            <span className="mp-harga-coret" style={{ marginLeft: 6, marginRight: 0 }}>{fRp(coret)}</span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, color: "var(--warna-teks-lembut)", flexWrap: "wrap" }}>
          {p.rating_avg > 0 && (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>
              <Star size={11.5} fill="var(--warna-aksen)" color="var(--warna-aksen)" />
              {Number(p.rating_avg).toFixed(1)}{p.rating_count ? ` (${p.rating_count})` : ""}
            </span>
          )}
          <span>{p.rating_avg > 0 ? "· " : ""}{terjual.toLocaleString("id-ID")} terjual</span>
          {p.stok !== null && p.stok !== undefined && (
            <span style={{ color: habis ? "var(--warna-bahaya)" : Number(p.stok) <= 5 ? "var(--warna-peringatan)" : "var(--warna-teks-samar)", fontWeight: Number(p.stok) <= 5 ? 700 : 400 }}>
              {"· "}{habis ? "Habis" : `Stok ${p.stok}`}
            </span>
          )}
        </div>
        <div className="mp-penjual" style={{ fontSize: 11.5, display: "flex", alignItems: "center", gap: 3, minWidth: 0 }}>
          <MapPin size={11.5} style={{ flexShrink: 0 }} />
          <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {p.toko_id ? (
              <a href={`/toko/${p.toko_id}`} onClick={(e) => e.stopPropagation()}
                style={{ color: "inherit", textDecoration: "none" }}>{sellerName}</a>
            ) : sellerName}
            {" · Ciburial"}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function MarketplaceTab({ produk, iklan = [], dataLoad, checkout, setCheckout, onPaymentSuccess }: MarketplaceTabProps) {
  const [search, setSearch] = useState("");
  const [activeKat, setActiveKat] = useState("semua");
  const [urut, setUrut] = useState("sesuai");
  const [stokSaja, setStokSaja] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const sliderRef = useRef<HTMLDivElement>(null);

  // State untuk Keranjang Belanja
  const [cart, setCart] = useState<CartItem[]>([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderForm, setOrderForm] = useState<OrderForm>(emptyOrder);
  const [orderLoading, setOrderLoading] = useState(false);
  const [orderDone, setOrderDone] = useState<{ orderId: string; metode: string; status: "dibayar" | "pending" } | null>(null);
  const [directCheckoutItems, setDirectCheckoutItems] = useState<CartItem[]>([]); // For "Beli Langsung"


  // State untuk Product Detail & Reviews
  const [selectedProduct, setSelectedProduct] = useState<Produk | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [reviews, setReviews] = useState<any[]>([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [newReview, setNewReview] = useState({ order_id: "", no_wa: "", rating: 5, komentar: "" });
  const [submittingReview, setSubmittingReview] = useState(false);
  const [detailQty, setDetailQty] = useState(1);
  const [showReviewForm, setShowReviewForm] = useState(false);

  // Login pembeli (OTP WA) sedang mati: tombol/modalnya disembunyikan.
  // Belanja tetap jalan tanpa akun; status pesanan dicek di /cek-pesanan
  // dengan nomor pesanan + nomor WhatsApp saat memesan.

  // Load keranjang dari localStorage pas komponen pertama kali jalan
  useEffect(() => {
    const savedCart = localStorage.getItem("ciburial_cart");
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart));
      } catch (e) {
        console.error("Gagal load cart", e);
      }
    }
    
  }, []);

  // Simpan keranjang ke localStorage setiap kali ada perubahan di 'cart'
  useEffect(() => {
    localStorage.setItem("ciburial_cart", JSON.stringify(cart));
  }, [cart]);

  // Keranjang lama (localStorage) bisa menyimpan stok basi: segarkan
  // stok/harga dari data produk terbaru, dan item yang stoknya habis
  // otomatis tidak terpilih supaya tidak ikut total/checkout.
  useEffect(() => {
    if (produk.length === 0) return;
    setCart((prev) => {
      let berubah = false;
      const segar = prev.map((item) => {
        const p = produk.find((x) => x.id === item.id);
        if (!p) return item;
        const baru = {
          ...item,
          nama: p.nama,
          harga: p.harga,
          stok: p.stok ?? null,
          berat_gram: p.berat_gram,
          selected: stokHabis(p) ? false : item.selected,
        };
        if (JSON.stringify(baru) !== JSON.stringify(item)) berubah = true;
        return baru;
      });
      return berubah ? segar : prev;
    });
  }, [produk]);

  // Fungsi tambah ke keranjang: stok habis ditolak, jumlah dibatasi stok.
  const addToCart = (p: Produk, qty = 1): boolean => {
    if (stokHabis(p)) {
      alert(`Stok ${p.nama} habis, tidak bisa ditambahkan ke keranjang.`);
      return false;
    }
    const maks = stokTerbatas(p) ? Number(p.stok) : Infinity;
    const sudahAda = cart.find((item) => item.id === p.id)?.qty ?? 0;
    if (sudahAda >= maks) {
      alert(`Stok ${p.nama} tersisa ${maks} dan semuanya sudah ada di keranjangmu.`);
      return false;
    }
    playSound("pop");
    setCart((prev) => {
      const existing = prev.find((item) => item.id === p.id);
      if (existing) {
        return prev.map((item) =>
          item.id === p.id
            ? { ...item, stok: p.stok ?? null, qty: Math.min(maks, item.qty + qty), selected: true }
            : item
        );
      }
      return [...prev, { ...p, qty: Math.min(maks, qty), selected: true }];
    });
    return true;
  };

  // Satu checkout satu toko: kunci toko per item (tanpa toko = kampung).
  const kunciToko = (item: CartItem) => item.toko_id || "kampung";
  const namaTokoItem = (item: CartItem) => namaTokoResmi(item.toko?.nama_toko);
  const cekSatuToko = (items: CartItem[]): string | null => {
    const toko = new Map<string, string>();
    items.forEach((it) => toko.set(kunciToko(it), namaTokoItem(it)));
    if (toko.size <= 1) return null;
    return `Satu pesanan hanya bisa untuk satu toko. Produk pilihanmu berasal dari ${Array.from(toko.values()).join(" dan ")} — selesaikan pesanan satu toko dulu, lalu buat pesanan terpisah untuk toko lainnya.`;
  };

  // Fungsi ubah jumlah barang di keranjang: minimal 1, maksimal stok.
  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const maks = stokTerbatas(item) ? Math.max(1, Number(item.stok)) : Infinity;
          const newQty = Math.min(maks, Math.max(1, item.qty + delta));
          return { ...item, qty: newQty };
        }
        return item;
      })
    );
  };

  // Fungsi hapus dari keranjang
  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  // Hitung total harga keranjang: item stok habis/kurang tidak dihitung.
  const totalCartPrice = cart
    .filter(c => c.selected !== false && !stokKurang(c))
    .reduce((total, item) => total + item.harga * item.qty, 0);

  // Slide banner: promo Marketplace Ciburial sendiri selalu tampil
  // bersandingan dengan iklan warga (video/foto dari database).
  const totalSlide = iklan.length + 1;
  const fotoPromo = produk.filter((x) => x.foto).slice(0, 3);

  // Auto-scroll banner
  useEffect(() => {
    if (totalSlide < 2) return;
    const currentIklan = iklan[activeSlide - 1];

    // Jangan geser otomatis jika slide saat ini adalah video (tunggu event onEnded dari video)
    if (currentIklan && currentIklan.tipe === "video") return;

    const t = setTimeout(() => {
      setActiveSlide(s => (s + 1) % totalSlide);
    }, 4500);
    return () => clearTimeout(t);
  }, [iklan, activeSlide, totalSlide]);

  useEffect(() => {
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: activeSlide * sliderRef.current.offsetWidth, behavior: "smooth" });
      
      // Mengatur pemutaran video: hanya mainkan video pada slide yang aktif dari awal
      const videos = sliderRef.current.querySelectorAll("video");
      videos.forEach((vid) => {
        if (Number(vid.dataset.slide) === activeSlide) {
          vid.currentTime = 0;
          vid.play().catch(e => console.log("Video auto-play dicegah oleh browser", e));
        } else {
          vid.pause();
        }
      });
    }
  }, [activeSlide]);

  // Kategori dinormalkan: "makanan", "Makanan", dan "Food & Beverage"
  // jadi satu "Makanan & Minuman"; urutan mengikuti daftar baku.
  const kategoriAda = new Set(produk.map((p) => normalisasiKategoriProduk(p.tag, p.nama)));
  const kategoriList = [
    { nilai: "semua", label: "Semua" },
    ...KATEGORI_PRODUK.filter((k) => kategoriAda.has(k.nilai)),
  ];
  const filteredProduk = produk.filter(p => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || [p.nama, p.deskripsi, p.tag, labelKategoriProduk(p.tag, p.nama), p.toko?.nama_toko]
      .some((v) => (v ?? "").toLowerCase().includes(q));
    const matchKat = activeKat === "semua" ||
      normalisasiKategoriProduk(p.tag, p.nama) === activeKat;
    const matchStok = !stokSaja || p.stok === null || p.stok === undefined || Number(p.stok) > 0;
    return matchSearch && matchKat && matchStok;
  }).sort((a, b) => {
    if (urut === "murah") return a.harga - b.harga;
    if (urut === "mahal") return b.harga - a.harga;
    if (urut === "rating") return (b.rating_avg ?? 0) - (a.rating_avg ?? 0);
    if (urut === "terlaris") return (Number((b as any).terjual) || 0) - (Number((a as any).terjual) || 0);
    return 0;
  });

  // Use directCheckout items if doing direct purchase, otherwise use cart.
  // Item keranjang yang stoknya habis/kurang dikeluarkan dari checkout;
  // beli langsung yang stoknya habis tetap masuk daftar supaya gerbang
  // stok di bawah menolaknya terang-terangan.
  const itemsForCheckout = directCheckoutItems.length > 0
    ? directCheckoutItems
    : cart.filter(c => c.selected !== false && !stokKurang(c));
  const itemStokBermasalah = itemsForCheckout.filter((it) => stokKurang(it));
  const masalahStok = itemStokBermasalah.length > 0
    ? itemStokBermasalah
        .map((it) => stokHabis(it)
          ? `Stok ${it.nama} habis.`
          : `Stok ${it.nama} tersisa ${it.stok}, tidak cukup untuk ${it.qty} barang.`)
        .join(" ") + " Hapus atau kurangi jumlahnya dulu, baru bisa checkout dan bayar."
    : null;
  const beratTotalGram = itemsForCheckout.filter((it) => !stokKurang(it)).reduce(
    (n, it) => n + (Number((it as any).berat_gram) > 0 ? Number((it as any).berat_gram) : BERAT_DEFAULT_GRAM) * it.qty,
    0
  );
  // Pilihan ekspedisi + ongkir langsung: dari server (termasuk tarif
  // yang diubah admin), cadangan hitung lokal bila server tak terjangkau.
  const [pilihanOngkir, setPilihanOngkir] = useState<PilihanOngkir[]>([]);
  const [ongkirMemuat, setOngkirMemuat] = useState(false);
  useEffect(() => {
    if (orderForm.metode_kirim !== "ekspedisi" || orderForm.kode_pos.replace(/\D/g, "").length !== 5) {
      setPilihanOngkir([]);
      return;
    }
    let batal = false;
    setOngkirMemuat(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/ongkir?kode_pos=${orderForm.kode_pos}&berat_gram=${beratTotalGram}`);
        const data = await res.json().catch(() => null);
        if (!batal && res.ok && Array.isArray(data?.pilihan)) setPilihanOngkir(data.pilihan);
        else if (!batal) setPilihanOngkir(hitungPilihanOngkir(orderForm.kode_pos, beratTotalGram));
      } catch {
        if (!batal) setPilihanOngkir(hitungPilihanOngkir(orderForm.kode_pos, beratTotalGram));
      } finally {
        if (!batal) setOngkirMemuat(false);
      }
    }, 350);
    return () => { batal = true; clearTimeout(t); };
  }, [orderForm.metode_kirim, orderForm.kode_pos, beratTotalGram]);
  // Otomatis pilih yang termurah; pembeli bebas mengganti.
  useEffect(() => {
    if (pilihanOngkir.length > 0 && !pilihanOngkir.some((x) => x.id === orderForm.ekspedisi)) {
      setOrderForm((f) => ({ ...f, ekspedisi: pilihanOngkir[0].id }));
    }
  }, [pilihanOngkir, orderForm.ekspedisi]);
  const ekspedisiTerpilih = pilihanOngkir.find((x) => x.id === orderForm.ekspedisi) ?? null;
  const ongkosKirim =
    orderForm.metode_kirim === "ekspedisi"
      ? ekspedisiTerpilih?.harga ?? 0
      : METODE_KIRIM.find(m => m.v === orderForm.metode_kirim)?.harga || 0;
  const masalahMultiToko = cekSatuToko(itemsForCheckout);
  const checkoutTotal = itemsForCheckout
    .filter((item) => !stokKurang(item))
    .reduce((total, item) => total + item.harga * item.qty, 0);
  const totalBayar = checkoutTotal + ongkosKirim;

  // ─── LOAD REVIEWS ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedProduct) return;
    const loadReviews = async () => {
      setReviewLoading(true);
      try {
        const { data, error } = await supabase
          .from("reviews")
          .select("id,produk_id,nama,rating,komentar,created_at,updated_at")
          .eq("produk_id", selectedProduct.id)
          .order("created_at", { ascending: false });
        if (error) throw error;
        setReviews(data || []);
      } catch (e) {
        console.warn("Gagal load reviews:", e);
      } finally {
        setReviewLoading(false);
      }
    };

    loadReviews();
  }, [selectedProduct]);

  // ─── SUBMIT REVIEW ────────────────────────────────────────────────────
  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    if (!newReview.komentar.trim() || Boolean(newReview.order_id.trim()) !== Boolean(newReview.no_wa.trim())) {
      alert("Isi komentar ulasan, plus nomor pesanan dan nomor WhatsApp saat memesan sebagai bukti beli (atau kosongkan keduanya bila sudah masuk lewat riwayat pembelian).");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/pesanan/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          order_id: newReview.order_id.trim().toUpperCase(),
          no_wa: newReview.no_wa,
          reviews: [{ produk_id: selectedProduct.id, rating: newReview.rating, komentar: newReview.komentar }],
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        alert(data?.error || "Ulasan gagal disimpan.");
        return;
      }
      const { data: segar } = await supabase.from("reviews").select("id,produk_id,nama,rating,komentar,created_at,updated_at").eq("produk_id", selectedProduct.id).order("created_at", { ascending: false });
      if (segar) setReviews(segar);
      setNewReview({ order_id: "", no_wa: "", rating: 5, komentar: "" });
      setShowReviewForm(false);
      alert("Terima kasih, ulasanmu tersimpan.");
    } catch {
      alert("Gagal menghubungi server. Ulasan belum tersimpan.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const prosesCheckout = async () => {
    if (!orderForm.nama.trim()) return alert("Nama wajib diisi!");
    if (orderForm.no_wa.replace(/\D/g, "").length < 9) return alert("No. WhatsApp wajib diisi dengan benar!");
    if (itemsForCheckout.length === 0) return alert("Tidak ada produk yang dipilih untuk dibeli.");
    if (masalahStok) return alert(masalahStok);
    const masalahToko = cekSatuToko(itemsForCheckout);
    if (masalahToko) return alert(masalahToko);
    if (orderForm.metode_kirim !== "ambil_sendiri") {
      if (!orderForm.alamat.trim() || !orderForm.desa.trim() || !orderForm.kecamatan.trim()) {
        return alert("Alamat, desa, dan kecamatan wajib diisi untuk pengiriman.");
      }
      if (orderForm.kode_pos.replace(/\D/g, "").length !== 5) return alert("Kode pos harus 5 digit.");
    }
    if (orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih) {
      return alert("Pilih ekspedisi pengiriman dulu. Isi kode pos tujuan supaya pilihan dan ongkirnya tampil.");
    }

    setOrderLoading(true);
    try {
      // 1) Simpan pesanan di server. Harga/total dihitung server dari DB;
      //    status awal pending. Belum tersimpan = belum ada UI sukses.
      const buatRes = await fetch("/api/pesanan/buat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nama_pembeli: orderForm.nama,
          no_wa: orderForm.no_wa,
          alamat: orderForm.alamat,
          desa: orderForm.desa,
          kecamatan: orderForm.kecamatan,
          kota: orderForm.kota,
          provinsi: orderForm.provinsi,
          kode_pos: orderForm.kode_pos,
          ekspedisi: orderForm.ekspedisi,
          catatan: orderForm.catatan,
          metode_kirim: orderForm.metode_kirim,
          metode_bayar: orderForm.metode_bayar,
          items: itemsForCheckout.map((c) => ({ id: c.id, qty: c.qty, catatan: c.catatan })),
        }),
      });
      const buat = await buatRes.json().catch(() => null);
      if (!buatRes.ok || !buat?.ok || !buat.order_id) {
        alert(buat?.error || "Pesanan gagal disimpan. Periksa isian lalu coba lagi.");
        return;
      }
      const orderId: string = buat.order_id;

      // 2) Token pembayaran untuk pesanan yang sudah tersimpan itu.
      const tokenRes = await fetch("/api/midtrans/tokenize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis: "pesanan", order_id: orderId, no_wa: orderForm.no_wa }),
      });
      const tokenData = await tokenRes.json().catch(() => null);
      const snap = await ambilSnap();
      if (!tokenRes.ok || !tokenData?.token || !snap) {
        // Pesanan sudah tersimpan pending; jangan buat pesanan baru.
        // Layar berikutnya menyediakan tombol bayar ulang untuk nomor ini.
        setCart((prev) => prev.filter((c) => c.selected === false));
        setDirectCheckoutItems([]);
        setShowCart(false);
        setShowCheckout(false);
        setOrderDone({ orderId, metode: orderForm.metode_bayar, status: "pending" });
        return;
      }

      const bersihkanKeranjang = () => {
        if (directCheckoutItems.length === 0) setCart((prev) => prev.filter((c) => c.selected === false));
        setDirectCheckoutItems([]);
        setShowCart(false);
        setShowCheckout(false);
      };
      snap.pay(tokenData.token, {
        onSuccess: (r: any) => {
          // Pembayaran diterima Midtrans; status pesanan menjadi
          // "dibayar" lewat webhook server, bukan klaim browser ini.
          playSound("success");
          onPaymentSuccess?.(totalBayar, true, orderId, r.payment_type || orderForm.metode_bayar);
          bersihkanKeranjang();
          setOrderDone({ orderId, metode: r.payment_type || orderForm.metode_bayar, status: "dibayar" });
        },
        onPending: () => {
          bersihkanKeranjang();
          setOrderDone({ orderId, metode: orderForm.metode_bayar, status: "pending" });
        },
        onError: () => {
          playSound("error");
          bersihkanKeranjang();
          setOrderDone({ orderId, metode: orderForm.metode_bayar, status: "pending" });
        },
        onClose: () => {
          bersihkanKeranjang();
          setOrderDone({ orderId, metode: orderForm.metode_bayar, status: "pending" });
        },
      });
    } catch {
      alert("Error menghubungi server. Pesanan belum tentu tersimpan; periksa koneksi lalu coba lagi.");
    } finally {
      setOrderLoading(false);
    }
  };

  const [bayarUlangSibuk, setBayarUlangSibuk] = useState(false);
  const bayarUlang = async (orderId: string) => {
    setBayarUlangSibuk(true);
    try {
      const res = await fetch("/api/midtrans/tokenize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jenis: "pesanan", order_id: orderId, no_wa: orderForm.no_wa }),
      });
      const data = await res.json().catch(() => null);
      const snap = await ambilSnap();
      if (!res.ok || !data?.token || !snap) {
        alert(data?.error || "Pembayaran belum bisa dimulai. Coba lagi sebentar lagi; nomor pesananmu tetap sama.");
        return;
      }
      snap.pay(data.token, {
        onSuccess: (r: any) => {
          playSound("success");
          onPaymentSuccess?.(totalBayar, true, orderId, r.payment_type || "Midtrans");
          setOrderDone((prev) => prev ? { ...prev, status: "dibayar", metode: r.payment_type || prev.metode } : prev);
        },
        onPending: () => alert("Pembayaranmu masih menunggu. Selesaikan sesuai instruksi pembayaran yang tadi tampil."),
        onError: () => alert("Pembayaran gagal. Kamu bisa coba bayar lagi dari tombol yang sama."),
        onClose: () => {},
      });
    } catch {
      alert("Gagal menghubungi server. Coba lagi sebentar lagi.");
    } finally {
      setBayarUlangSibuk(false);
    }
  };

  // ─── ORDER SUKSES / MENUNGGU BAYAR ────────────────────────────────────
  if (orderDone) {
    const lunas = orderDone.status === "dibayar";
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--warna-latar)", padding: 20 }}>
        <div className="kartu-tenang" style={{ padding: "clamp(24px, 5vw, 36px)", maxWidth: 480, width: "100%", textAlign: "center" }}>
          <div style={{ display: "flex", justifyContent: "center", marginBottom: 14, color: lunas ? "var(--warna-sukses)" : "var(--warna-peringatan)" }}>
            <CheckCircle size={52.5} strokeWidth={1.4} />
          </div>
          <h2 style={{ margin: "0 0 8px", color: "var(--warna-utama)", fontSize: 23.5, fontWeight: 800 }}>
            {lunas ? "Pesanan sudah dibayar" : "Pesanan tersimpan, belum dibayar"}
          </h2>
          <p style={{ color: "var(--warna-teks-lembut)", fontSize: 14.5, margin: "0 0 18px", lineHeight: 1.65 }}>
            {lunas
              ? "Pembayaranmu diterima. Penjual akan memproses pesanan ini."
              : "Bayar dalam 60 menit ya, lewat batas itu pesanan batal otomatis. Jangan buat pesanan baru untuk barang yang sama, bayar pesanan ini lewat tombol di bawah."}
          </p>
          <div style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", borderRadius: 12, padding: "14px 20px", marginBottom: 18 }}>
            <div style={{ fontSize: 12.5, color: "var(--warna-teks-samar)", marginBottom: 4 }}>Nomor pesanan</div>
            <div style={{ fontWeight: 800, fontSize: 17.5, color: "var(--warna-utama)", letterSpacing: "0.04em" }}>{orderDone.orderId}</div>
            <div style={{ fontSize: 12.5, color: "var(--warna-teks-samar)", marginTop: 4 }}>Cara bayar: {orderDone.metode}</div>
          </div>
          <div style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", marginBottom: 20, lineHeight: 1.65, textAlign: "left" }}>
            <p style={{ margin: "0 0 8px" }}>
              Simpan nomor pesanan di atas. Statusnya bisa dicek di{" "}
              <a href="/cek-pesanan" style={{ color: "var(--warna-aksi)", fontWeight: 700 }}>Cek Pesanan</a>{" "}
              dengan nomor pesanan dan nomor WhatsApp yang kamu pakai saat memesan.
            </p>
            <p style={{ margin: 0 }}>
              {orderForm.metode_kirim === "ambil_sendiri"
                ? "Barang diambil di Pos Kampung Ciburial setelah penjual selesai memprosesnya."
                : orderForm.metode_kirim === "kurir_kampung"
                  ? "Barang diantar kurir kampung untuk area Ciburial setelah penjual memprosesnya."
                  : `Barang dikirim lewat ${ekspedisiTerpilih ? `${ekspedisiTerpilih.nama} ${ekspedisiTerpilih.layanan}` : "ekspedisi pilihanmu"}, ongkirnya sudah termasuk total bayar. Nomor resi tampil di Cek Pesanan setelah penjual mengirimnya.`}
            </p>
          </div>
          {!lunas && (
            <button type="button" disabled={bayarUlangSibuk} onClick={() => void bayarUlang(orderDone.orderId)}
              className="mp-tombol-beli" style={{ width: "100%", marginBottom: 10, fontSize: 15.5 }}>
              {bayarUlangSibuk ? "Menyiapkan pembayaran…" : "Bayar sekarang"}
            </button>
          )}
          <button type="button" onClick={() => { setOrderDone(null); setOrderForm(emptyOrder); }}
            style={{ width: "100%", minHeight: 48, borderRadius: 10, background: "var(--warna-permukaan)", color: "var(--warna-utama-sedang)", border: "1px solid var(--warna-garis)", fontSize: 15.5, fontWeight: 700, cursor: "pointer" }}>
            Kembali belanja
          </button>
        </div>
      </div>
    );
  }

  // ─── TAMPILAN CHECKOUT ──────────────────────────────────────────────────
  // Bertahap ala Tokopedia: 1 alamat, 2 pengiriman (ekspedisi + ongkir
  // tampil langsung per pilihan), 3 pembayaran, ringkasan total jelas
  // sebelum bayar.
  if (showCheckout) {
    const inputGaya: React.CSSProperties = {
      width: "100%", minHeight: 48, padding: "10px 12px", borderRadius: 10,
      border: "1.5px solid rgba(46,125,79,.2)", fontSize: 16.5, outline: "none",
      boxSizing: "border-box", fontFamily: "inherit", background: "white",
    };
    const labelGaya: React.CSSProperties = {
      fontSize: 11.5, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em",
      textTransform: "uppercase", display: "block", marginBottom: 4,
    };
    const kartuGaya: React.CSSProperties = {
      background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)",
      border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)",
    };
    const judulLangkah = (n: number, teks: string) => (
      <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 15.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
        <span style={{ width: 26, height: 26, borderRadius: "50%", background: "var(--warna-utama)", color: "#FAF7F1", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 13.5, flexShrink: 0 }}>{n}</span>
        {teks}
      </h4>
    );
    const perluAlamat = orderForm.metode_kirim !== "ambil_sendiri";
    return (
      <div className="pi" style={{ paddingTop: "clamp(64px,10vw,120px)", paddingBottom: 110, minHeight: "100vh", background: "var(--warna-latar)" }}>
        <div style={{ maxWidth: 860, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>
          <button onClick={() => { setShowCheckout(false); setDirectCheckoutItems([]); }} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14.5, fontWeight: 700, color: "#2E7D4F", padding: "6px 0", marginBottom: 16 }}>
            ← Kembali
          </button>
          {masalahMultiToko && (
            <div role="alert" style={{ background: "#FDECEA", color: "#8B2020", border: "1.5px solid rgba(184,72,48,.35)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 13.5, fontWeight: 600, lineHeight: 1.6 }}>
              {masalahMultiToko}
            </div>
          )}
          {masalahStok && (
            <div role="alert" style={{ background: "#FDECEA", color: "#8B2020", border: "1.5px solid rgba(184,72,48,.35)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 13.5, fontWeight: 600, lineHeight: 1.6 }}>
              {masalahStok}
            </div>
          )}
          <h2 className="fnt" style={{ margin: "0 0 6px", color: "#1C3A2B", fontSize: "calc(clamp(24px,4vw,32px) + 0.5px)", fontWeight: 700 }}>Checkout</h2>
          <p style={{ margin: "0 0 24px", fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>
            {itemsForCheckout.length} produk dari {namaTokoItem(itemsForCheckout[0] ?? ({} as CartItem))} · berat total {(beratTotalGram / 1000).toLocaleString("id-ID")} kg
          </p>

          <div style={{ display: "grid", gridTemplateColumns: "1.25fr 1fr", gap: "clamp(16px,3vw,28px)", alignItems: "start" }} className="responsive-grid">
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Langkah 1: alamat */}
              <section style={kartuGaya} aria-label="Alamat pengiriman">
                {judulLangkah(1, "Alamat pengiriman")}
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }} className="responsive-grid">
                    <div>
                      <label style={labelGaya} htmlFor="co-nama">Nama penerima *</label>
                      <input id="co-nama" style={inputGaya} value={orderForm.nama} onChange={e => setOrderForm({ ...orderForm, nama: e.target.value })} placeholder="Nama sesuai identitas" autoComplete="name" />
                    </div>
                    <div>
                      <label style={labelGaya} htmlFor="co-wa">No. WhatsApp *</label>
                      <input id="co-wa" style={inputGaya} type="tel" inputMode="tel" value={orderForm.no_wa} onChange={e => setOrderForm({ ...orderForm, no_wa: e.target.value })} placeholder="08xxxxxxxxxx" autoComplete="tel" />
                    </div>
                  </div>
                  <div>
                    <label style={labelGaya} htmlFor="co-alamat">Alamat lengkap {perluAlamat ? "*" : "(bila diantar/dikirim)"}</label>
                    <textarea id="co-alamat" style={{ ...inputGaya, resize: "none" }} rows={2} value={orderForm.alamat} onChange={e => setOrderForm({ ...orderForm, alamat: e.target.value })} placeholder="Nama jalan, RT/RW, blok/nomor rumah, patokan" autoComplete="street-address" />
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }} className="responsive-grid">
                    <div>
                      <label style={labelGaya} htmlFor="co-desa">Desa/Kelurahan {perluAlamat ? "*" : ""}</label>
                      <input id="co-desa" style={inputGaya} value={orderForm.desa} onChange={e => setOrderForm({ ...orderForm, desa: e.target.value })} placeholder="Contoh: Hanjuang" />
                    </div>
                    <div>
                      <label style={labelGaya} htmlFor="co-kecamatan">Kecamatan {perluAlamat ? "*" : ""}</label>
                      <input id="co-kecamatan" style={inputGaya} value={orderForm.kecamatan} onChange={e => setOrderForm({ ...orderForm, kecamatan: e.target.value })} placeholder="Kecamatan" />
                    </div>
                    <div>
                      <label style={labelGaya} htmlFor="co-kota">Kota/Kabupaten {perluAlamat ? "*" : ""}</label>
                      <input id="co-kota" style={inputGaya} value={orderForm.kota} onChange={e => setOrderForm({ ...orderForm, kota: e.target.value })} placeholder="Contoh: Garut" />
                    </div>
                    <div>
                      <label style={labelGaya} htmlFor="co-provinsi">Provinsi {perluAlamat ? "*" : ""}</label>
                      <input id="co-provinsi" style={inputGaya} value={orderForm.provinsi} onChange={e => setOrderForm({ ...orderForm, provinsi: e.target.value })} placeholder="Contoh: Jawa Barat" />
                    </div>
                  </div>
                  <div style={{ maxWidth: 220 }}>
                    <label style={labelGaya} htmlFor="co-kodepos">Kode pos {perluAlamat ? "*" : ""}</label>
                    <input id="co-kodepos" style={inputGaya} inputMode="numeric" maxLength={5} value={orderForm.kode_pos}
                      onChange={e => setOrderForm({ ...orderForm, kode_pos: e.target.value.replace(/\D/g, "").slice(0, 5) })}
                      placeholder="Contoh: 44165" autoComplete="postal-code" />
                    <div style={{ fontSize: 11.5, color: "var(--warna-teks-samar)", marginTop: 4 }}>Kode pos menentukan ongkir ekspedisi.</div>
                  </div>
                </div>
              </section>

              {/* Langkah 2: pengiriman */}
              <section style={kartuGaya} aria-label="Pilihan pengiriman">
                {judulLangkah(2, "Pengiriman")}
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }} role="radiogroup" aria-label="Metode pengiriman">
                  {METODE_KIRIM.map(m => (
                    <button key={m.v} type="button" role="radio" aria-checked={orderForm.metode_kirim === m.v}
                      onClick={() => setOrderForm({ ...orderForm, metode_kirim: m.v as OrderForm["metode_kirim"] })}
                      style={{ padding: "12px 14px", borderRadius: 12, border: `2px solid ${orderForm.metode_kirim === m.v ? "#2E7D4F" : "rgba(46,125,79,.15)"}`, cursor: "pointer", background: orderForm.metode_kirim === m.v ? "#E8F5EE" : "white", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, textAlign: "left", fontFamily: "inherit" }}>
                      <span style={{ fontSize: 13.5, color: "#1C3A2B", fontWeight: orderForm.metode_kirim === m.v ? 800 : 500 }}>{m.l}</span>
                      <span style={{ fontSize: 13.5, fontWeight: 700, color: "#2E7D4F", whiteSpace: "nowrap" }}>{m.catatan}</span>
                    </button>
                  ))}
                </div>

                {orderForm.metode_kirim === "ekspedisi" && (
                  <div style={{ marginTop: 14 }}>
                    {orderForm.kode_pos.length !== 5 ? (
                      <p style={{ margin: 0, fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                        Isi kode pos tujuan di langkah 1, pilihan ekspedisi dan ongkirnya langsung tampil di sini.
                      </p>
                    ) : ongkirMemuat && pilihanOngkir.length === 0 ? (
                      <p style={{ margin: 0, fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>Menghitung ongkir…</p>
                    ) : pilihanOngkir.length === 0 ? (
                      <p role="alert" style={{ margin: 0, fontSize: 13.5, color: "#8B2020", lineHeight: 1.6 }}>
                        Kode pos {orderForm.kode_pos} belum terjangkau pilihan ekspedisi kami. Periksa lagi kode posnya, atau pilih ambil sendiri/kurir kampung.
                      </p>
                    ) : (
                      <>
                        <div style={{ fontSize: 12.5, color: "var(--warna-teks-lembut)", marginBottom: 8 }}>
                          Tujuan {pilihanOngkir[0].labelZona} · berat ditagih {beratDitagihKg(beratTotalGram)} kg
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 8 }} role="radiogroup" aria-label="Pilihan ekspedisi">
                          {pilihanOngkir.map((x, i) => {
                            const aktif = orderForm.ekspedisi === x.id;
                            return (
                              <button key={x.id} type="button" role="radio" aria-checked={aktif}
                                onClick={() => setOrderForm({ ...orderForm, ekspedisi: x.id })}
                                style={{ padding: "12px 14px", borderRadius: 12, border: `2px solid ${aktif ? "#2E7D4F" : "rgba(46,125,79,.15)"}`, cursor: "pointer", background: aktif ? "#E8F5EE" : "white", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, textAlign: "left", fontFamily: "inherit" }}>
                                <span>
                                  <span style={{ display: "block", fontSize: 14.5, fontWeight: 800, color: "#1C3A2B" }}>
                                    {x.nama} {x.layanan}
                                    {i === 0 && <span style={{ marginLeft: 8, fontSize: 10.5, fontWeight: 800, color: "#2E7D4F", background: "#DCEFE2", borderRadius: 99, padding: "2px 8px", verticalAlign: "middle" }}>TERMURAH</span>}
                                  </span>
                                  <span style={{ display: "block", fontSize: 12.5, color: "var(--warna-teks-lembut)", marginTop: 2 }}>Estimasi sampai {x.estimasi}</span>
                                </span>
                                <span style={{ fontSize: 15.5, fontWeight: 800, color: "#1C3A2B", whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 6 }}>
                                  {fRp(x.harga)}
                                  {aktif && <CheckCircle size={18.5} color="#2E7D4F" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                        <p style={{ margin: "10px 0 0", fontSize: 11.5, color: "var(--warna-teks-samar)", lineHeight: 1.55 }}>
                          Ongkir dari tabel tarif kampung mendekati tarif umum ekspedisi, sudah termasuk total bayar. Bila tarif lapangan berbeda, penjual menghubungimu sebelum barang dikirim.
                        </p>
                      </>
                    )}
                  </div>
                )}
                <div style={{ marginTop: 14 }}>
                  <label style={labelGaya} htmlFor="co-catatan">Catatan untuk penjual (opsional)</label>
                  <textarea id="co-catatan" style={{ ...inputGaya, resize: "none" }} rows={2} value={orderForm.catatan} onChange={e => setOrderForm({ ...orderForm, catatan: e.target.value })} placeholder="Contoh: titip di pos ronda bila rumah kosong" />
                </div>
              </section>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 14, position: "sticky", top: 96 }}>
              {/* Ringkasan */}
              <section style={kartuGaya} aria-label="Ringkasan belanja">
                <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 15.5, fontWeight: 800 }}>Ringkasan belanja</h4>
                {itemsForCheckout.map(item => (
                  <div key={item.id} style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "6px 0", borderBottom: "1px solid rgba(46,125,79,.08)", fontSize: 13.5 }}>
                    <span style={{ color: "#1C3A2B" }}>{item.nama} ×{item.qty}</span>
                    <span style={{ fontWeight: 600, color: "#2E7D4F", whiteSpace: "nowrap" }}>{fRp(item.harga * item.qty)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "8px 0 0", fontSize: 13.5, color: "#4E5B52" }}>
                  <span>Subtotal barang</span><span>{fRp(checkoutTotal)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, padding: "4px 0", fontSize: 13.5, color: "#4E5B52" }}>
                  <span>
                    Ongkos kirim
                    {orderForm.metode_kirim === "ekspedisi" && ekspedisiTerpilih && (
                      <span style={{ display: "block", fontSize: 11.5, color: "var(--warna-teks-samar)" }}>
                        {ekspedisiTerpilih.nama} {ekspedisiTerpilih.layanan} · {ekspedisiTerpilih.beratKg} kg · estimasi {ekspedisiTerpilih.estimasi}
                      </span>
                    )}
                    {orderForm.metode_kirim === "kurir_kampung" && <span style={{ display: "block", fontSize: 11.5, color: "var(--warna-teks-samar)" }}>Kurir kampung area Ciburial</span>}
                    {orderForm.metode_kirim === "ambil_sendiri" && <span style={{ display: "block", fontSize: 11.5, color: "var(--warna-teks-samar)" }}>Ambil di Pos Kampung</span>}
                  </span>
                  <span style={{ fontWeight: 700, color: ongkosKirim === 0 ? "#2E7D4F" : "#1C3A2B", whiteSpace: "nowrap" }}>
                    {orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih ? "Pilih ekspedisi" : ongkosKirim === 0 ? "Gratis" : fRp(ongkosKirim)}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 0 0", borderTop: "2px solid rgba(46,125,79,.15)", fontWeight: 800, color: "#1C3A2B", fontSize: 17.5 }}>
                  <span>Total bayar</span>
                  <span style={{ color: "#2E7D4F" }}>{fRp(totalBayar)}</span>
                </div>
              </section>

              {/* Langkah 3: pembayaran */}
              <section style={kartuGaya} aria-label="Metode pembayaran">
                {judulLangkah(3, "Pembayaran")}
                {["E-Wallet & QRIS", "Transfer Bank"].map(grup => (
                  <div key={grup} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: "#9A8C85", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>{grup}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }}>
                      {METODE_BAYAR.filter(m => m.grup === grup).map(m => (
                        <button key={m.v} type="button" aria-pressed={orderForm.metode_bayar === m.v}
                          onClick={() => setOrderForm({ ...orderForm, metode_bayar: m.v as OrderForm["metode_bayar"] })}
                          style={{ padding: "10px", minHeight: 48, borderRadius: 10, border: `2px solid ${orderForm.metode_bayar === m.v ? "#2E7D4F" : "rgba(46,125,79,.15)"}`, cursor: "pointer", background: orderForm.metode_bayar === m.v ? "#E8F5EE" : "white", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, fontFamily: "inherit" }}>
                          <span style={{ display: "flex", alignItems: "center" }}>{m.icon}</span>
                          {orderForm.metode_bayar === m.v && <CheckCircle size={16.5} color="#2E7D4F" />}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <button onClick={prosesCheckout} disabled={orderLoading || Boolean(masalahMultiToko) || Boolean(masalahStok) || (orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih)}
                  style={{ width: "100%", padding: "14px", borderRadius: 14, background: orderLoading || masalahMultiToko || masalahStok || (orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih) ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: "white", border: "none", fontSize: 15.5, fontWeight: 800, cursor: orderLoading ? "not-allowed" : "pointer", fontFamily: "inherit" }}>
                  {orderLoading ? "Memproses..." : <><Lock size={14.5} style={{ display: "inline", marginRight: 4 }} /> Bayar {fRp(totalBayar)}</>}
                </button>
                <div style={{ fontSize: 12.5, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.5, marginTop: 10 }}>
                  Bayar lewat Midtrans: QRIS, e-wallet, atau transfer bank.
                  {totalBayar < 10000 ? " Transfer bank (virtual account) baru bisa untuk total Rp10.000 ke atas." : ""}
                </div>
              </section>
            </div>
          </div>
        </div>

        {/* Bilah total menempel di bawah, enak di HP */}
        <div className="co-bilah-total" style={{ position: "sticky", bottom: 16, zIndex: 60, margin: "18px clamp(16px,3vw,28px) 0", borderRadius: 16, background: "white", border: "1.5px solid rgba(46,125,79,.18)", boxShadow: "0 10px 28px rgba(28,58,43,.14)", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
          <div>
            <div style={{ fontSize: 11.5, color: "var(--warna-teks-samar)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Total bayar</div>
            <div style={{ fontSize: 19.5, fontWeight: 800, color: "#1C3A2B", lineHeight: 1.15 }}>{fRp(totalBayar)}</div>
            <div style={{ fontSize: 11.5, color: "var(--warna-teks-lembut)" }}>
              {orderForm.metode_kirim === "ekspedisi"
                ? ekspedisiTerpilih ? `termasuk ongkir ${ekspedisiTerpilih.nama} ${fRp(ongkosKirim)}` : "ongkir belum dipilih"
                : ongkosKirim === 0 ? "tanpa ongkir" : `termasuk ongkir ${fRp(ongkosKirim)}`}
            </div>
          </div>
          <button onClick={prosesCheckout} disabled={orderLoading || Boolean(masalahMultiToko) || Boolean(masalahStok) || (orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih)}
            style={{ padding: "14px 22px", borderRadius: 14, background: orderLoading || masalahMultiToko || masalahStok || (orderForm.metode_kirim === "ekspedisi" && !ekspedisiTerpilih) ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: "white", border: "none", fontSize: 15.5, fontWeight: 800, cursor: orderLoading ? "not-allowed" : "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            {orderLoading ? "Memproses..." : "Bayar sekarang"}
          </button>
        </div>
        <style>{`@media (max-width: 768px) { .responsive-grid { grid-template-columns: 1fr !important; } .co-bilah-total { bottom: 96px !important; padding-right: 88px !important; } }`}</style>
      </div>
    );
  }
  // ─── PRODUCT DETAIL MODAL ─────────────────────────────────────────────
  if (selectedProduct) {
    const totalRating = reviews.length > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : "0.0";
    const ratingDist = {
      5: reviews.filter(r => r.rating === 5).length,
      4: reviews.filter(r => r.rating === 4).length,
      3: reviews.filter(r => r.rating === 3).length,
      2: reviews.filter(r => r.rating === 2).length,
      1: reviews.filter(r => r.rating === 1).length,
    };
    const detailHabis = stokHabis(selectedProduct);
    // Rekomendasi barang lain: kategori sama didahulukan, lalu produk
    // lain yang stoknya tersedia; produk ini sendiri tidak ditampilkan.
    const katDetail = normalisasiKategoriProduk(selectedProduct.tag, selectedProduct.nama);
    const produkLainnya = produk
      .filter((p) => p.id !== selectedProduct.id && !stokHabis(p))
      .sort((a, b) => {
        const samaA = normalisasiKategoriProduk(a.tag, a.nama) === katDetail ? 0 : 1;
        const samaB = normalisasiKategoriProduk(b.tag, b.nama) === katDetail ? 0 : 1;
        return samaA - samaB;
      })
      .slice(0, 8);
    const detailMaksQty = stokTerbatas(selectedProduct) ? Math.max(0, Number(selectedProduct.stok)) : Infinity;

    return (
      <div className="pi latar-terrazzo" style={{ paddingTop: "clamp(56px,8vw,96px)", paddingBottom: "clamp(32px, 6vw, 64px)", minHeight: "100vh", background: "transparent" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>
          {/* Close Button */}
          <button onClick={() => { setSelectedProduct(null); setDetailQty(1); setActivePhotoIndex(0); }} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14.5, fontWeight: 700, color: "var(--warna-aksi)", padding: "clamp(4px, 1vw, 6px) 0", marginBottom: 24, transition: "all 0.3s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateX(-4px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateX(0)"}
          >
            ← Kembali ke Marketplace
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "clamp(20px,4vw,40px)", marginBottom: "clamp(24px,5vw,40px)" }} className="responsive-grid">
            {/* Foto Produk Besar (Left) */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {/* Get photos from fotos array or fallback to foto */}
              {(() => {
                const photos = (selectedProduct as any)?.fotos && Array.isArray((selectedProduct as any).fotos) && (selectedProduct as any).fotos.length > 0
                  ? (selectedProduct as any).fotos
                  : selectedProduct?.foto ? [selectedProduct.foto] : [];

                return (
                  <>
                    {/* Main Photo */}
                    <div style={{ borderRadius: 18, overflow: "hidden", aspectRatio: "1/1", background: "linear-gradient(135deg,var(--warna-sukses-latar),var(--warna-sukses-latar))", display: "flex", alignItems: "center", justifyContent: "center", border: "1px solid var(--warna-garis)", position: "relative" }}>
                      {photos.length > 0 && photos[activePhotoIndex] ? (
                        <>
                          <img src={photos[activePhotoIndex]} alt={selectedProduct!.nama} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          {/* Photo Counter */}
                          {photos.length > 1 && (
                            <div style={{ position: "absolute", bottom: 14, right: 14, background: "rgba(0,0,0,.5)", color: "var(--warna-permukaan)", padding: "clamp(4px, 1vw, 6px) clamp(8px, 2vw, 12px)", borderRadius: 20, fontSize: 11.5, fontWeight: 700, letterSpacing: "0.05em" }}>
                              {activePhotoIndex + 1}/{photos.length}
                            </div>
                          )}
                          {/* Nav Arrows */}
                          {photos.length > 1 && (
                            <>
                              <button
                                onClick={() => setActivePhotoIndex(Math.max(0, activePhotoIndex - 1))}
                                style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,.4)", border: "none", color: "var(--warna-permukaan)", fontSize: 20.5, width: 40, height: 40, borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,0,0,.6)"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "rgba(0,0,0,.4)"}
                              >
                                ‹
                              </button>
                              <button
                                onClick={() => setActivePhotoIndex(Math.min(photos.length - 1, activePhotoIndex + 1))}
                                style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,.4)", border: "none", color: "var(--warna-permukaan)", fontSize: 20.5, width: 40, height: 40, borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,0,0,.6)"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "rgba(0,0,0,.4)"}
                              >
                                ›
                              </button>
                            </>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: 120.5 }}>{selectedProduct!.icon || <TreePine size={120.5} strokeWidth={1} />}</span>
                      )}
                      <span className="mp-badge" style={{ position: "absolute", top: 14, left: 14 }}>{labelKategoriProduk(selectedProduct!.tag, selectedProduct!.nama)}</span>
                    </div>

                    {/* Thumbnail Gallery */}
                    {photos.length > 1 && (
                      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                        {photos.map((photo: string, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setActivePhotoIndex(idx)}
                            style={{ width: 70, height: 70, borderRadius: 10, overflow: "hidden", border: `3px solid ${activePhotoIndex === idx ? "var(--warna-aksi)" : "var(--warna-garis)"}`, cursor: "pointer", flexShrink: 0, transition: "all 0.2s", padding: 0, background: "none" }}
                          >
                            <img src={photo} alt={`${idx + 1}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Info Produk (Right) */}
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Header: Nama & Rating */}
              <div>
                <h1 className="fnt" style={{ margin: "0 0 8px", letterSpacing: "-0.01em", color: "var(--warna-utama)", fontSize: "calc(clamp(28px,6vw,38px) + 0.5px)", fontWeight: 700, lineHeight: 1.2 }}>
                  {selectedProduct.nama}
                </h1>

                {/* Rating Stars */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Star size={20.5} fill="var(--warna-aksen)" color="var(--warna-aksen)" />
                    <span style={{ fontSize: 20.5, fontWeight: 800, color: "var(--warna-aksi)" }}>{totalRating}</span>
                    <span style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>({reviews.length} ulasan)</span>
                  </div>
                </div>

                {/* Lokasi & Toko */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={14.5} />
                    <span style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)", fontWeight: 500 }}>Kampung Ciburial</span>
                  </div>
                  <div style={{ width: 4, height: 4, borderRadius: "50%", background: "var(--warna-garis)" }}></div>
                  <div 
                    style={{ display: "flex", alignItems: "center", gap: 6, cursor: selectedProduct.toko_id ? "pointer" : "default" }}
                    onClick={() => {
                      if (selectedProduct.toko_id) window.location.href = `/toko/${selectedProduct.toko_id}`;
                    }}
                  >
                    <Store size={14.5} />
                    <span style={{ fontSize: 14.5, color: "var(--warna-aksi)", fontWeight: 700, textDecoration: selectedProduct.toko_id ? "underline" : "none" }}>
                      {namaTokoResmi(selectedProduct.toko?.nama_toko || (selectedProduct as any).penjual)}
                    </span>
                  </div>
                  
                </div>
              </div>

              {/* Harga Besar */}
              <div style={{ padding: "clamp(12px, 3vw, 16px)", background: "linear-gradient(135deg,var(--warna-sukses-latar),rgba(46,125,79,.05))", borderRadius: 12, border: "1px solid var(--warna-garis)" }}>
                <div style={{ fontSize: 12.5, color: "var(--warna-teks-lembut)", fontWeight: 600, marginBottom: 8 }}>HARGA</div>
                <div className="fnt" style={{ fontSize: "calc(clamp(28px,5vw,40px) + 0.5px)", fontWeight: 800, color: "var(--warna-utama-sedang)" }}>
                  {fRp(selectedProduct.harga)}
                  {Number((selectedProduct as any).harga_coret) > selectedProduct.harga && (
                    <span style={{ marginLeft: 10, fontSize: 15.5, fontWeight: 600, color: "var(--warna-teks-samar)", textDecoration: "line-through", verticalAlign: "middle" }}>
                      {fRp(Number((selectedProduct as any).harga_coret))}
                    </span>
                  )}
                  {Number((selectedProduct as any).harga_coret) > selectedProduct.harga && (
                    <span style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 800, color: "#FFFDF8", background: "var(--warna-bahaya)", padding: "3px 8px", borderRadius: 6, verticalAlign: "middle" }}>
                      {Math.round((1 - selectedProduct.harga / Number((selectedProduct as any).harga_coret)) * 100)}%
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 12.5, color: "var(--warna-teks-lembut)", marginTop: 4 }}>
                  {(Number(selectedProduct.terjual) || 0).toLocaleString("id-ID")} terjual
                </div>
              </div>

              {/* Stok, berat, ongkir mulai */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 10 }}>
                {[
                  { l: "Stok", v: detailHabis ? "Habis" : selectedProduct.stok !== null && selectedProduct.stok !== undefined ? String(selectedProduct.stok) : "Tersedia" },
                  { l: "Berat", v: Number(selectedProduct.berat_gram) > 0 ? (Number(selectedProduct.berat_gram) >= 1000 ? `${(Number(selectedProduct.berat_gram) / 1000).toLocaleString("id-ID")} kg` : `${selectedProduct.berat_gram} gram`) : "±500 gram" },
                  { l: "Ongkir mulai", v: fRp(hitungPilihanOngkir("44165", Number(selectedProduct.berat_gram) > 0 ? Number(selectedProduct.berat_gram) : BERAT_DEFAULT_GRAM)[0]?.harga ?? 0) },
                ].map((x) => (
                  <div key={x.l} style={{ background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 12, padding: "10px 12px" }}>
                    <div style={{ fontSize: 10.5, fontWeight: 700, color: "var(--warna-teks-lembut)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{x.l}</div>
                    <div style={{ fontSize: 15.5, fontWeight: 800, color: "var(--warna-utama)", marginTop: 2 }}>{x.v}</div>
                  </div>
                ))}
              </div>
              <p style={{ margin: "-8px 0 0", fontSize: 11.5, color: "var(--warna-teks-samar)", lineHeight: 1.55 }}>
                Ongkir mulai untuk tujuan Kab. Garut. Pilihan ekspedisi (JNE, J&amp;T, SiCepat, AnterAja, POS) dan ongkir pastinya tampil di checkout setelah kode pos tujuan diisi. Ambil sendiri di Pos Kampung gratis.
              </p>

              {/* Deskripsi */}
              <div>
                <h3 style={{ margin: "0 0 10px", color: "var(--warna-utama)", fontSize: 14.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Deskripsi</h3>
                <p style={{ margin: 0, color: "var(--warna-teks-lembut)", fontSize: 14.5, lineHeight: 1.6, fontWeight: 500 }}>
                  {selectedProduct.deskripsi || "Tidak ada deskripsi tersedia untuk produk ini."}
                </p>
              </div>

              {/* Quantity Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "clamp(12px, 3vw, 16px)", background: "rgba(28,58,43,.05)", borderRadius: 12, border: "1px solid var(--warna-garis)" }}>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--warna-teks-lembut)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Jumlah</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: "var(--warna-permukaan)", borderRadius: 8, padding: "clamp(2px, 1vw, 4px) clamp(6px, 2vw, 8px)", border: "1px solid var(--warna-garis)" }}>
                  <button
                    onClick={() => setDetailQty(Math.max(1, detailQty - 1))}
                    style={{ background: "none", border: "none", fontSize: 18.5, cursor: "pointer", color: "var(--warna-aksi)", fontWeight: 800, width: 24, textAlign: "center", transition: "all 0.2s", padding: 0 }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.2)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    −
                  </button>
                  <span style={{ fontSize: 14.5, fontWeight: 800, color: "var(--warna-utama)", minWidth: 30, textAlign: "center" }}>{detailHabis ? 0 : detailQty}</span>
                  <button
                    disabled={detailHabis || detailQty >= detailMaksQty}
                    aria-label="Tambah jumlah"
                    onClick={() => setDetailQty(Math.min(detailMaksQty, detailQty + 1))}
                    style={{ background: "none", border: "none", fontSize: 18.5, cursor: detailHabis || detailQty >= detailMaksQty ? "not-allowed" : "pointer", color: detailHabis || detailQty >= detailMaksQty ? "var(--warna-teks-samar)" : "var(--warna-aksi)", fontWeight: 800, width: 24, textAlign: "center", transition: "all 0.2s", padding: 0 }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.2)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Buttons Container */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                {/* Tambah ke Keranjang */}
                <button disabled={detailHabis} onClick={() => {
                  if (addToCart(selectedProduct, detailQty)) {
                    setSelectedProduct(null);
                    setDetailQty(1);
                  }
                }}
                  style={{ padding: "clamp(10px, 3vw, 14px) clamp(16px, 4vw, 24px)", background: detailHabis ? "var(--warna-permukaan-lembut)" : "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 12, color: detailHabis ? "var(--warna-teks-samar)" : "var(--warna-utama-sedang)", fontSize: 15.5, fontWeight: 700, cursor: detailHabis ? "not-allowed" : "pointer", minHeight: 48 }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.boxShadow = "0 12px 28px rgba(28,58,43,.18)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 8px 20px rgba(28,58,43,.12)";
                  }}
                >
                  {detailHabis ? "Stok habis" : <><ShoppingCart size={16.5} style={{ display: "inline", marginRight: 4 }} /> Tambah ke keranjang</>}
                </button>

                {/* Beli Langsung */}
                <button disabled={detailHabis} onClick={() => {
                  setDirectCheckoutItems([{ ...selectedProduct!, qty: Math.min(detailMaksQty, detailQty) }]);
                  setSelectedProduct(null);
                  setDetailQty(1);
                  setShowCheckout(true);
                }}
                  style={{ padding: "clamp(10px, 3vw, 14px) clamp(16px, 4vw, 24px)", background: detailHabis ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", border: "none", borderRadius: 12, color: detailHabis ? "var(--warna-teks-samar)" : "#FFFDF8", fontSize: 15.5, fontWeight: 700, cursor: detailHabis ? "not-allowed" : "pointer", minHeight: 48 }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-1px)";
                    e.currentTarget.style.boxShadow = "0 12px 28px rgba(28,58,43,.18)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 8px 20px rgba(28,58,43,.12)";
                  }}
                >
                  {detailHabis ? "Stok habis" : "Beli sekarang"}
                </button>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "clamp(20px, 5vw, 40px)" }} className="responsive-grid">
            {/* Rating Distribution (Left) */}
            <div style={{ background: "var(--warna-permukaan)", borderRadius: 18, padding: "clamp(16px, 4vw, 28px)", border: "1px solid var(--warna-garis)", boxShadow: "0 2px 10px rgba(28,58,43,.05)" }}>
              <h3 style={{ margin: "0 0 24px", color: "var(--warna-utama)", fontSize: "calc(clamp(14px, 3.5vw, 16px) + 0.5px)", fontWeight: 800 }}>Rating &amp; ulasan</h3>

              {/* Big Rating Display */}
              <div style={{ textAlign: "center", marginBottom: 24, paddingBottom: 24, borderBottom: "2px solid var(--warna-garis)" }}>
                <div style={{ fontSize: "calc(clamp(36px, 10vw, 56px) + 0.5px)", fontWeight: 900, color: "var(--warna-aksi)", marginBottom: 4, lineHeight: 1 }}>{totalRating}</div>
                <div style={{ fontSize: "calc(clamp(18px, 6vw, 28px) + 0.5px)", color: "var(--warna-aksen)", marginBottom: 8 }}>{"★".repeat(Math.round(parseFloat(totalRating)))}{"☆".repeat(5 - Math.round(parseFloat(totalRating)))}</div>
                <div style={{ fontSize: "calc(clamp(11px, 3vw, 13px) + 0.5px)", color: "var(--warna-teks-lembut)", fontWeight: 600 }}>Berdasarkan {reviews.length} ulasan</div>
              </div>

              {/* Rating Distribution Bars */}
              {[5, 4, 3, 2, 1].map(star => (
                <div key={star} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: "calc(clamp(11px, 3vw, 13px) + 0.5px)", fontWeight: 700, color: "var(--warna-utama)", minWidth: 26 }}>{star} ★</span>
                  <div style={{ flex: 1, height: 8, background: "var(--warna-sukses-latar)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "var(--warna-aksi)", width: `${reviews.length > 0 ? (ratingDist[star as keyof typeof ratingDist] / reviews.length * 100) : 0}%`, transition: "width 0.6s ease" }} />
                  </div>
                  <span style={{ fontSize: "calc(clamp(10px, 2.5vw, 12px) + 0.5px)", color: "var(--warna-teks-lembut)", fontWeight: 600, minWidth: 24 }}>{ratingDist[star as keyof typeof ratingDist]}</span>
                </div>
              ))}
            </div>

            {/* Form Tambah Review (Right): bukti beli = pesanan selesai
                dengan nomor pesanan + nomor WA yang cocok (dicek server) */}
            <div style={{ background: "var(--warna-permukaan)", borderRadius: 18, padding: "clamp(16px, 4vw, 28px)", border: "1px solid var(--warna-garis)", boxShadow: "0 2px 10px rgba(28,58,43,.05)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showReviewForm ? 20 : 0 }}>
                <h3 style={{ margin: 0, color: "var(--warna-utama)", fontSize: 16.5, fontWeight: 800 }}>Tulis ulasan</h3>
                <button onClick={() => setShowReviewForm(!showReviewForm)} style={{ background: "none", border: "1.5px solid var(--warna-aksi)", borderRadius: 8, padding: "6px 12px", fontSize: 12.5, fontWeight: 700, color: "var(--warna-aksi)", cursor: "pointer", transition: "all 0.3s" }}>{showReviewForm ? "Batal" : "Tulis Ulasan"}</button>
              </div>
              {showReviewForm ? (
                <form onSubmit={submitReview} style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
                  <p style={{ margin: 0, fontSize: 12.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                    Ulasan hanya diterima dari pembeli yang pesanannya sudah dibayar atau selesai. Isi nomor pesanan dan nomor WhatsApp yang dipakai saat memesan sebagai bukti, atau kosongkan keduanya bila kamu sudah masuk lewat riwayat pembelian (OTP WhatsApp).
                  </p>
                  <input
                    type="text"
                    placeholder="Nomor pesanan (contoh: MKT-…)"
                    value={newReview.order_id}
                    onChange={(e) => setNewReview({ ...newReview, order_id: e.target.value.toUpperCase() })}
                    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid var(--warna-garis)", fontSize: 13.5, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
                  />
                  <input
                    type="tel"
                    placeholder="Nomor WhatsApp saat memesan"
                    value={newReview.no_wa}
                    onChange={(e) => setNewReview({ ...newReview, no_wa: e.target.value })}
                    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid var(--warna-garis)", fontSize: 13.5, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
                  />
                  <div>
                    <label style={{ display: "block", fontSize: 12.5, fontWeight: 700, color: "var(--warna-teks-lembut)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Rating</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReview({ ...newReview, rating: star })}
                          style={{ fontSize: 24.5, background: "none", border: "none", cursor: "pointer", opacity: star <= newReview.rating ? 1 : 0.4, transition: "all 0.2s" }}
                        >
                          {star <= newReview.rating ? "★" : "☆"}
                        </button>
                      ))}
                    </div>
                  </div>
                  <textarea
                    placeholder="Ceritakan pengalamanmu memakai produk ini"
                    value={newReview.komentar}
                    onChange={(e) => setNewReview({ ...newReview, komentar: e.target.value })}
                    style={{ padding: "10px 14px", borderRadius: 12, border: "1px solid var(--warna-garis)", fontSize: 13.5, outline: "none", boxSizing: "border-box", minHeight: 80, fontFamily: "inherit", resize: "vertical" }}
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    style={{ padding: "10px 16px", background: submittingReview ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", border: "none", borderRadius: 8, color: "#FFF", fontSize: 13.5, fontWeight: 700, cursor: submittingReview ? "not-allowed" : "pointer", transition: "all 0.2s", letterSpacing: "0.02em" }}
                  >
                    {submittingReview ? "Mengirim…" : "Kirim ulasan"}
                  </button>
                </form>
              ) : (
                <p style={{ margin: "12px 0 0", fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.5 }}>
                  Sudah membeli produk ini? Ulasan hanya bisa ditulis pembeli yang pesanannya terbayar, dibuktikan dengan nomor pesanan dan nomor WhatsApp saat memesan, atau lewat masuk riwayat pembelian.
                </p>
              )}
            </div>
          </div>

          {/* Recent Reviews */}
          {reviews.length > 0 && (
            <div style={{ marginTop: 40 }}>
              <h3 style={{ margin: "0 0 20px", color: "var(--warna-utama)", fontSize: 16.5, fontWeight: 800 }}>Ulasan Terbaru</h3>
              <div style={{ display: "grid", gap: 16 }}>
                {reviews.slice(0, 5).map((review, i) => (
                  <div key={i} style={{ background: "var(--warna-permukaan)", borderRadius: 12, padding: 20, border: "1px solid var(--warna-garis)", boxShadow: "0 1px 6px rgba(28,58,43,.05)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div>
                        <h4 style={{ margin: "0 0 4px", color: "var(--warna-utama)", fontSize: 14.5, fontWeight: 700 }}>{review.nama}</h4>
                        <div style={{ fontSize: 12.5, color: "var(--warna-aksen)" }}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                      </div>
                      <div style={{ fontSize: 11.5, color: "var(--warna-teks-samar)" }}>
                        {new Date(review.created_at).toLocaleDateString("id-ID")}
                      </div>
                    </div>
                    <p style={{ margin: "10px 0 0", color: "var(--warna-teks-lembut)", fontSize: 13.5, lineHeight: 1.5 }}>
                      {review.komentar}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Rekomendasi barang lain di bawah detail produk */}
        {produkLainnya.length > 0 && (
          <div style={{ marginTop: 44 }}>
            <h3 className="fnt" style={{ margin: "0 0 14px", color: "var(--warna-utama)", fontSize: 24.5, fontWeight: 700 }}>Produk lainnya</h3>
            <div className="mp-grid">
              {produkLainnya.map((p) => {
                const sellerName = namaTokoResmi(p.toko?.nama_toko || (p as any).penjual);
                const photos = (p as any)?.fotos && Array.isArray((p as any).fotos) && (p as any).fotos.length > 0 ? (p as any).fotos : [p.foto];
                return (
                  <ProductCard
                    key={p.id}
                    p={p}
                    photos={photos}
                    sellerName={sellerName}
                    onDetail={() => { setSelectedProduct(p); setDetailQty(1); setActivePhotoIndex(0); setShowReviewForm(false); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                    onAddToCart={() => addToCart(p)}
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Bilah aksi menempel ala Tokopedia */}
        <div style={{ position: "sticky", bottom: 12, zIndex: 45, maxWidth: 720, margin: "28px auto 0", background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 18, boxShadow: "0 12px 32px rgba(28,58,43,.18)", padding: "10px 12px", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: "0 1 auto", minWidth: 0 }}>
            <div style={{ fontSize: 11.5, color: "var(--warna-teks-samar)", fontWeight: 700 }}>Total {detailQty} barang</div>
            <div style={{ fontSize: 17.5, fontWeight: 800, color: "var(--warna-utama)", whiteSpace: "nowrap" }}>{fRp(selectedProduct.harga * detailQty)}</div>
          </div>
          <button type="button" disabled={detailHabis} onClick={() => { if (addToCart(selectedProduct, detailQty)) { setSelectedProduct(null); setDetailQty(1); } }}
            style={{ flex: 1, minHeight: 48, borderRadius: 12, border: `1.5px solid ${detailHabis ? "var(--warna-garis)" : "var(--warna-aksi)"}`, background: detailHabis ? "var(--warna-permukaan-lembut)" : "transparent", color: detailHabis ? "var(--warna-teks-samar)" : "var(--warna-aksi)", fontSize: 14.5, fontWeight: 800, cursor: detailHabis ? "not-allowed" : "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            {detailHabis ? "Stok habis" : "+ Keranjang"}
          </button>
          <button type="button" disabled={detailHabis} onClick={() => { setDirectCheckoutItems([{ ...selectedProduct!, qty: Math.min(detailMaksQty, detailQty) }]); setSelectedProduct(null); setDetailQty(1); setShowCheckout(true); }}
            style={{ flex: 1, minHeight: 48, borderRadius: 12, border: "none", background: detailHabis ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: detailHabis ? "var(--warna-teks-samar)" : "#FFFDF8", fontSize: 14.5, fontWeight: 800, cursor: detailHabis ? "not-allowed" : "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
            {detailHabis ? "Stok habis" : "Beli sekarang"}
          </button>
        </div>

        <style>{`
          @media (max-width: 768px) {
            .responsive-grid {
              grid-template-columns: 1fr !important;
            }
          }
        `}</style>
      </div>
    );
  }

  // ─── KERANJANG ─────────────────────────
  if (showCart) {
    return (
      <div className="pi" style={{ paddingTop: "clamp(64px,10vw,120px)", paddingBottom: 80, minHeight: "100vh", background: "linear-gradient(135deg,rgba(250,248,243,.5) 0%,rgba(255,254,249,.8) 100%)" }}>
        <div style={{ maxWidth: 800, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)", display: "flex", flexDirection: "column", gap: 20 }}>

          <button onClick={() => setShowCart(false)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14.5, fontWeight: 700, color: "#2E7D4F", padding: "6px 0", alignSelf: "flex-start", transition: "all 0.3s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateX(-4px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateX(0)"}
          >
            ← Lanjut Belanja
          </button>

          <h2 style={{ margin: 0, color: "var(--warna-utama)", fontSize: "calc(clamp(24px, 4vw, 32px) + 0.5px)", fontWeight: 800 }}>Keranjang</h2>

          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* List Barang */}
            <div style={{ flex: "1 1 60%", minWidth: 300, background: "linear-gradient(135deg,rgba(255,254,249,.9),rgba(250,248,243,.8))", borderRadius: 14, padding: 28, boxShadow: "0 8px 24px rgba(46,125,79,.08)", border: "1.5px solid rgba(46,125,79,.12)" }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "#5A4A40" }}>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}><ShoppingCart size={56.5} strokeWidth={1} /></div>
                  <h3 style={{ margin: "0 0 12px 0", color: "#1C3A2B", fontSize: "calc(clamp(18px, 3vw, 22px) + 0.5px)", fontWeight: 800 }}>Keranjangmu kosong</h3>
                  <p style={{ margin: 0, fontSize: 14.5 }}>Belum ada barang di keranjang. Lihat produk warga, lalu tambahkan yang kamu butuhkan.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {/* PILIH SEMUA */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 16, borderBottom: "1.5px solid rgba(46,125,79,.15)" }}>
                    <input
                      type="checkbox"
                      aria-label="Pilih semua produk yang stoknya tersedia"
                      checked={cart.some(c => !stokKurang(c)) && cart.filter(c => !stokKurang(c)).every(c => c.selected !== false)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setCart(prev => prev.map(c => ({ ...c, selected: stokKurang(c) ? false : checked })));
                      }}
                      style={{ width: 18, height: 18, accentColor: "#2E7D4F", cursor: "pointer" }}
                    />
                    <span style={{ fontSize: 14.5, fontWeight: 700, color: "#1C3A2B" }}>Pilih Semua Produk</span>
                  </div>

                  {cart.map((item) => {
                    const itemHabis = stokHabis(item);
                    const itemKurang = stokKurang(item);
                    return (
                    <div key={item.id} style={{ display: "flex", gap: 12, borderBottom: "1.5px solid rgba(46,125,79,.15)", paddingBottom: 20, opacity: itemHabis ? 0.65 : 1 }}>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <input
                          type="checkbox"
                          aria-label={itemHabis ? `${item.nama} stok habis, tidak bisa dipilih` : `Pilih ${item.nama}`}
                          disabled={itemKurang}
                          checked={!itemKurang && item.selected !== false}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setCart(prev => prev.map(c => c.id === item.id ? { ...c, selected: checked } : c));
                          }}
                          style={{ width: 18, height: 18, accentColor: "#2E7D4F", cursor: itemKurang ? "not-allowed" : "pointer" }}
                        />
                      </div>
                      <div style={{ width: 70, height: 70, borderRadius: 8, background: "linear-gradient(135deg,rgba(111,175,135,.08),rgba(46,125,79,.04))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32.5, flexShrink: 0, border: "1.5px solid rgba(46,125,79,.12)" }}>
                        {item.foto ? <img src={item.foto} alt={item.nama} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }} /> : (item.icon || <Package size={40.5} strokeWidth={1} />)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: "#1C3A2B", marginBottom: 2, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.nama}</div>
                        <div style={{ fontSize: 11.5, fontWeight: 600, color: "#4E5B52", marginBottom: 4 }}>{namaTokoItem(item)}</div>
                        {itemKurang && (
                          <div role="alert" style={{ display: "inline-block", fontSize: 11.5, fontWeight: 800, color: "#8B2020", background: "#FDECEA", borderRadius: 99, padding: "2px 9px", marginBottom: 6 }}>
                            {itemHabis ? "Stok habis — tidak ikut total & checkout" : `Stok tersisa ${item.stok} — kurangi jumlahnya`}
                          </div>
                        )}
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--warna-utama-sedang)", marginBottom: 8 }}>{fRp(item.harga)}</div>

                        {/* Input Catatan */}
                        <div style={{ marginBottom: 10 }}>
                          <input 
                            type="text"
                            placeholder="Tulis catatan (opsional)"
                            value={item.catatan || ""}
                            onChange={(e) => setCart(prev => prev.map(c => c.id === item.id ? { ...c, catatan: e.target.value } : c))}
                            style={{ width: "100%", padding: "6px 10px", fontSize: 12.5, borderRadius: 6, border: "1.5px solid rgba(46,125,79,.15)", outline: "none", background: "rgba(255,254,249,.8)", color: "#1C3A2B" }}
                          />
                        </div>

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <button onClick={() => removeFromCart(item.id)} style={{ background: "none", border: "none", color: "#C4533A", fontSize: 12.5, fontWeight: 600, cursor: "pointer", padding: 0, transition: "all 0.3s", display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <Trash2 size={14.5} /> Hapus
                          </button>

                          <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1.5px solid rgba(46,125,79,.2)", borderRadius: 6, padding: "4px 8px", background: "rgba(255,254,249,.8)" }}>
                            <button onClick={() => item.qty > 1 ? updateQty(item.id, -1) : removeFromCart(item.id)} style={{ background: "none", border: "none", color: item.qty > 1 ? "#2E7D4F" : "#5A4A40", fontSize: 14.5, fontWeight: 700, cursor: "pointer", width: 20, transition: "all 0.3s", display: "flex", justifyContent: "center", alignItems: "center" }}>−</button>
                            <span style={{ fontSize: 13.5, fontWeight: 600, color: "#1C3A2B", minWidth: 16, textAlign: "center" }}>{item.qty}</span>
                            <button disabled={itemHabis || (stokTerbatas(item) && item.qty >= Number(item.stok))} aria-label={`Tambah jumlah ${item.nama}`} onClick={() => updateQty(item.id, 1)} style={{ background: "none", border: "none", color: itemHabis || (stokTerbatas(item) && item.qty >= Number(item.stok)) ? "#B9C4BB" : "#2E7D4F", fontSize: 14.5, fontWeight: 700, cursor: itemHabis || (stokTerbatas(item) && item.qty >= Number(item.stok)) ? "not-allowed" : "pointer", width: 20, transition: "all 0.3s", display: "flex", justifyContent: "center", alignItems: "center" }}>+</button>
                          </div>
                        </div>

                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(46,125,79,.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 11.5, color: "#4E5B52", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Subtotal</span>
                          <span style={{ fontSize: 14.5, fontWeight: 800, color: itemKurang ? "#9A8C85" : "#2E7D4F", textDecoration: itemKurang ? "line-through" : "none" }}>{fRp(item.harga * item.qty)}</span>
                        </div>
                      </div>
                    </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Ringkasan */}
            <div style={{ flex: "1 1 30%", minWidth: 280, background: "linear-gradient(135deg,rgba(255,254,249,.95),rgba(250,248,243,.9))", borderRadius: 14, padding: 28, boxShadow: "0 8px 24px rgba(46,125,79,.12)", position: "sticky", top: 100, border: "1.5px solid rgba(46,125,79,.12)" }}>
              <h3 style={{ margin: "0 0 16px 0", color: "var(--warna-utama)", fontSize: 18.5, fontWeight: 800 }}>Ringkasan</h3>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, fontSize: 13.5, color: "#5A4A40", fontWeight: 500 }}>
                <span>Barang dipilih ({cart.filter(c => c.selected !== false && !stokKurang(c)).length})</span>
                <span style={{ fontWeight: 600 }}>{fRp(totalCartPrice)}</span>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, fontSize: 13.5, color: "#5A4A40", fontWeight: 500 }}>
                <span>Berat total</span>
                <span style={{ fontWeight: 600 }}>{(beratTotalGram / 1000).toLocaleString("id-ID")} kg</span>
              </div>
              <hr style={{ border: "none", borderTop: "1.5px solid rgba(46,125,79,.15)", margin: "20px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, fontSize: 16.5, fontWeight: 800, color: "var(--warna-utama)" }}>
                <span>Total</span>
                <span>{fRp(totalCartPrice)}</span>
              </div>

              <button
                onClick={() => { 
                  const dipilih = cart.filter(c => c.selected !== false && !stokKurang(c));
                  if (dipilih.length === 0) {
                    alert(cart.some(c => stokKurang(c))
                      ? "Produk di keranjangmu stoknya habis, tidak bisa checkout. Hapus produk itu atau pilih produk lain."
                      : "Pilih minimal 1 produk untuk checkout!");
                    return;
                  }
                  const masalah = cekSatuToko(dipilih);
                  if (masalah) {
                    alert(masalah);
                    return;
                  }
                  setDirectCheckoutItems([]);
                  setShowCart(false); setShowCheckout(true); 
                }}
                disabled={cart.filter(c => c.selected !== false && !stokKurang(c)).length === 0}
                style={{ width: "100%", padding: "14px", borderRadius: 10, fontSize: 16.5, fontWeight: 700, border: "none", cursor: cart.filter(c => c.selected !== false && !stokKurang(c)).length === 0 ? "not-allowed" : "pointer", background: cart.filter(c => c.selected !== false && !stokKurang(c)).length === 0 ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: cart.filter(c => c.selected !== false && !stokKurang(c)).length === 0 ? "#5A4A40" : "#FFF", transition: "all 0.3s", letterSpacing: ".05em", boxShadow: cart.filter(c => c.selected !== false && !stokKurang(c)).length === 0 ? "none" : "0 8px 16px rgba(46,125,79,.2)" }}
              >
                {`Lanjut bayar (${cart.filter(c => c.selected !== false && !stokKurang(c)).length} barang)`}
              </button>
              <p style={{ margin: "14px 0 0", fontSize: 12.5, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.55 }}>
                Di checkout kamu memilih ekspedisi dan ongkirnya langsung tampil sebelum bayar. Satu pesanan hanya untuk satu toko.
              </p>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // ─── DAFTAR PRODUK ────────────────────────────────────────────────────
  // Depan ala Tokopedia, identitas Ciburial: header pencarian menempel,
  // kategori ikon berjejer bisa digeser, banner ringkas, grid rapat
  // 2 kolom HP foto kotak, harga menonjol, keranjang cepat.
  const jumlahKeranjang = cart.reduce((n, c) => n + c.qty, 0);
  return (
    <div className="pi" style={{ paddingBottom: "clamp(32px,5vw,64px)", background: "var(--warna-latar)", minHeight: "100vh" }}>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 clamp(12px,2.5vw,20px)" }}>
        {/* Judul + pintu penjual */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "18px 0 4px" }}>
          <h2 style={{ margin: 0, fontFamily: "var(--font-cormorant,'Fraunces'),Georgia,serif", fontSize: "calc(clamp(20px,5.6vw,26px) + 0.5px)", fontWeight: 700, color: "var(--warna-utama)", whiteSpace: "nowrap" }}>
            Marketplace Ciburial
          </h2>
          <button type="button" onClick={() => { window.location.href = "/seller"; }}
            style={{ flex: "0 0 auto", minHeight: 40, padding: "0 14px", borderRadius: 99, border: "1.5px solid var(--warna-aksi)", background: "transparent", color: "var(--warna-aksi)", fontSize: 13.5, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, whiteSpace: "nowrap", fontFamily: "inherit" }}>
            <Store size={15.5} /> Masuk Penjual
          </button>
        </div>

      </div>

      {/* Header pencarian menempel di bawah navbar situs */}
      <div style={{ position: "sticky", top: 70, zIndex: 40, background: "rgba(250,247,241,.96)", backdropFilter: "blur(8px)", borderBottom: "1px solid var(--warna-garis)" }}>
        <div style={{ maxWidth: 1280, margin: "0 auto", padding: "10px clamp(12px,2.5vw,20px)", display: "flex", alignItems: "center", gap: 8 }}>
          <div style={{ position: "relative", flex: 1, minWidth: 0 }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--warna-aksi)", display: "flex" }}>
              <Search size={17.5} />
            </span>
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari di Marketplace Ciburial"
              aria-label="Cari produk"
              style={{ width: "100%", minHeight: 44, padding: "10px 14px 10px 38px", borderRadius: 99, border: "1.5px solid var(--warna-garis)", color: "var(--warna-teks)", background: "var(--warna-permukaan)", fontSize: 14.5, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
            />
          </div>
          <button type="button" onClick={() => setShowCart(true)} aria-label="Keranjang"
            style={{ position: "relative", flex: "0 0 auto", width: 44, height: 44, borderRadius: "50%", border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <ShoppingCart size={20.5} />
            {jumlahKeranjang > 0 && (
              <span aria-label={`${jumlahKeranjang} barang di keranjang`}
                style={{ position: "absolute", top: -4, right: -4, background: "var(--warna-bahaya)", color: "#FFFDF8", fontSize: 11.5, fontWeight: 800, minWidth: 20, height: 20, padding: "0 5px", borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center", boxSizing: "border-box" }}>
                {jumlahKeranjang}
              </span>
            )}
          </button>
          <button type="button" onClick={() => { window.location.href = "/cek-pesanan"; }} aria-label="Cek Pesanan" title="Cek Pesanan"
            style={{ flex: "0 0 auto", width: 44, height: 44, borderRadius: "50%", border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Package size={20.5} />
          </button>
          <button type="button" onClick={() => { window.location.href = "/riwayat-pembelian"; }} aria-label="Riwayat Pembelian" title="Riwayat Pembelian"
            style={{ flex: "0 0 auto", width: 44, height: 44, borderRadius: "50%", border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-utama)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <History size={20.5} />
          </button>
        </div>
      </div>

      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 clamp(12px,2.5vw,20px)" }}>

        {/* Kategori ikon berjejer, bisa digeser */}
        {kategoriList.length > 1 && (
          <div style={{ display: "flex", gap: 6, overflowX: "auto", padding: "2px 2px 12px", margin: "0 -2px" }} className="hide-scroll" role="group" aria-label="Kategori produk">
            {kategoriList.map(k => {
              const Ikon = ikonKategori(k.nilai);
              const aktif = activeKat === k.nilai;
              return (
                <button key={k.nilai} type="button" onClick={() => setActiveKat(k.nilai)} aria-pressed={aktif}
                  style={{ flex: "0 0 auto", width: 72, padding: "8px 2px 6px", border: "none", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, fontFamily: "inherit" }}>
                  <span style={{ width: 52, height: 52, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: aktif ? "var(--warna-aksi)" : "var(--warna-sukses-latar)", color: aktif ? "#FFFDF8" : "var(--warna-utama-sedang)", border: aktif ? "2px solid var(--warna-aksi-gelap)" : "2px solid transparent", transition: "all .2s" }}>
                    <Ikon size={24.5} strokeWidth={1.6} />
                  </span>
                  <span style={{ fontSize: 11.5, fontWeight: aktif ? 800 : 600, color: aktif ? "var(--warna-utama)" : "var(--warna-teks-lembut)", textAlign: "center", lineHeight: 1.25, maxWidth: 70, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                    {k.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Banner promo: iklan Marketplace Ciburial bersandingan dengan iklan warga */}
        <style>{`
          @keyframes promoMelayang{0%,100%{transform:translateY(0) rotate(var(--putar,0deg))}50%{transform:translateY(-8px) rotate(var(--putar,0deg))}}
          @keyframes promoKilau{0%{transform:translateX(-120%) skewX(-18deg)}100%{transform:translateX(240%) skewX(-18deg)}}
          @keyframes promoMasuk{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
          .promo-masuk{animation:promoMasuk .7s ease both}
        `}</style>
        <div style={{ marginBottom: 16, position: "relative", borderRadius: 14, overflow: "hidden", border: "1px solid var(--warna-garis)" }}>
          <div ref={sliderRef} style={{ display: "flex", overflowX: "hidden", scrollSnapType: "x mandatory" }}>
            {/* Slide 1: promo Marketplace Ciburial */}
            <div style={{ flex: "0 0 100%", scrollSnapAlign: "start", position: "relative", aspectRatio: "21/9", minHeight: 198, maxHeight: 320, overflow: "hidden", background: "linear-gradient(115deg,#0E2E1F 0%,#173D29 42%,#178A4C 100%)", color: "#FAF7F1" }}>
              {/* bintik terrazzo + lingkaran emas */}
              <div aria-hidden style={{ position: "absolute", inset: 0, opacity: .5, backgroundImage: "radial-gradient(rgba(228,185,92,.5) 1.6px,transparent 1.7px),radial-gradient(rgba(250,247,241,.35) 1.2px,transparent 1.3px)", backgroundSize: "46px 46px,30px 30px", backgroundPosition: "0 0,14px 18px" }} />
              <div aria-hidden style={{ position: "absolute", right: "-6%", top: "-38%", width: "46%", aspectRatio: "1", borderRadius: "50%", background: "radial-gradient(circle,rgba(228,185,92,.55),rgba(228,185,92,0) 68%)" }} />
              <div aria-hidden style={{ position: "absolute", top: 0, bottom: 0, width: "34%", background: "linear-gradient(90deg,transparent,rgba(250,247,241,.14),transparent)", animation: "promoKilau 4.5s ease-in-out infinite" }} />
              <div style={{ position: "relative", height: "100%", display: "flex", alignItems: "center", gap: 12, padding: "clamp(14px,3.5vw,30px)" }}>
                <div style={{ flex: "1 1 auto", minWidth: 0 }}>
                  <div className="promo-masuk" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: ".14em", textTransform: "uppercase", color: "#173D29", background: "var(--warna-aksen-terang)", padding: "4px 10px", borderRadius: 99 }}>
                    Marketplace Ciburial
                  </div>
                  <div className="promo-masuk" style={{ animationDelay: ".08s", fontFamily: "var(--font-cormorant,'Fraunces'),Georgia,serif", fontSize: "calc(clamp(21px,5.4vw,38px) + 0.5px)", fontWeight: 700, lineHeight: 1.12, marginTop: 9, maxWidth: 520 }}>
                    Hasil kebun dan buatan<br />warga <span style={{ color: "var(--warna-aksen-terang)", fontStyle: "italic" }}>Ciburial.</span>
                  </div>
                  <div className="promo-masuk" style={{ animationDelay: ".24s", display: "flex", gap: 6, flexWrap: "wrap", marginTop: 11, alignItems: "center" }}>
                    {["Ambil sendiri GRATIS", "Kurir kampung Rp5 rb", "Bayar QRIS"].map(x => (
                      <span key={x} style={{ fontSize: 11, fontWeight: 700, background: "rgba(250,247,241,.16)", border: "1px solid rgba(250,247,241,.4)", padding: "4px 9px", borderRadius: 99, whiteSpace: "nowrap" }}>{x}</span>
                    ))}
                    <button type="button"
                      onClick={() => document.getElementById("mp-produk")?.scrollIntoView({ behavior: "smooth", block: "start" })}
                      style={{ fontSize: 12.5, fontWeight: 800, color: "#173D29", background: "#FAF7F1", border: "none", padding: "8px 14px", borderRadius: 99, cursor: "pointer", fontFamily: "inherit", whiteSpace: "nowrap" }}>
                      Lihat produknya ↓
                    </button>
                  </div>
                </div>
                {fotoPromo.length > 0 && (
                  <div aria-hidden style={{ position: "relative", flex: "0 0 auto", width: "clamp(104px,26vw,210px)", height: "86%", display: "block" }}>
                    {fotoPromo.map((fp, i) => (
                      <img key={fp.id} src={fp.foto} alt=""
                        style={{ position: "absolute", width: "62%", aspectRatio: "1", objectFit: "cover", borderRadius: 14, border: "3px solid #FAF7F1", boxShadow: "0 12px 26px rgba(0,0,0,.35)", left: `${i * 21}%`, top: `${[16, 2, 30][i] ?? 10}%`, zIndex: 3 - i, ["--putar" as any]: `${[-6, 4, -3][i] ?? 0}deg`, transform: `rotate(${[-6, 4, -3][i] ?? 0}deg)`, animation: `promoMelayang ${3.6 + i * .7}s ease-in-out ${i * .35}s infinite` }} />
                    ))}
                  </div>
                )}
              </div>
            </div>
            {/* Slide berikutnya: iklan warga */}
            {iklan.map((ik, i) => (
              <div key={ik.id || i} style={{ flex: "0 0 100%", scrollSnapAlign: "start", position: "relative", aspectRatio: "21/9", minHeight: 198, maxHeight: 320, background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
                {ik.tipe === "video" ? (
                  <video src={ik.mediaUrl} muted playsInline data-slide={i + 1}
                    onEnded={() => { if (totalSlide > 1) setActiveSlide(x => (x + 1) % totalSlide); }}
                    style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                ) : (
                  <img src={ik.mediaUrl} alt={ik.judul} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                )}
              </div>
            ))}
          </div>
          {totalSlide > 1 && (
            <>
              <button type="button" aria-label="Iklan sebelumnya"
                onClick={() => setActiveSlide(x => (x - 1 + totalSlide) % totalSlide)}
                style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,.5)", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 5 }}>
                <ChevronLeft size={22.5} />
              </button>
              <button type="button" aria-label="Iklan berikutnya"
                onClick={() => setActiveSlide(x => (x + 1) % totalSlide)}
                style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,.5)", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", zIndex: 5 }}>
                <ChevronRight size={22.5} />
              </button>
              <div style={{ position: "absolute", bottom: 10, left: "50%", transform: "translateX(-50%)", display: "flex", gap: 5, zIndex: 5 }}>
                {Array.from({ length: totalSlide }).map((_, i) => (
                  <span key={i} style={{ width: i === activeSlide ? 18 : 6, height: 6, borderRadius: 99, background: i === activeSlide ? "#FAF7F1" : "rgba(250,247,241,.55)", boxShadow: "0 1px 4px rgba(0,0,0,.35)", transition: "all .3s" }} />
                ))}
              </div>
            </>
          )}
        </div>

        {/* Judul seksi + urutkan/filter */}
        <div id="mp-produk" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 12, scrollMarginTop: 130 }}>
          <h3 style={{ margin: 0, color: "var(--warna-utama)", fontSize: 17.5, fontWeight: 800 }}>
            {search.trim()
              ? `Hasil pencarian "${search.trim()}"`
              : activeKat === "semua" ? "Produk warga" : `Produk ${kategoriList.find((k) => k.nilai === activeKat)?.label ?? ""}`}
            {!dataLoad && (
              <span style={{ marginLeft: 8, fontSize: 12.5, fontWeight: 600, color: "var(--warna-teks-samar)" }}>
                {filteredProduk.length} produk
              </span>
            )}
          </h3>
          <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
            <button type="button" aria-pressed={stokSaja} onClick={() => setStokSaja(v => !v)}
              className={stokSaja ? "mp-chip mp-chip-aktif" : "mp-chip"}
              style={{ minHeight: 38, fontSize: 12.5, padding: "0 12px" }}>
              Stok tersedia
            </button>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 600, color: "var(--warna-teks-lembut)" }}>
              Urutkan
              <select value={urut} onChange={e => setUrut(e.target.value)} aria-label="Urutkan produk"
                style={{ minHeight: 38, borderRadius: 99, border: "1px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-teks)", fontSize: 12.5, fontWeight: 700, padding: "0 10px", fontFamily: "inherit", cursor: "pointer" }}>
                <option value="sesuai">Terbaru</option>
                <option value="terlaris">Terlaris</option>
                <option value="rating">Rating tertinggi</option>
                <option value="murah">Harga terendah</option>
                <option value="mahal">Harga tertinggi</option>
              </select>
            </label>
          </div>
        </div>

        {dataLoad ? (
          <div className="mp-grid" aria-label="Memuat produk">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <div key={i} className="sk" style={{ aspectRatio: "3/4", borderRadius: 12 }} />)}
          </div>
        ) : filteredProduk.length === 0 ? (
          <div className="kartu-tenang" style={{ padding: "36px 20px", textAlign: "center" }}>
            <p style={{ margin: "0 0 6px", fontSize: 16.5, fontWeight: 700, color: "var(--warna-utama)" }}>
              {produk.length === 0 ? "Belum ada produk yang dijual" : "Tidak ada produk yang cocok"}
            </p>
            <p style={{ margin: "0 auto", maxWidth: 420, fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
              {produk.length === 0
                ? "Produk warga akan tampil di sini setelah penjual menambahkannya."
                : "Coba kata lain, atau hapus filter kategori."}
            </p>
            {produk.length > 0 && (search.trim() || activeKat !== "semua" || stokSaja) && (
              <button type="button" className="mp-chip" style={{ marginTop: 14 }}
                onClick={() => { setSearch(""); setActiveKat("semua"); setStokSaja(false); }}>
                Tampilkan semua produk
              </button>
            )}
          </div>
        ) : (
          <div className="mp-grid">
            {filteredProduk.map((p) => {
              const sellerName = namaTokoResmi(p.toko?.nama_toko || (p as any).penjual);
              const photos = (p as any)?.fotos && Array.isArray((p as any).fotos) && (p as any).fotos.length > 0 ? (p as any).fotos : [p.foto];
              return (
                <ProductCard
                  key={p.id}
                  p={p}
                  photos={photos}
                  sellerName={sellerName}
                  onDetail={() => setSelectedProduct(p)}
                  onAddToCart={() => addToCart(p)}
                />
              );
            })}
          </div>
        )}

        {!dataLoad && filteredProduk.length > 0 && (
          <p style={{ margin: "28px 0 0", fontSize: 12.5, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.6 }}>
            Bayar lewat Midtrans: QRIS, e-wallet, atau transfer bank. Status pesanan dicek di halaman Cek Pesanan.
          </p>
        )}
      </div>

      <style>{`
        .hide-scroll::-webkit-scrollbar { display: none; }
        .hide-scroll { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
