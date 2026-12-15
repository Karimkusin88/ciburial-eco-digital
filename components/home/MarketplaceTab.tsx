"use client";
import { Produk, Iklan, fRp } from "./types";
import { useState, useRef, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { playSound } from "@/lib/sound";
import { Home, TreePine, Package, Truck, CheckCircle, Search, MapPin, ShoppingCart, FileText, Lock, Trash2, Store, ChevronLeft, ChevronRight, Star } from "@/components/ui/IkonTangan";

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
  kode_pos: string;
  catatan: string;
  metode_kirim: "ambil_sendiri" | "kurir_kampung" | "ekspedisi";
  metode_bayar: "qris" | "gopay" | "shopeepay" | "va_bca" | "va_bni" | "va_bri" | "va_mandiri";
}

// Ongkir yang ditagih di muka hanya yang pasti: ambil sendiri (gratis)
// dan kurir kampung area Ciburial (tetap Rp5.000). Ekspedisi luar area
// ongkirnya dikonfirmasi penjual sebelum kirim — tidak dikarang di sini,
// dan belum termasuk total bayar.
const METODE_KIRIM = [
  { v: "ambil_sendiri", l: <><Home size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Ambil Sendiri di Pos Kampung</>, harga: 0, catatan: "Gratis" },
  { v: "kurir_kampung", l: <><Truck size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Kurir Kampung (area Ciburial saja)</>, harga: 5000, catatan: "+Rp 5.000" },
  { v: "ekspedisi", l: <><Package size={14} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-bottom' }} /> Ekspedisi (luar area Ciburial)</>, harga: 0, catatan: "Ongkir dikonfirmasi penjual" },
];

const METODE_BAYAR = [
  { v: "qris", l: "QRIS", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_QRIS.svg" alt="QRIS" style={{ height: 18, objectFit: "contain" }} />, grup: "E-Wallet & QRIS" },
  { v: "gopay", l: "GoPay", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/8/86/Gopay_logo.svg" alt="GoPay" style={{ height: 18, objectFit: "contain" }} />, grup: "E-Wallet & QRIS" },
  { v: "shopeepay", l: "ShopeePay", icon: <svg viewBox="0 0 140 30" style={{ height: 18 }}><text x="70" y="22" fontFamily="sans-serif" fontWeight="800" fontSize="21" fill="#C4533A" textAnchor="middle">ShopeePay</text></svg>, grup: "E-Wallet & QRIS" },
  { v: "va_bca", l: "Virtual Account BCA", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg" alt="BCA" style={{ height: 18, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_bni", l: "Virtual Account BNI", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/f/f0/Bank_Negara_Indonesia_logo_%282004%29.svg" alt="BNI" style={{ height: 18, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_bri", l: "Virtual Account BRI", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/2/2e/BRI_2020.svg" alt="BRI" style={{ height: 18, objectFit: "contain" }} />, grup: "Transfer Bank" },
  { v: "va_mandiri", l: "Virtual Account Mandiri", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg" alt="Mandiri" style={{ height: 18, objectFit: "contain" }} />, grup: "Transfer Bank" },
];

const emptyOrder: OrderForm = {
  nama: "", no_wa: "", alamat: "", desa: "", kecamatan: "Bungbulang", kode_pos: "", catatan: "",
  metode_kirim: "ambil_sendiri", metode_bayar: "qris",
};

function ProductCard({ p, photos, sellerName, onDetail, onBuy, onAddToCart }: any) {
  const foto = photos?.find(Boolean);
  const habis = p.stok !== null && p.stok !== undefined && Number(p.stok) <= 0;
  return (
    <article className="mp-kartu" onClick={onDetail} style={{ cursor: "pointer" }}>
      <div style={{ position: "relative" }}>
        {foto ? (
          <img src={foto} alt={p.nama} className="mp-foto" loading="lazy" />
        ) : (
          <div className="mp-foto" style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-utama-lembut)" }}>
            <Package size={44} strokeWidth={1.2} />
          </div>
        )}
        {habis && (
          <span className="mp-badge mp-badge-habis" style={{ position: "absolute", top: 8, left: 8 }}>Stok habis</span>
        )}
      </div>
      <div className="mp-isi">
        <div className="mp-nama">{p.nama}</div>
        <div className="mp-penjual">
          {p.toko_id ? (
            <a href={`/toko/${p.toko_id}`} onClick={(e) => e.stopPropagation()}
              style={{ color: "inherit", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
              <Store size={12} /> {sellerName}
            </a>
          ) : (
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Store size={12} /> {sellerName}</span>
          )}
        </div>
        {p.rating_avg !== undefined && p.rating_avg > 0 && (
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 12, color: "var(--warna-teks-lembut)" }}>
            <Star size={12} fill="var(--warna-aksen)" color="var(--warna-aksen)" />
            {p.rating_avg.toFixed(1)} ({p.rating_count ?? 0} ulasan)
          </div>
        )}
        <div className="mp-harga">{fRp(p.harga)}</div>
      </div>
      <div className="mp-aksi">
        <button type="button" className="mp-tombol-beli" disabled={habis}
          onClick={(e) => { e.stopPropagation(); onBuy(); }}>
          {habis ? "Habis" : "Beli"}
        </button>
        <button type="button" className="mp-tombol-keranjang" disabled={habis}
          aria-label={`Tambah ${p.nama} ke keranjang`} title="Tambah ke keranjang"
          onClick={(e) => { e.stopPropagation(); onAddToCart(); }}>
          <ShoppingCart size={18} />
        </button>
      </div>
    </article>
  );
}

export default function MarketplaceTab({ produk, iklan = [], dataLoad, checkout, setCheckout, onPaymentSuccess }: MarketplaceTabProps) {
  const [search, setSearch] = useState("");
  const [activeKat, setActiveKat] = useState("Semua");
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

  // Fungsi tambah ke keranjang
  const addToCart = (p: Produk, qty = 1) => {
    playSound("pop");
    setCart((prev) => {
      const existing = prev.find((item) => item.id === p.id);
      if (existing) {
        return prev.map((item) =>
          item.id === p.id ? { ...item, qty: item.qty + qty } : item
        );
      }
      return [...prev, { ...p, qty, selected: true }];
    });
  };

  // Satu checkout satu toko: kunci toko per item (tanpa toko = kampung).
  const kunciToko = (item: CartItem) => item.toko_id || "kampung";
  const namaTokoItem = (item: CartItem) => item.toko?.nama_toko || "Ciburial Official";
  const cekSatuToko = (items: CartItem[]): string | null => {
    const toko = new Map<string, string>();
    items.forEach((it) => toko.set(kunciToko(it), namaTokoItem(it)));
    if (toko.size <= 1) return null;
    return `Satu pesanan hanya bisa untuk satu toko. Produk pilihanmu berasal dari ${Array.from(toko.values()).join(" dan ")} — selesaikan pesanan satu toko dulu, lalu buat pesanan terpisah untuk toko lainnya.`;
  };

  // Fungsi ubah jumlah barang di keranjang
  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.id === id) {
          const newQty = Math.max(1, item.qty + delta); // Minimal 1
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

  // Hitung total harga keranjang
  const totalCartPrice = cart.filter(c => c.selected !== false).reduce((total, item) => total + item.harga * item.qty, 0);

  // Auto-scroll banner
  useEffect(() => {
    if (iklan.length < 2) return;
    const currentIklan = iklan[activeSlide];
    
    // Jangan geser otomatis jika slide saat ini adalah video (tunggu event onEnded dari video)
    if (currentIklan && currentIklan.tipe === "video") return;

    const t = setTimeout(() => {
      setActiveSlide(s => (s + 1) % iklan.length);
    }, 4000);
    return () => clearTimeout(t);
  }, [iklan, activeSlide]);

  useEffect(() => {
    if (sliderRef.current) {
      sliderRef.current.scrollTo({ left: activeSlide * sliderRef.current.offsetWidth, behavior: "smooth" });
      
      // Mengatur pemutaran video: hanya mainkan video pada slide yang aktif dari awal
      const videos = sliderRef.current.querySelectorAll("video");
      videos.forEach((vid, idx) => {
        if (idx === activeSlide) {
          vid.currentTime = 0;
          vid.play().catch(e => console.log("Video auto-play dicegah oleh browser", e));
        } else {
          vid.pause();
        }
      });
    }
  }, [activeSlide]);

  const kategoriList = ["Semua", ...Array.from(new Set(
    produk.map((p) => (p.tag ?? "").trim()).filter(Boolean)
  ))];
  const filteredProduk = produk.filter(p => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || [p.nama, p.deskripsi, p.tag, p.toko?.nama_toko]
      .some((v) => (v ?? "").toLowerCase().includes(q));
    const matchKat = activeKat === "Semua" ||
      (p.tag ?? "").trim().toLowerCase() === activeKat.toLowerCase();
    return matchSearch && matchKat;
  });

  const ongkosKirim = METODE_KIRIM.find(m => m.v === orderForm.metode_kirim)?.harga || 0;

  // Use directCheckout items if doing direct purchase, otherwise use cart
  const itemsForCheckout = directCheckoutItems.length > 0 ? directCheckoutItems : cart.filter(c => c.selected !== false);
  const masalahMultiToko = cekSatuToko(itemsForCheckout);
  const checkoutTotal = itemsForCheckout.reduce((total, item) => total + item.harga * item.qty, 0);
  const totalBayar = checkoutTotal + ongkosKirim;

  // ─── LOAD REVIEWS ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!selectedProduct) return;
    const loadReviews = async () => {
      setReviewLoading(true);
      try {
        const { data, error } = await supabase
          .from("reviews")
          .select("*")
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
    if (!newReview.order_id.trim() || !newReview.no_wa.trim() || !newReview.komentar.trim()) {
      alert("Isi nomor pesanan, nomor WhatsApp saat memesan, dan komentar ulasan.");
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
      const { data: segar } = await supabase.from("reviews").select("*").eq("produk_id", selectedProduct.id).order("created_at", { ascending: false });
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
    const masalahToko = cekSatuToko(itemsForCheckout);
    if (masalahToko) return alert(masalahToko);
    if (orderForm.metode_kirim !== "ambil_sendiri") {
      if (!orderForm.alamat.trim() || !orderForm.desa.trim() || !orderForm.kecamatan.trim()) {
        return alert("Alamat, desa, dan kecamatan wajib diisi untuk pengiriman.");
      }
      if (orderForm.kode_pos.replace(/\D/g, "").length !== 5) return alert("Kode pos harus 5 digit.");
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
          kode_pos: orderForm.kode_pos,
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
        body: JSON.stringify({ jenis: "pesanan", order_id: orderId }),
      });
      const tokenData = await tokenRes.json().catch(() => null);
      if (!tokenRes.ok || !tokenData?.token || !(window as any).snap) {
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
      (window as any).snap.pay(tokenData.token, {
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
        body: JSON.stringify({ jenis: "pesanan", order_id: orderId }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.token || !(window as any).snap) {
        alert(data?.error || "Pembayaran belum bisa dimulai. Coba lagi sebentar lagi; nomor pesananmu tetap sama.");
        return;
      }
      (window as any).snap.pay(data.token, {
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
            <CheckCircle size={52} strokeWidth={1.4} />
          </div>
          <h2 style={{ margin: "0 0 8px", color: "var(--warna-utama)", fontSize: 23, fontWeight: 800 }}>
            {lunas ? "Pesanan sudah dibayar" : "Pesanan tersimpan, belum dibayar"}
          </h2>
          <p style={{ color: "var(--warna-teks-lembut)", fontSize: 14, margin: "0 0 18px", lineHeight: 1.65 }}>
            {lunas
              ? "Pembayaranmu diterima. Penjual akan memproses pesanan ini."
              : "Jangan buat pesanan baru untuk barang yang sama. Bayar pesanan ini lewat tombol di bawah, atau cek statusnya kapan pun di halaman Cek Pesanan."}
          </p>
          <div style={{ background: "var(--warna-permukaan-lembut)", border: "1px solid var(--warna-garis)", borderRadius: 12, padding: "14px 20px", marginBottom: 18 }}>
            <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", marginBottom: 4 }}>Nomor pesanan</div>
            <div style={{ fontWeight: 800, fontSize: 17, color: "var(--warna-utama)", letterSpacing: "0.04em" }}>{orderDone.orderId}</div>
            <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", marginTop: 4 }}>Cara bayar: {orderDone.metode}</div>
          </div>
          <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginBottom: 20, lineHeight: 1.65, textAlign: "left" }}>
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
                  : "Ongkos ekspedisi belum termasuk total bayar; penjual mengonfirmasikannya sebelum barang dikirim."}
            </p>
          </div>
          {!lunas && (
            <button type="button" disabled={bayarUlangSibuk} onClick={() => void bayarUlang(orderDone.orderId)}
              className="mp-tombol-beli" style={{ width: "100%", marginBottom: 10, fontSize: 15 }}>
              {bayarUlangSibuk ? "Menyiapkan pembayaran…" : "Bayar sekarang"}
            </button>
          )}
          <button type="button" onClick={() => { setOrderDone(null); setOrderForm(emptyOrder); }}
            style={{ width: "100%", minHeight: 48, borderRadius: 10, background: "var(--warna-permukaan)", color: "var(--warna-utama-sedang)", border: "1px solid var(--warna-garis)", fontSize: 15, fontWeight: 700, cursor: "pointer" }}>
            Kembali belanja
          </button>
        </div>
      </div>
    );
  }

  // ─── TAMPILAN CHECKOUT ──────────────────────────────────────────────────
  if (showCheckout) {
    return (
      <div className="pi" style={{ paddingTop: "clamp(64px,10vw,120px)", paddingBottom: "clamp(40px, 8vw, 80px)", minHeight: "100vh", background: "linear-gradient(135deg,rgba(250,248,243,.5),rgba(255,254,249,.8))" }}>
        <div style={{ maxWidth: 720, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>
          <button onClick={() => { setShowCheckout(false); setDirectCheckoutItems([]); }} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#2E7D4F", padding: "clamp(4px, 1vw, 6px) 0", marginBottom: 20 }}>
            ← Kembali
          </button>
          {masalahMultiToko && (
            <div role="alert" style={{ background: "#FDECEA", color: "#8B2020", border: "1.5px solid rgba(184,72,48,.35)", borderRadius: 12, padding: "12px 16px", marginBottom: 20, fontSize: 13, fontWeight: 600, lineHeight: 1.6 }}>
              {masalahMultiToko}
            </div>
          )}
          <h2 style={{ margin: "0 0 24px", color: "#1C3A2B", fontSize: "clamp(22px,4vw,30px)", fontWeight: 800 }}><FileText size={22} style={{ display: "inline", marginRight: 6 }} /> Detail Pesanan</h2>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "clamp(20px, 4vw, 32px)" }} className="responsive-grid">
            {/* Form kiri */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Identitas */}
              <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
                <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Identitas Pembeli</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {[
                    { label: "Nama Lengkap *", key: "nama", ph: "Nama sesuai identitas" },
                    { label: "No. WhatsApp *", key: "no_wa", ph: "08xxxxxxxxxx" },
                  ].map(f => (
                    <div key={f.key}>
                      <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 4 }}>{f.label}</label>
                      <input value={(orderForm as any)[f.key]} onChange={e => setOrderForm({ ...orderForm, [f.key]: e.target.value })} placeholder={f.ph}
                        style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box" as const }} />
                    </div>
                  ))}
                </div>
              </div>

              {/* Pengiriman */}
              <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
                <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Metode Pengiriman</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {METODE_KIRIM.map(m => (
                    <div key={m.v} onClick={() => setOrderForm({ ...orderForm, metode_kirim: m.v as any })}
                      style={{ padding: "clamp(8px, 2vw, 10px) clamp(10px, 3vw, 14px)", borderRadius: 10, border: `2px solid ${orderForm.metode_kirim === m.v ? "#2E7D4F" : "rgba(46,125,79,.15)"}`, cursor: "pointer", background: orderForm.metode_kirim === m.v ? "#E8F5EE" : "white", display: "flex", justifyContent: "space-between", alignItems: "center", transition: "all 0.15s" }}>
                      <span style={{ fontSize: 13, color: "#1C3A2B", fontWeight: orderForm.metode_kirim === m.v ? 800 : 500 }}>{m.l}</span>
                      <span style={{ fontSize: 13, fontWeight: 700, color: m.harga === 0 ? "#2E7D4F" : "#1C3A2B", display: "flex", alignItems: "center" }}>
                        {m.catatan}
                        {orderForm.metode_kirim === m.v && <CheckCircle size={16} color="#2E7D4F" style={{ marginLeft: 8 }} />}
                      </span>
                    </div>
                  ))}
                </div>
                {orderForm.metode_kirim !== "ambil_sendiri" && (
                  <div style={{ marginTop: 12 }}>
                    <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 4 }}>Alamat Lengkap *</label>
                    <textarea value={orderForm.alamat} onChange={e => setOrderForm({ ...orderForm, alamat: e.target.value })} placeholder="Nama jalan, RT/RW, blok/nomor rumah..." rows={2}
                      style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", resize: "none" as const, boxSizing: "border-box" as const, fontFamily: "inherit", marginBottom: 12 }} />
                    
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }} className="responsive-grid">
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 4 }}>Desa *</label>
                        <input value={orderForm.desa} onChange={e => setOrderForm({ ...orderForm, desa: e.target.value })} placeholder="Contoh: Hanjuang"
                          style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box" as const }} />
                      </div>
                      <div>
                        <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 4 }}>Kecamatan *</label>
                        <input value={orderForm.kecamatan} onChange={e => setOrderForm({ ...orderForm, kecamatan: e.target.value })} placeholder="Kecamatan"
                          style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box" as const }} />
                      </div>
                    </div>

                    <div>
                      <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 4 }}>Kode Pos *</label>
                      <input type="number" value={orderForm.kode_pos} onChange={e => setOrderForm({ ...orderForm, kode_pos: e.target.value })} placeholder="Contoh: 44165"
                        style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box" as const }} />
                    </div>
                  </div>
                )}
              </div>

              {/* Catatan */}
              <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1.5px solid rgba(46,125,79,.12)" }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: "#4E5B52", letterSpacing: "0.06em", textTransform: "uppercase" as const, display: "block", marginBottom: 8 }}>Catatan (opsional)</label>
                <textarea value={orderForm.catatan} onChange={e => setOrderForm({ ...orderForm, catatan: e.target.value })} placeholder="Catatan khusus untuk penjual..." rows={2}
                  style={{ width: "100%", padding: "clamp(6px, 2vw, 9px) clamp(8px, 2vw, 12px)", borderRadius: 10, border: "1.5px solid rgba(46,125,79,.15)", fontSize: 13, outline: "none", resize: "none" as const, boxSizing: "border-box" as const, fontFamily: "inherit" }} />
              </div>
            </div>

            {/* Ringkasan + payment kanan */}
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {/* Ringkasan order */}
              <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
                <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Ringkasan ({itemsForCheckout.length} produk)</h4>
                {itemsForCheckout.map(item => (
                  <div key={item.id} style={{ display: "flex", justifyContent: "space-between", padding: "clamp(4px, 1vw, 6px) 0", borderBottom: "1px solid rgba(46,125,79,.08)", fontSize: 13 }}>
                    <span style={{ color: "#1C3A2B" }}>{item.nama} ×{item.qty}</span>
                    <span style={{ fontWeight: 600, color: "#2E7D4F" }}>{fRp(item.harga * item.qty)}</span>
                  </div>
                ))}
                <div style={{ display: "flex", justifyContent: "space-between", padding: "clamp(6px, 2vw, 8px) 0", fontSize: 13, color: "#4E5B52" }}>
                  <span>Ongkos Kirim</span>
                  <span style={{ color: ongkosKirim === 0 ? "#2E7D4F" : "#1C3A2B" }}>{orderForm.metode_kirim === "ekspedisi" ? "Dikonfirmasi penjual, belum termasuk total" : ongkosKirim === 0 ? "Gratis" : fRp(ongkosKirim)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", padding: "clamp(8px, 2vw, 10px) 0 0", borderTop: "2px solid rgba(46,125,79,.15)", fontWeight: 800, color: "#1C3A2B", fontSize: 16 }}>
                  <span>Total</span>
                  <span style={{ color: "#2E7D4F" }}>{fRp(totalBayar)}</span>
                </div>
              </div>

              {/* Metode bayar */}
              <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 20px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
                <h4 style={{ margin: "0 0 14px", color: "#1C3A2B", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>Metode Pembayaran</h4>
                {["E-Wallet & QRIS", "Transfer Bank"].map(grup => (
                  <div key={grup} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "#9A8C85", letterSpacing: "0.1em", textTransform: "uppercase" as const, marginBottom: 6 }}>{grup}</div>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6 }} className="responsive-grid">
                      {METODE_BAYAR.filter(m => m.grup === grup).map(m => (
                        <div key={m.v} onClick={() => setOrderForm({ ...orderForm, metode_bayar: m.v as any })}
                          style={{ padding: "clamp(6px, 2vw, 8px) clamp(8px, 2vw, 10px)", borderRadius: 10, border: `2px solid ${orderForm.metode_bayar === m.v ? "#2E7D4F" : "rgba(46,125,79,.15)"}`, cursor: "pointer", background: orderForm.metode_bayar === m.v ? "#E8F5EE" : "white", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, transition: "all 0.15s" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 24 }}>
                            <span style={{ display: "flex", alignItems: "center" }}>{m.icon}</span>
                          </div>
                          {orderForm.metode_bayar === m.v && <CheckCircle size={16} color="#2E7D4F" />}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Tombol bayar */}
              <button onClick={prosesCheckout} disabled={orderLoading || Boolean(masalahMultiToko)}
                style={{ padding: "clamp(10px, 3vw, 14px)", borderRadius: 14, background: orderLoading || masalahMultiToko ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: "white", border: "none", fontSize: 15, fontWeight: 800, cursor: orderLoading || masalahMultiToko ? "not-allowed" : "pointer", boxShadow: "0 8px 20px rgba(46,125,79,.25)", letterSpacing: "0.03em", transition: "all 0.2s" }}>
                {orderLoading ? "Memproses..." : <><Lock size={14} style={{ display: "inline", marginRight: 4 }} /> Bayar {fRp(totalBayar)}</>}
              </button>
              <div style={{ fontSize: 12, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.5 }}>
                Bayar lewat Midtrans: QRIS, e-wallet, atau transfer bank.
              </div>
            </div>
          </div>
        </div>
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

    return (
      <div className="pi" style={{ paddingTop: "clamp(64px,10vw,120px)", paddingBottom: "clamp(40px, 8vw, 80px)", minHeight: "100vh", background: "linear-gradient(135deg,rgba(250,248,243,.5) 0%,rgba(255,254,249,.8) 100%)" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>
          {/* Close Button */}
          <button onClick={() => { setSelectedProduct(null); setDetailQty(1); setActivePhotoIndex(0); }} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#2E7D4F", padding: "clamp(4px, 1vw, 6px) 0", marginBottom: 24, transition: "all 0.3s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateX(-4px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateX(0)"}
          >
            ← Kembali ke Marketplace
          </button>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 40, marginBottom: 40 }} className="responsive-grid">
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
                    <div style={{ borderRadius: 16, overflow: "hidden", aspectRatio: "1/1", background: "linear-gradient(135deg,rgba(111,175,135,.08),rgba(46,125,79,.04))", display: "flex", alignItems: "center", justifyContent: "center", border: "1.5px solid rgba(46,125,79,.15)", position: "relative" }}>
                      {photos.length > 0 && photos[activePhotoIndex] ? (
                        <>
                          <img src={photos[activePhotoIndex]} alt={selectedProduct!.nama} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                          {/* Photo Counter */}
                          {photos.length > 1 && (
                            <div style={{ position: "absolute", bottom: 14, right: 14, background: "rgba(0,0,0,.5)", color: "white", padding: "clamp(4px, 1vw, 6px) clamp(8px, 2vw, 12px)", borderRadius: 20, fontSize: 11, fontWeight: 700, letterSpacing: "0.05em" }}>
                              {activePhotoIndex + 1}/{photos.length}
                            </div>
                          )}
                          {/* Nav Arrows */}
                          {photos.length > 1 && (
                            <>
                              <button
                                onClick={() => setActivePhotoIndex(Math.max(0, activePhotoIndex - 1))}
                                style={{ position: "absolute", left: 14, top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,.4)", border: "none", color: "white", fontSize: 20, width: 40, height: 40, borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,0,0,.6)"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "rgba(0,0,0,.4)"}
                              >
                                ‹
                              </button>
                              <button
                                onClick={() => setActivePhotoIndex(Math.min(photos.length - 1, activePhotoIndex + 1))}
                                style={{ position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)", background: "rgba(0,0,0,.4)", border: "none", color: "white", fontSize: 20, width: 40, height: 40, borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
                                onMouseEnter={(e) => e.currentTarget.style.background = "rgba(0,0,0,.6)"}
                                onMouseLeave={(e) => e.currentTarget.style.background = "rgba(0,0,0,.4)"}
                              >
                                ›
                              </button>
                            </>
                          )}
                        </>
                      ) : (
                        <span style={{ fontSize: 120 }}>{selectedProduct!.icon || <TreePine size={120} strokeWidth={1} />}</span>
                      )}
                      {selectedProduct!.tag && (
                        <span className="mp-badge" style={{ position: "absolute", top: 14, left: 14 }}>{selectedProduct!.tag}</span>
                      )}
                    </div>

                    {/* Thumbnail Gallery */}
                    {photos.length > 1 && (
                      <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                        {photos.map((photo: string, idx: number) => (
                          <button
                            key={idx}
                            onClick={() => setActivePhotoIndex(idx)}
                            style={{ width: 70, height: 70, borderRadius: 10, overflow: "hidden", border: `3px solid ${activePhotoIndex === idx ? "#2E7D4F" : "rgba(46,125,79,.2)"}`, cursor: "pointer", flexShrink: 0, transition: "all 0.2s", padding: 0, background: "none" }}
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
            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
              {/* Header: Nama & Rating */}
              <div>
                <h1 style={{ margin: "0 0 12px", color: "#1C3A2B", fontSize: "clamp(24px,5vw,32px)", fontWeight: 800, lineHeight: 1.2 }}>
                  {selectedProduct.nama}
                </h1>

                {/* Rating Stars */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <Star size={20} fill="var(--warna-aksen)" color="var(--warna-aksen)" />
                    <span style={{ fontSize: 20, fontWeight: 800, color: "#2E7D4F" }}>{totalRating}</span>
                    <span style={{ fontSize: 13, color: "#4E5B52" }}>({reviews.length} ulasan)</span>
                  </div>
                </div>

                {/* Lokasi & Toko */}
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <MapPin size={14} />
                    <span style={{ fontSize: 14, color: "#5A4A40", fontWeight: 500 }}>Kampung Ciburial</span>
                  </div>
                  <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#ccc" }}></div>
                  <div 
                    style={{ display: "flex", alignItems: "center", gap: 6, cursor: selectedProduct.toko_id ? "pointer" : "default" }}
                    onClick={() => {
                      if (selectedProduct.toko_id) window.location.href = `/toko/${selectedProduct.toko_id}`;
                    }}
                  >
                    <Store size={14} />
                    <span style={{ fontSize: 14, color: "#2E7D4F", fontWeight: 700, textDecoration: selectedProduct.toko_id ? "underline" : "none" }}>
                      {selectedProduct.toko?.nama_toko || (selectedProduct as any).penjual || "Ciburial Official"}
                    </span>
                  </div>
                  
                </div>
              </div>

              {/* Harga Besar */}
              <div style={{ padding: "clamp(12px, 3vw, 16px)", background: "linear-gradient(135deg,rgba(111,175,135,.1),rgba(46,125,79,.05))", borderRadius: 12, border: "1.5px solid rgba(46,125,79,.15)" }}>
                <div style={{ fontSize: 12, color: "#4E5B52", fontWeight: 600, marginBottom: 8 }}>HARGA</div>
                <div className="fnt" style={{ fontSize: "clamp(28px,5vw,40px)", fontWeight: 800, color: "var(--warna-utama-sedang)" }}>
                  {fRp(selectedProduct.harga)}
                </div>
              </div>

              {/* Deskripsi */}
              <div>
                <h3 style={{ margin: "0 0 10px", color: "#1C3A2B", fontSize: 14, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em" }}>Deskripsi</h3>
                <p style={{ margin: 0, color: "#5A4A40", fontSize: 14, lineHeight: 1.6, fontWeight: 500 }}>
                  {selectedProduct.deskripsi || "Tidak ada deskripsi tersedia untuk produk ini."}
                </p>
              </div>

              {/* Quantity Selector */}
              <div style={{ display: "flex", alignItems: "center", gap: 16, padding: "clamp(12px, 3vw, 16px)", background: "rgba(46,125,79,.06)", borderRadius: 12, border: "1.5px solid rgba(46,125,79,.15)" }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#4E5B52", textTransform: "uppercase", letterSpacing: "0.05em" }}>Jumlah</span>
                <div style={{ display: "flex", alignItems: "center", gap: 10, background: "white", borderRadius: 8, padding: "clamp(2px, 1vw, 4px) clamp(6px, 2vw, 8px)", border: "1.5px solid rgba(46,125,79,.2)" }}>
                  <button
                    onClick={() => setDetailQty(Math.max(1, detailQty - 1))}
                    style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#2E7D4F", fontWeight: 800, width: 24, textAlign: "center", transition: "all 0.2s", padding: 0 }}
                    onMouseEnter={(e) => e.currentTarget.style.transform = "scale(1.2)"}
                    onMouseLeave={(e) => e.currentTarget.style.transform = "scale(1)"}
                  >
                    −
                  </button>
                  <span style={{ fontSize: 14, fontWeight: 800, color: "#1C3A2B", minWidth: 30, textAlign: "center" }}>{detailQty}</span>
                  <button
                    onClick={() => setDetailQty(detailQty + 1)}
                    style={{ background: "none", border: "none", fontSize: 18, cursor: "pointer", color: "#2E7D4F", fontWeight: 800, width: 24, textAlign: "center", transition: "all 0.2s", padding: 0 }}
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
                <button onClick={() => {
                  addToCart(selectedProduct, detailQty);
                  setSelectedProduct(null);
                  setDetailQty(1);
                }}
                  style={{ padding: "clamp(10px, 3vw, 14px) clamp(16px, 4vw, 24px)", background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 12, color: "var(--warna-utama-sedang)", fontSize: 15, fontWeight: 700, cursor: "pointer", minHeight: 48 }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 12px 28px rgba(46,125,79,.3)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 8px 20px rgba(46,125,79,.25)";
                  }}
                >
                  <ShoppingCart size={16} style={{ display: "inline", marginRight: 4 }} /> Tambah ke keranjang
                </button>

                {/* Beli Langsung */}
                <button onClick={() => {
                  setDirectCheckoutItems([{ ...selectedProduct!, qty: detailQty }]);
                  setSelectedProduct(null);
                  setDetailQty(1);
                  setShowCheckout(true);
                }}
                  style={{ padding: "clamp(10px, 3vw, 14px) clamp(16px, 4vw, 24px)", background: "var(--warna-aksi)", border: "none", borderRadius: 12, color: "#FFFDF8", fontSize: 15, fontWeight: 700, cursor: "pointer", minHeight: 48 }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = "translateY(-2px)";
                    e.currentTarget.style.boxShadow = "0 12px 28px rgba(184,148,63,.3)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = "translateY(0)";
                    e.currentTarget.style.boxShadow = "0 8px 20px rgba(184,148,63,.25)";
                  }}
                >
                  Beli sekarang
                </button>
              </div>
            </div>
          </div>

          {/* Reviews Section */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "clamp(20px, 5vw, 40px)" }} className="responsive-grid">
            {/* Rating Distribution (Left) */}
            <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 28px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
              <h3 style={{ margin: "0 0 24px", color: "#1C3A2B", fontSize: "clamp(14px, 3.5vw, 16px)", fontWeight: 800 }}>Rating &amp; ulasan</h3>

              {/* Big Rating Display */}
              <div style={{ textAlign: "center", marginBottom: 24, paddingBottom: 24, borderBottom: "2px solid rgba(46,125,79,.15)" }}>
                <div style={{ fontSize: "clamp(36px, 10vw, 56px)", fontWeight: 900, color: "#2E7D4F", marginBottom: 4, lineHeight: 1 }}>{totalRating}</div>
                <div style={{ fontSize: "clamp(18px, 6vw, 28px)", color: "var(--warna-aksen)", marginBottom: 8 }}>{"★".repeat(Math.round(parseFloat(totalRating)))}{"☆".repeat(5 - Math.round(parseFloat(totalRating)))}</div>
                <div style={{ fontSize: "clamp(11px, 3vw, 13px)", color: "#4E5B52", fontWeight: 600 }}>Berdasarkan {reviews.length} ulasan</div>
              </div>

              {/* Rating Distribution Bars */}
              {[5, 4, 3, 2, 1].map(star => (
                <div key={star} style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
                  <span style={{ fontSize: "clamp(11px, 3vw, 13px)", fontWeight: 700, color: "#1C3A2B", minWidth: 26 }}>{star} ★</span>
                  <div style={{ flex: 1, height: 8, background: "rgba(46,125,79,.1)", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "var(--warna-aksi)", width: `${reviews.length > 0 ? (ratingDist[star as keyof typeof ratingDist] / reviews.length * 100) : 0}%`, transition: "width 0.6s ease" }} />
                  </div>
                  <span style={{ fontSize: "clamp(10px, 2.5vw, 12px)", color: "#4E5B52", fontWeight: 600, minWidth: 24 }}>{ratingDist[star as keyof typeof ratingDist]}</span>
                </div>
              ))}
            </div>

            {/* Form Tambah Review (Right): bukti beli = pesanan selesai
                dengan nomor pesanan + nomor WA yang cocok (dicek server) */}
            <div style={{ background: "white", borderRadius: 16, padding: "clamp(16px, 4vw, 28px)", border: "1.5px solid rgba(46,125,79,.12)", boxShadow: "0 4px 16px rgba(46,125,79,.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: showReviewForm ? 20 : 0 }}>
                <h3 style={{ margin: 0, color: "#1C3A2B", fontSize: 16, fontWeight: 800 }}>Tulis ulasan</h3>
                <button onClick={() => setShowReviewForm(!showReviewForm)} style={{ background: "none", border: "1.5px solid #2E7D4F", borderRadius: 8, padding: "6px 12px", fontSize: 12, fontWeight: 700, color: "#2E7D4F", cursor: "pointer", transition: "all 0.3s" }}>{showReviewForm ? "Batal" : "Tulis Ulasan"}</button>
              </div>
              {showReviewForm ? (
                <form onSubmit={submitReview} style={{ display: "flex", flexDirection: "column", gap: 14, marginTop: 20 }}>
                  <p style={{ margin: 0, fontSize: 12, color: "#4E5B52", lineHeight: 1.6 }}>
                    Ulasan hanya diterima dari pembeli yang pesanannya sudah selesai. Isi nomor pesanan dan nomor WhatsApp yang dipakai saat memesan sebagai bukti.
                  </p>
                  <input
                    type="text"
                    placeholder="Nomor pesanan (contoh: MKT-…)"
                    value={newReview.order_id}
                    onChange={(e) => setNewReview({ ...newReview, order_id: e.target.value.toUpperCase() })}
                    style={{ padding: "10px 14px", borderRadius: 8, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
                  />
                  <input
                    type="tel"
                    placeholder="Nomor WhatsApp saat memesan"
                    value={newReview.no_wa}
                    onChange={(e) => setNewReview({ ...newReview, no_wa: e.target.value })}
                    style={{ padding: "10px 14px", borderRadius: 8, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box", fontFamily: "inherit" }}
                  />
                  <div>
                    <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#4E5B52", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>Rating</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      {[1, 2, 3, 4, 5].map(star => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReview({ ...newReview, rating: star })}
                          style={{ fontSize: 24, background: "none", border: "none", cursor: "pointer", opacity: star <= newReview.rating ? 1 : 0.4, transition: "all 0.2s" }}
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
                    style={{ padding: "10px 14px", borderRadius: 8, border: "1.5px solid rgba(46,125,79,.2)", fontSize: 13, outline: "none", boxSizing: "border-box", minHeight: 80, fontFamily: "inherit", resize: "vertical" }}
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    style={{ padding: "10px 16px", background: submittingReview ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", border: "none", borderRadius: 8, color: "#FFF", fontSize: 13, fontWeight: 700, cursor: submittingReview ? "not-allowed" : "pointer", transition: "all 0.2s", letterSpacing: "0.02em" }}
                  >
                    {submittingReview ? "Mengirim…" : "Kirim ulasan"}
                  </button>
                </form>
              ) : (
                <p style={{ margin: "12px 0 0", fontSize: 13, color: "#4E5B52", lineHeight: 1.5 }}>
                  Sudah membeli produk ini dan pesananmu selesai? Tulis ulasan dengan nomor pesanan dan nomor WhatsApp yang dipakai saat memesan.
                </p>
              )}
            </div>
          </div>

          {/* Recent Reviews */}
          {reviews.length > 0 && (
            <div style={{ marginTop: 40 }}>
              <h3 style={{ margin: "0 0 20px", color: "#1C3A2B", fontSize: 16, fontWeight: 800 }}>Ulasan Terbaru</h3>
              <div style={{ display: "grid", gap: 16 }}>
                {reviews.slice(0, 5).map((review, i) => (
                  <div key={i} style={{ background: "white", borderRadius: 12, padding: 20, border: "1px solid rgba(46,125,79,.12)", boxShadow: "0 2px 8px rgba(0,0,0,.04)" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 10 }}>
                      <div>
                        <h4 style={{ margin: "0 0 4px", color: "#1C3A2B", fontSize: 14, fontWeight: 700 }}>{review.nama}</h4>
                        <div style={{ fontSize: 12, color: "var(--warna-aksen)" }}>{"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}</div>
                      </div>
                      <div style={{ fontSize: 11, color: "#9A8C85" }}>
                        {new Date(review.created_at).toLocaleDateString("id-ID")}
                      </div>
                    </div>
                    <p style={{ margin: "10px 0 0", color: "#5A4A40", fontSize: 13, lineHeight: 1.5 }}>
                      {review.komentar}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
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

          <button onClick={() => setShowCart(false)} style={{ display: "flex", alignItems: "center", gap: 6, background: "none", border: "none", cursor: "pointer", fontSize: 14, fontWeight: 700, color: "#2E7D4F", padding: "6px 0", alignSelf: "flex-start", transition: "all 0.3s" }}
            onMouseEnter={(e) => e.currentTarget.style.transform = "translateX(-4px)"}
            onMouseLeave={(e) => e.currentTarget.style.transform = "translateX(0)"}
          >
            ← Lanjut Belanja
          </button>

          <h2 style={{ margin: 0, color: "var(--warna-utama)", fontSize: "clamp(24px, 4vw, 32px)", fontWeight: 800 }}>Keranjang</h2>

          <div style={{ display: "flex", gap: 24, flexWrap: "wrap", alignItems: "flex-start" }}>
            {/* List Barang */}
            <div style={{ flex: "1 1 60%", minWidth: 300, background: "linear-gradient(135deg,rgba(255,254,249,.9),rgba(250,248,243,.8))", borderRadius: 14, padding: 28, boxShadow: "0 8px 24px rgba(46,125,79,.08)", border: "1.5px solid rgba(46,125,79,.12)" }}>
              {cart.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "#5A4A40" }}>
                  <div style={{ display: "flex", justifyContent: "center", marginBottom: 20 }}><ShoppingCart size={56} strokeWidth={1} /></div>
                  <h3 style={{ margin: "0 0 12px 0", color: "#1C3A2B", fontSize: "clamp(18px, 3vw, 22px)", fontWeight: 800 }}>Keranjangmu kosong</h3>
                  <p style={{ margin: 0, fontSize: 14 }}>Belum ada barang di keranjang. Lihat produk warga, lalu tambahkan yang kamu butuhkan.</p>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {/* PILIH SEMUA */}
                  <div style={{ display: "flex", alignItems: "center", gap: 12, paddingBottom: 16, borderBottom: "1.5px solid rgba(46,125,79,.15)" }}>
                    <input 
                      type="checkbox"
                      checked={cart.length > 0 && cart.every(c => c.selected !== false)}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setCart(prev => prev.map(c => ({ ...c, selected: checked })));
                      }}
                      style={{ width: 18, height: 18, accentColor: "#2E7D4F", cursor: "pointer" }}
                    />
                    <span style={{ fontSize: 14, fontWeight: 700, color: "#1C3A2B" }}>Pilih Semua Produk</span>
                  </div>

                  {cart.map((item) => (
                    <div key={item.id} style={{ display: "flex", gap: 12, borderBottom: "1.5px solid rgba(46,125,79,.15)", paddingBottom: 20 }}>
                      <div style={{ display: "flex", alignItems: "center" }}>
                        <input 
                          type="checkbox"
                          checked={item.selected !== false}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setCart(prev => prev.map(c => c.id === item.id ? { ...c, selected: checked } : c));
                          }}
                          style={{ width: 18, height: 18, accentColor: "#2E7D4F", cursor: "pointer" }}
                        />
                      </div>
                      <div style={{ width: 70, height: 70, borderRadius: 8, background: "linear-gradient(135deg,rgba(111,175,135,.08),rgba(46,125,79,.04))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32, flexShrink: 0, border: "1.5px solid rgba(46,125,79,.12)" }}>
                        {item.foto ? <img src={item.foto} alt={item.nama} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }} /> : (item.icon || <Package size={40} strokeWidth={1} />)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "#1C3A2B", marginBottom: 2, lineHeight: 1.3, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{item.nama}</div>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "#4E5B52", marginBottom: 4 }}>{namaTokoItem(item)}</div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: "var(--warna-utama-sedang)", marginBottom: 8 }}>{fRp(item.harga)}</div>

                        {/* Input Catatan */}
                        <div style={{ marginBottom: 10 }}>
                          <input 
                            type="text"
                            placeholder="Tulis catatan (opsional)"
                            value={item.catatan || ""}
                            onChange={(e) => setCart(prev => prev.map(c => c.id === item.id ? { ...c, catatan: e.target.value } : c))}
                            style={{ width: "100%", padding: "6px 10px", fontSize: 12, borderRadius: 6, border: "1.5px solid rgba(46,125,79,.15)", outline: "none", background: "rgba(255,254,249,.8)", color: "#1C3A2B" }}
                          />
                        </div>

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                          <button onClick={() => removeFromCart(item.id)} style={{ background: "none", border: "none", color: "#C4533A", fontSize: 12, fontWeight: 600, cursor: "pointer", padding: 0, transition: "all 0.3s", display: "flex", alignItems: "center", gap: 4 }}
                          >
                            <Trash2 size={14} /> Hapus
                          </button>

                          <div style={{ display: "flex", alignItems: "center", gap: 8, border: "1.5px solid rgba(46,125,79,.2)", borderRadius: 6, padding: "4px 8px", background: "rgba(255,254,249,.8)" }}>
                            <button onClick={() => item.qty > 1 ? updateQty(item.id, -1) : removeFromCart(item.id)} style={{ background: "none", border: "none", color: item.qty > 1 ? "#2E7D4F" : "#5A4A40", fontSize: 14, fontWeight: 700, cursor: "pointer", width: 20, transition: "all 0.3s", display: "flex", justifyContent: "center", alignItems: "center" }}>−</button>
                            <span style={{ fontSize: 13, fontWeight: 600, color: "#1C3A2B", minWidth: 16, textAlign: "center" }}>{item.qty}</span>
                            <button onClick={() => updateQty(item.id, 1)} style={{ background: "none", border: "none", color: "#2E7D4F", fontSize: 14, fontWeight: 700, cursor: "pointer", width: 20, transition: "all 0.3s", display: "flex", justifyContent: "center", alignItems: "center" }}>+</button>
                          </div>
                        </div>

                        <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid rgba(46,125,79,.1)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                          <span style={{ fontSize: 11, color: "#4E5B52", fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>Subtotal</span>
                          <span style={{ fontSize: 14, fontWeight: 800, color: "#2E7D4F" }}>{fRp(item.harga * item.qty)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Ringkasan */}
            <div style={{ flex: "1 1 30%", minWidth: 280, background: "linear-gradient(135deg,rgba(255,254,249,.95),rgba(250,248,243,.9))", borderRadius: 14, padding: 28, boxShadow: "0 8px 24px rgba(46,125,79,.12)", position: "sticky", top: 100, border: "1.5px solid rgba(46,125,79,.12)" }}>
              <h3 style={{ margin: "0 0 16px 0", color: "var(--warna-utama)", fontSize: 18, fontWeight: 800 }}>Ringkasan</h3>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 16, fontSize: 13, color: "#5A4A40", fontWeight: 500 }}>
                <span>Barang dipilih ({cart.filter(c => c.selected !== false).length})</span>
                <span style={{ fontWeight: 600 }}>{fRp(totalCartPrice)}</span>
              </div>
              <hr style={{ border: "none", borderTop: "1.5px solid rgba(46,125,79,.15)", margin: "20px 0" }} />
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, fontSize: 16, fontWeight: 800, color: "var(--warna-utama)" }}>
                <span>Total</span>
                <span>{fRp(totalCartPrice)}</span>
              </div>

              <button
                onClick={() => { 
                  const dipilih = cart.filter(c => c.selected !== false);
                  if (dipilih.length === 0) {
                    alert("Pilih minimal 1 produk untuk checkout!");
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
                disabled={cart.filter(c => c.selected !== false).length === 0}
                style={{ width: "100%", padding: "14px", borderRadius: 10, fontSize: 16, fontWeight: 700, border: "none", cursor: cart.filter(c => c.selected !== false).length === 0 ? "not-allowed" : "pointer", background: cart.filter(c => c.selected !== false).length === 0 ? "var(--warna-permukaan-lembut)" : "var(--warna-aksi)", color: cart.filter(c => c.selected !== false).length === 0 ? "#5A4A40" : "#FFF", transition: "all 0.3s", letterSpacing: ".05em", boxShadow: cart.filter(c => c.selected !== false).length === 0 ? "none" : "0 8px 16px rgba(46,125,79,.2)" }}
              >
                {`Lanjut bayar (${cart.filter(c => c.selected !== false).length} barang)`}
              </button>
              <p style={{ margin: "14px 0 0", fontSize: 12, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.55 }}>
                Ongkos kirim dihitung di langkah berikutnya. Satu pesanan hanya untuk satu toko.
              </p>
            </div>
          </div>

        </div>
      </div>
    );
  }

  // ─── DAFTAR PRODUK ────────────────────────────────────────────────────
  const jumlahKeranjang = cart.reduce((n, c) => n + c.qty, 0);
  return (
    <div className="pi" style={{ paddingTop: "clamp(16px,3vw,40px)", paddingBottom: "clamp(32px,5vw,64px)", background: "var(--warna-latar)", minHeight: "100vh" }}>
      <div style={{ maxWidth: 1280, margin: "0 auto", padding: "0 clamp(12px,2.5vw,20px)" }}>

        <header style={{ background: "var(--warna-utama-pekat)", borderRadius: 16, padding: "clamp(16px,3vw,24px)", marginBottom: 16 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div>
              <h2 className="fnt" style={{ margin: 0, fontSize: "clamp(21px,4vw,28px)", fontWeight: 700, color: "#FAF7F1" }}>
                Marketplace Ciburial — Produk warga Ciburial
              </h2>
              <p style={{ margin: "4px 0 0", fontSize: 13, color: "rgba(250,247,241,.82)", lineHeight: 1.55 }}>
                Hasil bumi dan buatan warga RW 08. Ambil di kampung, diantar kurir kampung, atau dikirim ekspedisi.
              </p>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" onClick={() => { window.location.href = "/cek-pesanan"; }}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid rgba(250,247,241,.35)", background: "transparent", color: "#FAF7F1", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Package size={16} /> Cek Pesanan
              </button>
              <button type="button" onClick={() => setShowCart(true)}
                style={{ position: "relative", minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid rgba(250,247,241,.35)", background: "transparent", color: "#FAF7F1", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <ShoppingCart size={16} /> Keranjang
                {jumlahKeranjang > 0 && (
                  <span aria-label={`${jumlahKeranjang} barang di keranjang`}
                    style={{ background: "var(--warna-aksen)", color: "#1C3A2B", fontSize: 11, fontWeight: 800, padding: "1px 7px", borderRadius: 99 }}>
                    {jumlahKeranjang}
                  </span>
                )}
              </button>
              <button type="button" onClick={() => { window.location.href = "/seller"; }}
                style={{ minHeight: 44, padding: "0 14px", borderRadius: 10, border: "1px solid rgba(250,247,241,.35)", background: "transparent", color: "#FAF7F1", fontSize: 13, fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <Store size={16} /> Masuk Penjual
              </button>
            </div>
          </div>
          <div style={{ position: "relative" }}>
            <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", color: "var(--warna-teks-samar)", display: "flex" }}>
              <Search size={16} />
            </span>
            <input
              type="search"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Cari nama produk atau toko"
              aria-label="Cari produk"
              style={{ width: "100%", minHeight: 48, padding: "12px 12px 12px 38px", borderRadius: 10, border: "none", color: "var(--warna-teks)", background: "var(--warna-permukaan)", fontSize: 14, outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <p style={{ margin: "12px 2px 0", fontSize: 12, color: "rgba(250,247,241,.78)", lineHeight: 1.6 }}>
            Harga ditetapkan penjual warga · Bayar QRIS, e-wallet, atau transfer · Satu pesanan untuk satu toko
          </p>
        </header>

        {iklan.length > 0 && !dataLoad && (
          <div style={{ marginBottom: 16, position: "relative", borderRadius: 12, overflow: "hidden", border: "1px solid var(--warna-garis)" }}>
            <div ref={sliderRef} style={{ display: "flex", overflowX: "hidden", scrollSnapType: "x mandatory" }}>
              {iklan.map((ik, i) => (
                <div key={ik.id || i} style={{ flex: "0 0 100%", scrollSnapAlign: "start", position: "relative", aspectRatio: "16/9", minHeight: 200, maxHeight: 380, background: "#000", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {ik.tipe === "video" ? (
                    <video src={ik.mediaUrl} muted playsInline
                      onEnded={() => { if (iklan.length > 1) setActiveSlide(x => (x + 1) % iklan.length); }}
                      style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                  ) : (
                    <img src={ik.mediaUrl} alt={ik.judul} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  )}
                </div>
              ))}
            </div>
            {iklan.length > 1 && (
              <>
                <button type="button" aria-label="Iklan sebelumnya"
                  onClick={() => setActiveSlide(x => (x - 1 + iklan.length) % iklan.length)}
                  style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,.5)", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <ChevronLeft size={22} />
                </button>
                <button type="button" aria-label="Iklan berikutnya"
                  onClick={() => setActiveSlide(x => (x + 1) % iklan.length)}
                  style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", width: 44, height: 44, borderRadius: "50%", background: "rgba(0,0,0,.5)", border: "none", color: "white", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>
        )}

        {kategoriList.length > 1 && (
          <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 6, marginBottom: 14 }} className="hide-scroll" role="group" aria-label="Saring kategori">
            {kategoriList.map(k => (
              <button key={k} type="button" onClick={() => setActiveKat(k)} aria-pressed={activeKat === k}
                className={activeKat === k ? "mp-chip mp-chip-aktif" : "mp-chip"}>
                {k}
              </button>
            ))}
          </div>
        )}

        <h3 style={{ margin: "0 0 14px", color: "var(--warna-utama)", fontSize: 19, fontWeight: 800 }}>
          {search.trim()
            ? `Hasil pencarian "${search.trim()}"`
            : activeKat === "Semua" ? "Semua produk" : `Produk ${activeKat}`}
        </h3>

        {dataLoad ? (
          <div className="mp-grid" aria-label="Memuat produk">
            {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="sk" style={{ height: 240, borderRadius: 16 }} />)}
          </div>
        ) : filteredProduk.length === 0 ? (
          <div className="kartu-tenang" style={{ padding: "36px 20px", textAlign: "center" }}>
            <p style={{ margin: "0 0 6px", fontSize: 16, fontWeight: 700, color: "var(--warna-utama)" }}>
              {produk.length === 0 ? "Belum ada produk yang dijual" : "Tidak ada produk yang cocok"}
            </p>
            <p style={{ margin: "0 auto", maxWidth: 420, fontSize: 13, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
              {produk.length === 0
                ? "Produk warga akan tampil di sini setelah penjual menambahkannya."
                : "Coba kata lain, atau hapus saringan kategori."}
            </p>
            {produk.length > 0 && (search.trim() || activeKat !== "Semua") && (
              <button type="button" className="mp-chip" style={{ marginTop: 14 }}
                onClick={() => { setSearch(""); setActiveKat("Semua"); }}>
                Tampilkan semua produk
              </button>
            )}
          </div>
        ) : (
          <div className="mp-grid">
            {filteredProduk.map((p) => {
              const sellerName = p.toko?.nama_toko || (p as any).penjual || "Warga Ciburial";
              const photos = (p as any)?.fotos && Array.isArray((p as any).fotos) && (p as any).fotos.length > 0 ? (p as any).fotos : [p.foto];
              return (
                <ProductCard
                  key={p.id}
                  p={p}
                  photos={photos}
                  sellerName={sellerName}
                  onDetail={() => setSelectedProduct(p)}
                  onBuy={() => {
                    setDirectCheckoutItems([{ ...p, qty: 1 }]);
                    setShowCheckout(true);
                  }}
                  onAddToCart={() => addToCart(p)}
                />
              );
            })}
          </div>
        )}

        {!dataLoad && filteredProduk.length > 0 && (
          <p style={{ margin: "28px 0 0", fontSize: 12, color: "var(--warna-teks-samar)", textAlign: "center", lineHeight: 1.6 }}>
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
