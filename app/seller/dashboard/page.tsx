"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Store, Package, ShoppingBag, LogOut, Plus, Edit2, 
  Trash2, Wallet, CheckCircle, Clock, X, Image as ImageIcon,
  Upload, Loader2, Settings
} from "@/components/ui/IkonTangan";
import "../../globals.css";
import { KATEGORI_PRODUK, normalisasiKategoriProduk, labelKategoriProduk } from "@/lib/kategori-produk";
import { hitungKomisi, penghasilanBersih, KOMISI_MARKETPLACE_PERSEN } from "@/lib/komisi";
import { SITUS } from "@/lib/domain";

export default function SellerDashboard() {
  const router = useRouter();
  const [tokoId, setTokoId] = useState<string | null>(null);
  const [toko, setToko] = useState<any>(null);
  const [tab, setTab] = useState<"dashboard" | "produk" | "pesanan" | "pengaturan">("dashboard");
  const [produk, setProduk] = useState<any[]>([]);
  const [pesanan, setPesanan] = useState<any[]>([]);
  const [totalPenjualan, setTotalPenjualan] = useState(0);
  const [sqlAktif, setSqlAktif] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showFormProduk, setShowFormProduk] = useState(false);
  const [formProduk, setFormProduk] = useState({
    id: "", nama: "", deskripsi: "", harga: 0, kategori: "makanan-minuman", fotos: [] as string[],
    stok: "", berat_gram: ""
  });
  const [filterPesanan, setFilterPesanan] = useState("semua");
  const [resiInput, setResiInput] = useState<Record<string, string>>({});
  const [cariProduk, setCariProduk] = useState("");
  const [formToko, setFormToko] = useState({
    nama_toko: "", deskripsi: "", foto_toko: ""
  });
  const [savingToko, setSavingToko] = useState(false);
  const [passwordTerpasang, setPasswordTerpasang] = useState(false);
  const [passwordSqlAktif, setPasswordSqlAktif] = useState<boolean | null>(null);
  const [noWaAkhir, setNoWaAkhir] = useState("");
  const [formPassword, setFormPassword] = useState({ otp: "", password_lama: "", password_baru: "", ulangi: "" });
  const [kirimOtpLoading, setKirimOtpLoading] = useState(false);
  const [simpanPasswordLoading, setSimpanPasswordLoading] = useState(false);

  useEffect(() => { fetchData(); }, [tab]);

  async function fetchData() {
    setLoading(true);
    try {
      const res = await fetch("/api/seller/data");
      if (res.status === 401) { router.push("/seller"); return; }
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        setToko(data.toko);
        setTokoId(data.toko.id);
        setFormToko({
          nama_toko: data.toko.nama_toko || "",
          deskripsi: data.toko.deskripsi || "",
          foto_toko: data.toko.foto_toko || ""
        });
        setProduk(data.produk || []);
        setPesanan(data.pesanan || []);
        setTotalPenjualan(Number(data.total_penjualan) || 0);
        setSqlAktif(data.sql_ekspedisi_aktif === true);
        setPasswordTerpasang(data.password_terpasang === true);
        setPasswordSqlAktif(data.password_sql_aktif === true);
        setNoWaAkhir(String(data.no_wa_akhir || ""));
      }
    } catch {}
    setLoading(false);
  }

  async function handleLogout() {
    await fetch("/api/seller/logout", { method: "POST" }).catch(() => {});
    localStorage.removeItem("seller_session");
    router.push("/seller");
  }

  const uploadToSupabase = async (file: File) => {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch("/api/seller/upload", { method: "POST", body: form });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.url) throw new Error(data?.error || "Gagal upload");
    return data.url as string;
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    
    if (formProduk.fotos.length + files.length > 5) {
      alert("Maksimal 5 foto per produk.");
      return;
    }

    setUploading(true);
    try {
      const newUrls = [...formProduk.fotos];
      for (const file of files) {
        if (!file.type.startsWith("image/")) continue;
        const url = await uploadToSupabase(file);
        newUrls.push(url);
      }
      setFormProduk({ ...formProduk, fotos: newUrls });
    } catch (err) {
      console.error(err);
      alert("Gagal mengunggah gambar. Silakan coba lagi.");
    } finally {
      setUploading(false);
      // Reset input value so the same file can be selected again
      e.target.value = '';
    }
  };

  const removeFoto = (index: number) => {
    const newFotos = [...formProduk.fotos];
    newFotos.splice(index, 1);
    setFormProduk({ ...formProduk, fotos: newFotos });
  };

  const uploadFotoToko = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    setUploading(true);
    try {
      const url = await uploadToSupabase(e.target.files[0]);
      setFormToko({ ...formToko, foto_toko: url });
    } catch (err: any) {
      alert("Gagal upload foto toko: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  async function simpanPengaturanToko() {
    if (!formToko.nama_toko.trim()) return alert("Nama toko tidak boleh kosong!");
    setSavingToko(true);
    try {
      const res = await fetch("/api/seller/toko", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formToko),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error || "Gagal menyimpan");
      alert("Pengaturan toko berhasil disimpan!");
      fetchData();
    } catch (e: any) {
      alert("Gagal menyimpan: " + e.message);
    } finally {
      setSavingToko(false);
    }
  }

  async function kirimOtpPassword() {
    setKirimOtpLoading(true);
    try {
      const res = await fetch("/api/seller/password/otp", { method: "POST" });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error || "Gagal mengirim OTP");
      alert(data.message || "OTP terkirim ke WhatsApp toko.");
    } catch (e: any) {
      alert("Gagal mengirim OTP: " + e.message);
    } finally {
      setKirimOtpLoading(false);
    }
  }

  async function simpanPassword() {
    if (formPassword.password_baru.length < 8) return alert("Password baru minimal 8 karakter.");
    if (formPassword.password_baru !== formPassword.ulangi) return alert("Ulangi password baru tidak sama.");
    if (!formPassword.otp && !formPassword.password_lama) {
      return alert("Isi kode OTP dari WhatsApp toko, atau password lama, untuk verifikasi.");
    }
    setSimpanPasswordLoading(true);
    try {
      const res = await fetch("/api/seller/password", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          password_baru: formPassword.password_baru,
          otp: formPassword.otp || undefined,
          password_lama: formPassword.password_lama || undefined,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) throw new Error(data?.error || "Gagal menyimpan password");
      alert(data.message || "Password penjual tersimpan.");
      setFormPassword({ otp: "", password_lama: "", password_baru: "", ulangi: "" });
      fetchData();
    } catch (e: any) {
      alert("Gagal menyimpan password: " + e.message);
    } finally {
      setSimpanPasswordLoading(false);
    }
  }

  async function simpanProduk() {
    if (!formProduk.nama || formProduk.harga <= 0) {
      alert("Nama dan harga valid wajib diisi.");
      return;
    }
    const res = await fetch("/api/seller/produk", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...formProduk,
        stok: formProduk.stok === "" ? null : Number(formProduk.stok),
        berat_gram: formProduk.berat_gram === "" ? null : Number(formProduk.berat_gram),
      }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      alert("Gagal menyimpan produk: " + (data?.error || ""));
      return;
    }
    setShowFormProduk(false);
    setFormProduk({ id: "", nama: "", deskripsi: "", harga: 0, kategori: "makanan-minuman", fotos: [], stok: "", berat_gram: "" });
    fetchData();
  }

  async function hapusProduk(id: string) {
    if (!confirm("Hapus produk ini?")) return;
    await fetch("/api/seller/produk", {
      method: "DELETE", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    fetchData();
  }

  async function updateStatusPesanan(id: string, statusBaru: string) {
    if (statusBaru === "dibatalkan" && !confirm("Batalkan pesanan ini?")) return;
    try {
      const res = await fetch("/api/seller/pesanan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id, status: statusBaru,
          // Resi yang sudah diketik ikut terkirim saat menandai dikirim.
          ...(statusBaru === "dikirim" && (resiInput[id] ?? "").trim()
            ? { no_resi: (resiInput[id] ?? "").trim() } : {}),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        alert(data?.error || "Status pesanan gagal diubah. Coba lagi.");
        return;
      }
    } catch {
      alert("Gagal menghubungi server. Status belum berubah.");
      return;
    }
    fetchData();
  }

  async function simpanResi(id: string) {
    const noResi = (resiInput[id] ?? "").trim();
    if (!noResi) return alert("Isi nomor resinya dulu.");
    try {
      const res = await fetch("/api/seller/pesanan", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, no_resi: noResi }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) return alert(data?.error || "Nomor resi gagal disimpan.");
      alert("Nomor resi tersimpan. Pembeli bisa melihatnya di Cek Pesanan.");
      fetchData();
    } catch {
      alert("Gagal menghubungi server. Nomor resi belum tersimpan.");
    }
  }

  const LABEL_STATUS: Record<string, string> = {
    pending: "Menunggu Pembayaran",
    dibayar: "Sudah Dibayar",
    diproses: "Diproses",
    dikirim: "Sedang Dikirim",
    selesai: "Selesai",
    dibatalkan: "Dibatalkan",
  };
  const labelStatusOrd = (ord: any) =>
    ord.status === "dikirim" && ord.metode_kirim === "ambil_sendiri"
      ? "Siap Diambil"
      : LABEL_STATUS[ord.status] || ord.status;
  const nomorWaTautan = (noWa: string) => {
    const digit = (noWa || "").replace(/\D/g, "");
    return digit.startsWith("62") ? digit : "62" + digit.replace(/^0+/, "");
  };


  const rupiah = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
  const pesananDibayar = pesanan.filter(p => ["dibayar", "diproses", "dikirim", "selesai"].includes(p.status));
  const perluProses = pesanan.filter(p => p.status === "dibayar");
  const menungguBayar = pesanan.filter(p => p.status === "pending");
  const perluResi = pesanan.filter(p => p.status === "diproses" && !p.no_resi && p.metode_kirim === "ekspedisi");
  const stokMenipis = produk.filter(p => p.stok !== null && p.stok !== undefined && Number(p.stok) <= 5);
  const beratBelumDiisi = produk.filter(p => !(Number(p.berat_gram) > 0));
  const sekarang = new Date();
  const pesananBulanIni = pesananDibayar
    .filter(p => { const d = new Date(p.created_at); return d.getMonth() === sekarang.getMonth() && d.getFullYear() === sekarang.getFullYear(); });
  const penjualanBulanIni = pesananBulanIni
    .reduce((s2, p) => s2 + (Number(p.total_harga) || 0), 0);
  // Komisi dihitung per pesanan, sama persis dengan yang dicatat ke kas
  // kampung, supaya angka dashboard dan Transparansi tidak selisih
  // pembulatan.
  const komisiBulanIni = pesananBulanIni
    .reduce((s2, p) => s2 + hitungKomisi(Number(p.total_harga) || 0), 0);
  const penghasilanBulanIni = Math.max(0, penjualanBulanIni - komisiBulanIni);
  const tujuhHari = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(sekarang); d.setDate(d.getDate() - (6 - i));
    const total = pesananDibayar
      .filter(p => { const t = new Date(p.created_at); return t.getDate() === d.getDate() && t.getMonth() === d.getMonth() && t.getFullYear() === d.getFullYear(); })
      .reduce((s2, p) => s2 + (Number(p.total_harga) || 0), 0);
    return { label: d.toLocaleDateString("id-ID", { weekday: "short" }), total };
  });
  const maksHarian = Math.max(...tujuhHari.map(h => h.total), 1);
  const terlarisMap = new Map<string, { nama: string; qty: number; total: number }>();
  pesananDibayar.forEach(p => (p.items || []).forEach((it: any) => {
    const k = String(it.nama || "Produk");
    const cur = terlarisMap.get(k) || { nama: k, qty: 0, total: 0 };
    cur.qty += Number(it.qty) || 1;
    cur.total += (Number(it.harga) || 0) * (Number(it.qty) || 1);
    terlarisMap.set(k, cur);
  }));
  const produkTerlaris = [...terlarisMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const pesananTerbaru = pesanan.slice(0, 5);

  if (loading && !toko) return <div className="min-h-screen flex items-center justify-center bg-[var(--cr)]"><Loader2 className="animate-spin text-[var(--accent)]" size={41.5} /></div>;

  return (
    <div className="min-h-screen bg-[var(--cr)] font-sans flex flex-col md:flex-row overflow-x-clip">
      {/* Sidebar Mobile */}
      <div className="md:hidden bg-[var(--warna-permukaan)] border-b border-[var(--bo)] p-4 flex items-center justify-between sticky top-0 z-50 shadow-sm">
        <div className="font-bold text-[var(--fo)] flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-[var(--warna-utama)] text-white flex items-center justify-center shadow-md">
            <Store size={17.5} />
          </div>
          {toko?.nama_toko}
        </div>
        <button onClick={handleLogout} className="p-2 bg-[var(--rb)] text-[var(--rt)] rounded-full shadow-sm hover:bg-[#F9ECE8] transition-colors"><LogOut size={19.5} /></button>
      </div>

      {/* Sidebar Desktop */}
      <div className="hidden md:flex flex-col w-72 bg-[var(--warna-permukaan)] border-r border-[var(--bo)] min-h-screen sticky top-0 shadow-[4px_0_24px_rgba(45,90,64,0.03)]">
        <div className="p-8 border-b border-[var(--bo)] relative overflow-hidden">
          <div className="w-16 h-16 bg-[var(--warna-utama)] rounded-2xl flex items-center justify-center text-white mb-4 shadow-lg shadow-[var(--fo)]/20 relative z-10">
            <Store size={33.5} />
          </div>
          <div className="font-bold text-xl text-[var(--tp)] relative z-10">{toko?.nama_toko}</div>
          <div className="text-sm font-semibold text-[var(--ts)] flex items-center gap-1.5 mt-2 relative z-10 bg-[var(--gb)] w-fit px-3 py-1 rounded-full border border-[var(--accent)]/20"><CheckCircle size={15.5} className="text-[var(--accent)]"/> Toko Terverifikasi</div>
        </div>
        <div className="flex-1 p-5 space-y-2">
          {[
            { id: "dashboard", icon: <Wallet size={21.5}/>, label: "Dashboard" },
            { id: "produk", icon: <Package size={21.5}/>, label: "Katalog Produk" },
            { id: "pesanan", icon: <ShoppingBag size={21.5}/>, label: "Pesanan Masuk", badge: perluProses.length + perluResi.length },
            { id: "pengaturan", icon: <Settings size={21.5}/>, label: "Pengaturan Toko" },
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => setTab(item.id as any)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-xl font-bold transition-all duration-300 ${
                tab === item.id 
                  ? "bg-[var(--warna-utama)] text-white shadow-md shadow-[var(--fo)]/20 translate-x-1" 
                  : "text-[var(--ts)] hover:bg-[var(--gb)] hover:text-[var(--fo)]"
              }`}
            >
              {item.icon} {item.label}
              {(item as any).badge > 0 && <span className="ml-auto min-w-6 h-6 px-1.5 rounded-full bg-[var(--warna-aksen)] text-white text-xs font-black flex items-center justify-center">{(item as any).badge}</span>}
            </button>
          ))}
        </div>
        <div className="p-5 border-t border-[var(--bo)]">
          <button onClick={handleLogout} className="w-full flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl font-bold text-[var(--rt)] bg-[var(--rb)] border border-[var(--rt)]/10 hover:bg-[#F9ECE8] transition-all shadow-sm">
            <LogOut size={19.5}/> Keluar Dasbor
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 min-w-0 p-4 pb-24 md:p-10 md:pb-10 max-w-[1200px] mx-auto w-full">
        
        {/* Mobile Navigation Tabs */}
        <div className="hidden">
          {[
            { id: "dashboard", label: "Ringkasan" },
            { id: "produk", label: "Produk" },
            { id: "pesanan", label: "Pesanan" },
            { id: "pengaturan", label: "Pengaturan" },
          ].map(item => (
            <button 
              key={item.id} 
              onClick={() => setTab(item.id as any)}
              className={`flex-1 py-2.5 text-sm font-bold rounded-xl transition-all duration-300 ${
                tab === item.id ? "bg-[var(--warna-utama)] text-white shadow-md shadow-[var(--fo)]/20" : "text-[var(--ts)]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === "dashboard" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 md:pb-0 min-w-0 max-w-full">
            {/* Kepala toko ala Seller Center */}
            <div className="rounded-[24px] bg-[var(--warna-utama)] text-[#FAF7F1] p-5 md:p-7 mb-5 flex items-center gap-4">
              <div className="w-14 h-14 md:w-16 md:h-16 rounded-2xl bg-[#FAF7F1]/10 border border-[#FAF7F1]/25 overflow-hidden flex items-center justify-center shrink-0">
                {toko?.foto_toko ? <img src={toko.foto_toko} alt={toko.nama_toko} className="w-full h-full object-cover" /> : <Store size={29.5} />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-bold text-lg md:text-2xl leading-tight truncate">{toko?.nama_toko}</div>
                <div className="text-sm text-[#FAF7F1]/80 flex items-center gap-1.5 mt-0.5"><CheckCircle size={15.5} /> Toko warga Ciburial · {produk.length} produk</div>
              </div>
              <button onClick={() => { setFormProduk({ id: "", nama: "", deskripsi: "", harga: 0, kategori: "makanan-minuman", fotos: [], stok: "", berat_gram: "" }); setShowFormProduk(true); setTab("produk"); }}
                className="hidden sm:flex items-center gap-2 bg-[var(--warna-aksen)] text-white font-bold text-sm px-4 py-3 rounded-xl shrink-0">
                <Plus size={17.5} /> Tambah Produk
              </button>
            </div>

            {/* Angka utama */}
            <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] lg:grid-cols-4 gap-3 md:gap-4 mb-5">
              {[
                { label: "Penghasilan bersih bulan ini", nilai: rupiah(penghasilanBulanIni), ket: `Sesudah komisi kampung ${KOMISI_MARKETPLACE_PERSEN}% (${rupiah(komisiBulanIni)}), ongkir tidak dipotong` },
                { label: "Total penjualan", nilai: rupiah(totalPenjualan), ket: `${pesananDibayar.length} pesanan terbayar` },
                { label: "Pesanan perlu diproses", nilai: String(perluProses.length), ket: `${menungguBayar.length} menunggu pembayaran` },
                { label: "Stok menipis", nilai: String(stokMenipis.length), ket: stokMenipis.length ? "Stok 5 atau kurang, segera isi" : "Semua stok aman" },
              ].map(k => (
                <div key={k.label} className="bg-[var(--warna-permukaan)] border border-[var(--bo)] rounded-2xl p-4 md:p-5 min-w-0">
                  <div className="text-[12.5px] font-bold text-[var(--ts)] uppercase">{k.label}</div>
                  <div className="text-xl md:text-2xl font-black text-[var(--tp)] mt-1.5 leading-none">{k.nilai}</div>
                  <div className="text-xs text-[var(--ts)] mt-1.5">{k.ket}</div>
                </div>
              ))}
            </div>

            {/* Perlu tindakan */}
            {(perluProses.length > 0 || perluResi.length > 0 || stokMenipis.length > 0 || beratBelumDiisi.length > 0) && (
              <div className="bg-[var(--warna-permukaan)] border border-[var(--bo)] rounded-2xl p-4 md:p-5 mb-5">
                <h3 className="font-bold text-[var(--tp)] mb-3">Perlu tindakan</h3>
                <div className="divide-y divide-[var(--bo)]">
                  {perluProses.length > 0 && (
                    <button onClick={() => { setFilterPesanan("dibayar"); setTab("pesanan"); }} className="w-full flex items-center gap-3 py-3 text-left min-h-[44px]">
                      <span className="w-9 h-9 rounded-xl bg-[var(--gb)] text-[var(--fo)] flex items-center justify-center shrink-0"><ShoppingBag size={18.5} /></span>
                      <span className="flex-1 text-sm font-semibold text-[var(--tp)]">{perluProses.length} pesanan sudah dibayar, menunggu diproses</span>
                      <span className="text-sm font-bold text-[var(--fo)]">Proses</span>
                    </button>
                  )}
                  {perluResi.length > 0 && (
                    <button onClick={() => { setFilterPesanan("diproses"); setTab("pesanan"); }} className="w-full flex items-center gap-3 py-3 text-left min-h-[44px]">
                      <span className="w-9 h-9 rounded-xl bg-[var(--gb)] text-[var(--fo)] flex items-center justify-center shrink-0"><Package size={18.5} /></span>
                      <span className="flex-1 text-sm font-semibold text-[var(--tp)]">{perluResi.length} pesanan ekspedisi belum ada nomor resi</span>
                      <span className="text-sm font-bold text-[var(--fo)]">Isi resi</span>
                    </button>
                  )}
                  {stokMenipis.length > 0 && (
                    <button onClick={() => setTab("produk")} className="w-full flex items-center gap-3 py-3 text-left min-h-[44px]">
                      <span className="w-9 h-9 rounded-xl bg-[var(--rb)] text-[var(--rt)] flex items-center justify-center shrink-0"><Package size={18.5} /></span>
                      <span className="flex-1 text-sm font-semibold text-[var(--tp)]">{stokMenipis.map(p => p.nama).slice(0, 2).join(", ")}{stokMenipis.length > 2 ? ` dan ${stokMenipis.length - 2} lainnya` : ""} stoknya menipis</span>
                      <span className="text-sm font-bold text-[var(--fo)]">Cek stok</span>
                    </button>
                  )}
                  {beratBelumDiisi.length > 0 && (
                    <button onClick={() => setTab("produk")} className="w-full flex items-center gap-3 py-3 text-left min-h-[44px]">
                      <span className="w-9 h-9 rounded-xl bg-[var(--gb)] text-[var(--fo)] flex items-center justify-center shrink-0"><Settings size={18.5} /></span>
                      <span className="flex-1 text-sm font-semibold text-[var(--tp)]">{beratBelumDiisi.length} produk beratnya belum diisi, ongkir dihitung 500 gram</span>
                      <span className="text-sm font-bold text-[var(--fo)]">Lengkapi</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5 mb-5">
              {/* Penjualan 7 hari */}
              <div className="bg-[var(--warna-permukaan)] border border-[var(--bo)] rounded-2xl p-4 md:p-5">
                <div className="flex items-baseline justify-between mb-4">
                  <h3 className="font-bold text-[var(--tp)]">Penjualan 7 hari terakhir</h3>
                  <span className="text-sm font-black text-[var(--fo)]">{rupiah(tujuhHari.reduce((a, h) => a + h.total, 0))}</span>
                </div>
                <div className="flex items-end gap-2 h-32">
                  {tujuhHari.map((h, i) => (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end">
                      <div className="text-[11.5px] font-bold text-[var(--ts)]">{h.total > 0 ? `${Math.round(h.total / 1000)}rb` : ""}</div>
                      <div className="w-full max-w-9 rounded-t-lg bg-[var(--warna-aksi)]" style={{ height: `${Math.max(4, (h.total / maksHarian) * 72)}%`, opacity: h.total > 0 ? 1 : 0.18 }} />
                      <div className="text-[12.5px] font-semibold text-[var(--ts)] capitalize">{h.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Produk terlaris */}
              <div className="bg-[var(--warna-permukaan)] border border-[var(--bo)] rounded-2xl p-4 md:p-5">
                <h3 className="font-bold text-[var(--tp)] mb-3">Produk terlaris</h3>
                {produkTerlaris.length === 0 ? (
                  <p className="text-sm text-[var(--ts)] py-6 text-center">Belum ada penjualan terbayar. Produk terlaris akan tampil di sini.</p>
                ) : (
                  <div className="divide-y divide-[var(--bo)]">
                    {produkTerlaris.map((p, i) => (
                      <div key={p.nama} className="flex items-center gap-3 py-2.5">
                        <span className="w-7 h-7 rounded-full bg-[var(--gb)] text-[var(--fo)] text-xs font-black flex items-center justify-center shrink-0">{i + 1}</span>
                        <span className="flex-1 text-sm font-semibold text-[var(--tp)] truncate">{p.nama}</span>
                        <span className="text-xs font-bold text-[var(--ts)]">{p.qty} terjual</span>
                        <span className="text-sm font-black text-[var(--fo)]">{rupiah(p.total)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Pesanan terbaru */}
            <div className="bg-[var(--warna-permukaan)] border border-[var(--bo)] rounded-2xl p-4 md:p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-[var(--tp)]">Pesanan terbaru</h3>
                <button onClick={() => setTab("pesanan")} className="text-sm font-bold text-[var(--fo)] min-h-[44px] px-2">Lihat semua</button>
              </div>
              {pesananTerbaru.length === 0 ? (
                <p className="text-sm text-[var(--ts)] py-6 text-center">Belum ada pesanan masuk.</p>
              ) : (
                <div className="divide-y divide-[var(--bo)]">
                  {pesananTerbaru.map(ord => (
                    <button key={ord.id} onClick={() => setTab("pesanan")} className="w-full flex items-center gap-3 py-3 text-left min-h-[44px]">
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold text-[var(--tp)] truncate">{ord.nama_pembeli || "Pembeli"} · {(ord.items || []).map((it: any) => `${it.qty}x ${it.nama}`).join(", ")}</span>
                        <span className="block text-xs text-[var(--ts)] mt-0.5">{ord.order_id || ""} · {new Date(ord.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{ord.ekspedisi ? ` · ${ord.ekspedisi}` : ""}</span>
                      </span>
                      <span className="text-right shrink-0">
                        <span className="block text-sm font-black text-[var(--fo)]">{rupiah(Number(ord.total_bayar ?? ord.total_harga) || 0)}</span>
                        <span className="block text-[12.5px] font-bold text-[var(--ts)]">{labelStatusOrd(ord)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "produk" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex flex-col md:flex-row justify-between md:items-end gap-4 mb-8">
              <div>
                <h2 className="fnt text-4xl font-light bg-[var(--warna-utama)] bg-clip-text text-transparent mb-2">
                  Katalog Produk
                </h2>
                <p className="text-[var(--ts)] text-sm">Kelola daftar produk, harga, dan foto jualanmu.</p>
              </div>
              <button 
                onClick={() => { setFormProduk({ id: "", nama: "", deskripsi: "", harga: 0, kategori: "makanan-minuman", fotos: [], stok: "", berat_gram: "" }); setShowFormProduk(true); }}
                className="btn-heroic py-3 px-6 rounded-xl flex items-center justify-center gap-2 text-sm font-bold shadow-xl shadow-[var(--fo)]/20 w-full md:w-auto"
              >
                <Plus size={19.5} strokeWidth={2.5} /> Tambah Produk
              </button>
            </div>

            {showFormProduk && (
              <div className="card-heroic p-6 md:p-8 rounded-[24px] mb-10 bg-[var(--warna-permukaan)] border-2 border-[var(--accent)]/30 relative shadow-2xl shadow-[var(--fo)]/10">
                <button onClick={() => setShowFormProduk(false)} className="absolute top-5 right-5 p-2 bg-[var(--gb)] text-[var(--fo)] rounded-full hover:bg-[var(--accent)] hover:text-white transition-colors"><X size={21.5}/></button>
                <h3 className="fnt text-2xl font-bold text-[var(--fo)] mb-6 flex items-center gap-3">
                  {formProduk.id ? <Edit2 size={25.5} className="text-[var(--accent)]"/> : <Plus size={25.5} className="text-[var(--accent)]"/>} 
                  {formProduk.id ? "Edit Produk" : "Tambah Produk Baru"}
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Nama Produk *</label>
                    <input type="text" value={formProduk.nama} onChange={e => setFormProduk({...formProduk, nama: e.target.value})} placeholder="Contoh: Keripik Singkong Balado" className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)]" />
                  </div>
                  <div>
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Harga (Rp) *</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-[var(--ts)]">Rp</span>
                      <input type="number" value={formProduk.harga || ""} onChange={e => setFormProduk({...formProduk, harga: parseInt(e.target.value) || 0})} placeholder="0" className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 pl-12 outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)]" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Kategori</label>
                    <div className="relative">
                      <select value={formProduk.kategori} onChange={e => setFormProduk({...formProduk, kategori: e.target.value})} className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 appearance-none outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)] bg-white cursor-pointer">
                        {KATEGORI_PRODUK.map((k) => (
                          <option key={k.nilai} value={k.nilai}>{k.label}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Stok</label>
                    <input type="number" inputMode="numeric" min="0" value={formProduk.stok} onChange={e => setFormProduk({...formProduk, stok: e.target.value})} placeholder="Contoh: 20" className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)]" />
                    <p className="text-xs text-[var(--ts)] mt-1.5">Kosongkan bila stok selalu tersedia. Stok 0 tampil habis di marketplace.</p>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Berat per produk (gram)</label>
                    <input type="number" inputMode="numeric" min="1" value={formProduk.berat_gram} onChange={e => setFormProduk({...formProduk, berat_gram: e.target.value})} placeholder="Contoh: 500" className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)]" />
                    <p className="text-xs text-[var(--ts)] mt-1.5">Untuk menghitung ongkir ekspedisi. Kosong = dihitung 500 gram.</p>
                  </div>
                  <div className="col-span-1 md:col-span-2">
                    <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-2">Deskripsi Produk</label>
                    <textarea value={formProduk.deskripsi} onChange={e => setFormProduk({...formProduk, deskripsi: e.target.value})} placeholder="Ceritakan detail produkmu di sini..." className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 outline-none focus:border-[var(--accent)] focus:bg-[var(--gb)]/30 transition-all font-medium text-[var(--tp)] min-h-[120px] resize-y" />
                  </div>
                  
                  {/* MULTI PHOTO UPLOAD */}
                  <div className="col-span-1 md:col-span-2 bg-[var(--cr)]/50 p-5 rounded-2xl border border-[var(--bo)]">
                    <div className="flex items-center justify-between mb-4">
                      <label className="block text-xs font-black text-[var(--fo)] uppercase tracking-wider">Foto Produk (Maks 5) *</label>
                      <span className="text-xs font-bold bg-white px-2 py-1 rounded-md text-[var(--ts)] border border-[var(--bo)]">
                        {formProduk.fotos.length} / 5
                      </span>
                    </div>
                    
                    <div className="flex flex-wrap gap-3 mb-4">
                      {formProduk.fotos.map((url, idx) => (
                        <div key={idx} className="relative w-24 h-24 rounded-xl border-2 border-[var(--bo)] bg-white overflow-hidden group">
                          <img src={url} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                          <button 
                            onClick={() => removeFoto(idx)}
                            className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity text-white"
                          >
                            <Trash2 size={21.5} />
                          </button>
                          {idx === 0 && <span className="absolute bottom-0 left-0 right-0 bg-[var(--warna-utama-pekat)]/85 text-[9.5px] text-white font-black uppercase text-center py-1">Cover</span>}
                        </div>
                      ))}
                      
                      {formProduk.fotos.length < 5 && (
                        <label className={`w-24 h-24 rounded-xl border-2 border-dashed border-[var(--accent)]/50 bg-[var(--gb)]/30 hover:bg-[var(--gb)] cursor-pointer flex flex-col items-center justify-center text-[var(--accent)] transition-colors ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}>
                          {uploading ? <Loader2 className="animate-spin mb-1" size={25.5} /> : <Plus size={25.5} className="mb-1" />}
                          <span className="text-[11.5px] font-bold uppercase">{uploading ? 'Upload...' : 'Tambah'}</span>
                          <input 
                            type="file" 
                            accept="image/*" 
                            multiple 
                            onChange={handleFileSelect} 
                            disabled={uploading}
                            className="hidden" 
                          />
                        </label>
                      )}
                    </div>
                    <p className="text-xs text-[var(--ts)]">Format JPG, PNG. Foto pertama otomatis akan menjadi cover/thumbnail produk di halaman pembeli.</p>
                  </div>
                </div>
                
                <div className="mt-8 flex gap-3">
                  <button onClick={() => setShowFormProduk(false)} className="px-6 py-4 rounded-xl font-bold text-[var(--ts)] bg-white border-2 border-[var(--bo)] hover:bg-[var(--cr)] transition-colors w-1/3">
                    Batal
                  </button>
                  <button onClick={simpanProduk} disabled={uploading} className="flex-1 btn-heroic py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 shadow-xl shadow-[var(--fo)]/20 disabled:opacity-70">
                    <CheckCircle size={21.5}/> Simpan Produk
                  </button>
                </div>
              </div>
            )}

            {produk.length > 3 && (
              <input type="search" value={cariProduk} onChange={e => setCariProduk(e.target.value)} placeholder="Cari produk di toko ini"
                className="w-full border-2 border-[var(--bo)] rounded-xl p-3.5 mb-6 outline-none focus:border-[var(--accent)] font-medium text-[var(--tp)] bg-white" />
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {produk.length === 0 && !showFormProduk && (
                <div className="col-span-full py-20 flex flex-col items-center justify-center text-center bg-white/50 border-2 border-dashed border-[var(--bo)] rounded-[24px]">
                  <div className="w-20 h-20 bg-[var(--gb)] rounded-full flex items-center justify-center text-[var(--accent)] mb-4">
                    <Package size={33.5} strokeWidth={1.5} />
                  </div>
                  <h3 className="font-bold text-xl text-[var(--tp)] mb-2">Toko Masih Kosong</h3>
                  <p className="text-[var(--ts)] mb-6 max-w-sm">Belum ada produk. Mulai isi etalase tokomu.</p>
                  <button onClick={() => { setFormProduk({ id: "", nama: "", deskripsi: "", harga: 0, kategori: "makanan-minuman", fotos: [], stok: "", berat_gram: "" }); setShowFormProduk(true); }} className="btn-heroic py-2.5 px-6 rounded-xl font-bold shadow-lg">Tambah Produk</button>
                </div>
              )}
              {produk.filter(p => !cariProduk.trim() || String(p.nama).toLowerCase().includes(cariProduk.trim().toLowerCase())).map(p => {
                const photos = p.fotos && Array.isArray(p.fotos) && p.fotos.length > 0 ? p.fotos : (p.foto ? [p.foto] : []);
                return (
                  <div key={p.id} className="card-heroic bg-white rounded-2xl border border-[var(--bo)] overflow-hidden flex flex-col group">
                    <div className="h-40 bg-[var(--cr)] relative overflow-hidden">
                      {photos.length > 0 ? (
                        <img src={photos[0]} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt={p.nama} />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[var(--bo)]">
                          <ImageIcon size={49.5} strokeWidth={1}/>
                        </div>
                      )}
                      <div className="absolute top-3 right-3 bg-[var(--warna-permukaan)] px-2.5 py-1 rounded-lg text-xs font-black text-[var(--fo)] shadow-sm">
                        {labelKategoriProduk(p.tag || p.kategori, p.nama)}
                      </div>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="font-bold text-lg text-[var(--tp)] mb-1 leading-tight line-clamp-2">{p.nama}</div>
                      <div className="text-[var(--accent)] font-black text-xl mb-1">Rp {p.harga.toLocaleString("id-ID")}</div>
                      <div className="text-xs font-semibold text-[var(--ts)] mb-4">
                        {p.stok === null || p.stok === undefined ? "Stok tersedia" : Number(p.stok) <= 0 ? "Stok habis" : `Stok ${p.stok}`}
                        {Number(p.berat_gram) > 0 ? ` · ${Number(p.berat_gram) >= 1000 ? `${(Number(p.berat_gram) / 1000).toLocaleString("id-ID")} kg` : `${p.berat_gram} gram`}` : " · berat belum diisi"}
                      </div>
                      
                      <div className="mt-auto grid grid-cols-2 gap-2 pt-4 border-t border-[var(--bo)]">
                        <button 
                          onClick={() => { 
                            setFormProduk({ ...p, kategori: normalisasiKategoriProduk(p.tag || p.kategori, p.nama), stok: p.stok ?? "", berat_gram: p.berat_gram ?? "", fotos: p.fotos || (p.foto ? [p.foto] : []) });
                            setShowFormProduk(true); 
                            window.scrollTo({top:0, behavior:"smooth"}); 
                          }} 
                          className="flex items-center justify-center gap-2 py-2.5 bg-[var(--gb)] text-[var(--fo)] font-bold rounded-xl hover:bg-[var(--accent)] hover:text-white transition-colors text-sm"
                        >
                          <Edit2 size={15.5}/> Edit
                        </button>
                        <button 
                          onClick={() => hapusProduk(p.id)} 
                          className="flex items-center justify-center gap-2 py-2.5 bg-[var(--rb)] text-[var(--rt)] font-bold rounded-xl hover:bg-[#F9ECE8] transition-colors text-sm"
                        >
                          <Trash2 size={15.5}/> Hapus
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "pesanan" && (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <h2 className="fnt text-4xl font-light bg-[var(--warna-utama)] bg-clip-text text-transparent mb-8">
              Kelola Pesanan
            </h2>
            <div className="flex gap-2 overflow-x-auto pb-2 mb-5" role="group" aria-label="Saring status pesanan">
              {[
                { id: "semua", label: "Semua" },
                { id: "pending", label: "Menunggu bayar" },
                { id: "dibayar", label: "Perlu diproses" },
                { id: "diproses", label: "Diproses" },
                { id: "dikirim", label: "Dikirim / Siap diambil" },
                { id: "selesai", label: "Selesai" },
                { id: "dibatalkan", label: "Dibatalkan" },
              ].map(f => (
                <button key={f.id} onClick={() => setFilterPesanan(f.id)}
                  className={`px-4 py-2.5 rounded-full text-sm font-bold whitespace-nowrap border transition-colors ${filterPesanan === f.id ? "bg-[var(--warna-utama)] text-white border-transparent" : "bg-white text-[var(--ts)] border-[var(--bo)]"}`}>
                  {f.label} ({f.id === "semua" ? pesanan.length : pesanan.filter(p => p.status === f.id).length})
                </button>
              ))}
            </div>
            <div className="space-y-5">
              {pesanan.length === 0 ? (
                <div className="py-20 flex flex-col items-center justify-center text-center bg-white/50 border-2 border-dashed border-[var(--bo)] rounded-[24px]">
                  <div className="w-20 h-20 bg-[var(--gb)] rounded-full flex items-center justify-center text-[var(--accent)] mb-4">
                    <ShoppingBag size={33.5} strokeWidth={1.5} />
                  </div>
                  <h3 className="font-bold text-xl text-[var(--tp)] mb-2">Belum Ada Pesanan</h3>
                  <p className="text-[var(--ts)] max-w-sm">Tokomu belum menerima pesanan baru. Jangan lupa bagikan link tokomu ke warga!</p>
                </div>
              ) : pesanan.filter(ord => filterPesanan === "semua" || ord.status === filterPesanan).length === 0 ? (
                <div className="py-14 text-center bg-white/50 border-2 border-dashed border-[var(--bo)] rounded-[24px] text-[var(--ts)] font-semibold">
                  Tidak ada pesanan dengan status ini.
                </div>
              ) : pesanan.filter(ord => filterPesanan === "semua" || ord.status === filterPesanan).map(ord => (
                <div key={ord.id} className="card-heroic bg-white p-6 rounded-[24px] border border-[var(--bo)] shadow-sm">
                  <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4 mb-5 border-b border-[var(--bo)] pb-5">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <span className="font-black text-lg text-[var(--tp)] tracking-tight">{ord.order_id || `Order #${ord.id.slice(0,6).toUpperCase()}`}</span>
                        <span className={`px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider ${
                          ord.status === 'pending' ? 'bg-[var(--go)]/10 text-[var(--go)] border border-[var(--go)]/20' :
                          ord.status === 'diproses' || ord.status === 'dikirim' ? 'bg-[var(--accent)]/10 text-[var(--accent)] border border-[var(--accent)]/20' :
                          ord.status === 'dibatalkan' ? 'bg-[#F9ECE8] text-[#B23A2A] border border-[#E8A294]' :
                          'bg-[var(--fo)]/10 text-[var(--fo)] border border-[var(--fo)]/20'
                        }`}>
                          {LABEL_STATUS[ord.status] || ord.status}
                        </span>
                      </div>
                      <div className="text-[var(--ts)] text-sm font-medium flex items-center gap-1.5">
                        <Clock size={17.5}/> {new Date(ord.created_at).toLocaleDateString("id-ID", {day:"numeric",month:"long",year:"numeric",hour:"2-digit",minute:"2-digit"})}
                      </div>
                    </div>
                    <div className="lg:text-right bg-[var(--cr)]/50 p-4 rounded-xl border border-[var(--bo)] w-full lg:w-auto">
                      <div className="text-[var(--ts)] text-xs font-bold uppercase tracking-wider mb-1">Total Dibayar Pembeli</div>
                      <div className="text-2xl font-black text-[var(--fo)]">Rp {(Number(ord.total_bayar ?? ord.total_harga) || 0).toLocaleString("id-ID")}</div>
                      <div className="text-xs text-[var(--ts)] mt-1">Barang Rp {(Number(ord.total_harga) || 0).toLocaleString("id-ID")} + ongkir Rp {(Number(ord.ongkos_kirim) || 0).toLocaleString("id-ID")}</div>
                      <div className="text-xs text-[var(--ts)] mt-1">Komisi kampung {KOMISI_MARKETPLACE_PERSEN}%: −Rp {hitungKomisi(Number(ord.total_harga) || 0).toLocaleString("id-ID")} · Penghasilan bersih: Rp {penghasilanBersih(Number(ord.total_harga) || 0).toLocaleString("id-ID")}</div>
                      <div className="text-xs font-bold text-[var(--fo)] mt-2">
                        {ord.metode_kirim === "ekspedisi"
                          ? `Kirim: ${ord.ekspedisi || "Ekspedisi"}${ord.estimasi_kirim ? ` · estimasi ${ord.estimasi_kirim}` : ""}${ord.berat_total_gram ? ` · ${(Number(ord.berat_total_gram) / 1000).toLocaleString("id-ID")} kg` : ""}`
                          : ord.metode_kirim === "kurir_kampung" ? "Diantar kurir kampung" : "Diambil pembeli di Pos Kampung"}
                      </div>
                      {ord.no_resi && <div className="text-xs font-semibold text-[var(--ts)] mt-1">No. resi: {ord.no_resi}</div>}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                    <div>
                      <div className="text-xs font-black text-[var(--ts)] uppercase tracking-wider mb-3 flex items-center gap-2">
                        <Package size={15.5}/> Rincian Item:
                      </div>
                      <div className="bg-[var(--cr)]/50 rounded-xl border border-[var(--bo)] p-1">
                        {(ord.items || []).map((it:any, idx:number) => (
                          <div key={idx} className="flex justify-between items-center text-sm p-3 border-b border-[var(--bo)] last:border-0">
                            <span className="font-semibold text-[var(--tp)]"><span className="text-[var(--accent)]">{it.qty}x</span> {it.nama}</span>
                            <span className="font-black text-[var(--ts)]">Rp {((Number(it.harga) || 0) * (Number(it.qty) || 1)).toLocaleString("id-ID")}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="bg-[var(--warna-sukses-latar)] p-5 rounded-xl border border-[var(--accent)]/20">
                      <div className="text-xs font-black text-[var(--fo)] uppercase tracking-wider mb-3">Informasi Pembeli:</div>
                      <div className="text-base font-black text-[var(--tp)] mb-2">{ord.nama_pembeli || "Tanpa nama"}</div>
                      {(ord.alamat || ord.desa || ord.kecamatan) && (
                        <div className="text-sm text-[var(--ts)] mb-3">
                          {[ord.alamat, ord.desa && `Desa ${ord.desa}`, ord.kecamatan && `Kec. ${ord.kecamatan}`, ord.kota, ord.provinsi, ord.kode_pos].filter(Boolean).join(", ")}
                        </div>
                      )}
                      
                      <a href={`https://wa.me/${nomorWaTautan(ord.no_wa || "")}?text=${encodeURIComponent(`Halo kak, saya dari toko ${toko?.nama_toko || "Ciburial"} mengonfirmasi pesanan ${ord.order_id || ""}. Status pesanan bisa dilacak di ${SITUS}/cek-pesanan dengan nomor pesanan dan nomor WhatsApp yang kakak pakai saat memesan.`)}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 bg-[#2E7D4F] text-white px-4 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-[#2E7D4F] transition-all mb-4">
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                        Hubungi via WA
                      </a>
                      
                      {ord.catatan && (
                        <div>
                          <div className="text-[11.5px] font-black text-[var(--ts)] uppercase tracking-wider mb-1">Catatan Pembeli:</div>
                          <div className="text-sm text-[var(--tp)] bg-white p-3 rounded-lg border border-[var(--bo)] shadow-inner italic">"{ord.catatan}"</div>
                        </div>
                      )}
                    </div>
                  </div>

                  {(ord.status === 'pending' || ord.status === 'dibayar' || ord.status === 'diproses' || ord.status === 'dikirim') && (
                    <div className="flex flex-col sm:flex-row gap-3 justify-end pt-4 border-t border-[var(--bo)]">
                      {ord.status === 'pending' && (
                        <span className="text-sm font-semibold text-[var(--ts)] flex-1">Menunggu pembayaran pembeli — pesanan baru bisa diproses setelah statusnya Sudah Dibayar.</span>
                      )}
                      {ord.status === 'dibayar' && (
                        <button onClick={() => updateStatusPesanan(ord.id, 'diproses')} className="btn-heroic py-3 px-6 rounded-xl text-sm font-bold shadow-xl shadow-[var(--fo)]/20 flex-1 sm:flex-none">
                          Terima & Proses Pesanan
                        </button>
                      )}
                      {(ord.status === 'diproses' || ord.status === 'dikirim') && ord.metode_kirim === 'ekspedisi' && (
                        <span className="flex gap-2 flex-1 sm:flex-none">
                          <input value={resiInput[ord.id] ?? ord.no_resi ?? ""} onChange={e => setResiInput({ ...resiInput, [ord.id]: e.target.value })}
                            placeholder="Nomor resi" aria-label="Nomor resi"
                            className="border-2 border-[var(--bo)] rounded-xl px-3.5 py-3 text-sm font-semibold outline-none focus:border-[var(--accent)] min-w-0 flex-1 sm:w-44" />
                          <button onClick={() => simpanResi(ord.id)} className="py-3 px-4 rounded-xl text-sm font-bold border border-[var(--bo)] bg-white text-[var(--fo)]">
                            Simpan resi
                          </button>
                        </span>
                      )}
                      {ord.status === 'diproses' && (
                        <button onClick={() => updateStatusPesanan(ord.id, 'dikirim')} className="bg-[var(--fo)] text-white py-3 px-6 rounded-xl text-sm font-bold shadow-xl shadow-[var(--fo)]/20 hover:bg-[var(--fm)] transition-colors flex-1 sm:flex-none flex items-center justify-center gap-2">
                          <Package size={19.5}/> {ord.metode_kirim === 'ambil_sendiri' ? 'Siap Diambil di Pos' : 'Kirim Pesanan'}
                        </button>
                      )}
                      {ord.status === 'dikirim' && (
                        <button onClick={() => updateStatusPesanan(ord.id, 'selesai')} className="bg-[var(--fo)] text-white py-3 px-6 rounded-xl text-sm font-bold shadow-xl shadow-[var(--fo)]/20 hover:bg-[var(--fm)] transition-colors flex-1 sm:flex-none flex items-center justify-center gap-2">
                          <CheckCircle size={19.5}/> Tandai Selesai
                        </button>
                      )}
                      {(ord.status === 'pending' || ord.status === 'dibayar') && (
                        <button onClick={() => updateStatusPesanan(ord.id, 'dibatalkan')} className="py-3 px-6 rounded-xl text-sm font-bold border border-[#E8A294] text-[#B23A2A] bg-[#F9ECE8] hover:bg-[#F9ECE8] transition-colors flex-1 sm:flex-none">
                          Batalkan Pesanan
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "pengaturan" && (
          <div className="space-y-6 animate-fadeIn">
            <h2 className="fnt text-2xl md:text-3xl font-bold text-[var(--tp)] flex items-center gap-2">
              <Settings className="text-[var(--accent)]" /> Pengaturan Toko
            </h2>
            
            <div className="card-heroic rounded-2xl border border-[var(--bo)] p-5 md:p-8">
              <div className="flex flex-col md:flex-row gap-8">
                {/* Upload Foto Toko */}
                <div className="flex-shrink-0 flex flex-col items-center">
                  <div className="w-32 h-32 rounded-full border-4 border-white shadow-xl bg-[var(--cr)] relative overflow-hidden group">
                    {formToko.foto_toko ? (
                      <img src={formToko.foto_toko} className="w-full h-full object-cover" alt="Foto Toko" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-[var(--ts)] bg-[var(--gb)]">
                        <Store size={33.5} className="mb-1 text-[var(--accent)]" />
                      </div>
                    )}
                    <label className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity">
                      {uploading ? <Loader2 className="animate-spin" size={25.5} /> : (
                        <>
                          <Upload size={25.5} className="mb-1" />
                          <span className="text-xs font-bold">Ubah Foto</span>
                        </>
                      )}
                      <input type="file" accept="image/*" className="hidden" onChange={uploadFotoToko} disabled={uploading} />
                    </label>
                  </div>
                  <p className="text-xs text-[var(--ts)] mt-3 text-center max-w-[120px]">Disarankan resolusi 1:1, max 2MB.</p>
                </div>

                {/* Form Data Toko */}
                <div className="flex-1 space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Nama Toko <span className="text-[#F9ECE8]0">*</span></label>
                    <input 
                      type="text" 
                      value={formToko.nama_toko} 
                      onChange={e => setFormToko({...formToko, nama_toko: e.target.value})} 
                      className="w-full p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent transition-all font-semibold"
                      placeholder="Masukkan nama toko"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Deskripsi Toko</label>
                    <textarea 
                      value={formToko.deskripsi} 
                      onChange={e => setFormToko({...formToko, deskripsi: e.target.value})} 
                      className="w-full p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:border-transparent transition-all font-medium min-h-[120px]"
                      placeholder="Ceritakan tentang toko dan produk yang kamu jual (Slogan, jam buka, dll)"
                    />
                  </div>

                  <div className="pt-4 border-t border-[var(--bo)]">
                    <button 
                      onClick={simpanPengaturanToko} 
                      disabled={savingToko}
                      className="btn-heroic w-full md:w-auto px-8 py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg"
                    >
                      {savingToko ? <Loader2 size={19.5} className="animate-spin" /> : <CheckCircle size={19.5} />}
                      Simpan Pengaturan
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Password penjual: diatur/direset sendiri, verifikasi OTP
                ke nomor WA terdaftar atau password lama. */}
            <div className="card-heroic rounded-2xl border border-[var(--bo)] p-5 md:p-8">
              <h3 className="fnt text-xl font-bold text-[var(--tp)] mb-1">Password Penjual</h3>
              <p className="text-sm text-[var(--ts)] mb-5">
                {passwordSqlAktif === false
                  ? "Password penjual belum diaktifkan di database. Hubungi admin kampung."
                  : passwordTerpasang
                    ? `Password sudah terpasang. Masuk berikutnya bisa pakai nomor WhatsApp toko${noWaAkhir ? ` (…${noWaAkhir})` : ""} + password. Lupa? Reset di sini pakai kode OTP WhatsApp.`
                    : `Belum ada password. Atur di sini, berikutnya masuk cukup nomor WhatsApp toko${noWaAkhir ? ` (…${noWaAkhir})` : ""} + password, tanpa menunggu OTP.`}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Kode OTP WhatsApp toko</label>
                  <div className="flex gap-2">
                    <input
                      type="text" inputMode="numeric" maxLength={6} placeholder="6 angka"
                      value={formPassword.otp}
                      onChange={e => setFormPassword({ ...formPassword, otp: e.target.value.replace(/\D/g, "") })}
                      className="flex-1 min-w-0 p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] font-semibold tracking-[0.3em] text-center"
                    />
                    <button
                      onClick={kirimOtpPassword}
                      disabled={kirimOtpLoading || passwordSqlAktif === false}
                      className="px-4 py-3.5 rounded-xl font-bold border border-[var(--bo)] bg-white text-[var(--fo)] disabled:opacity-50 min-h-[44px]"
                    >
                      {kirimOtpLoading ? "Mengirim…" : "Kirim OTP"}
                    </button>
                  </div>
                  <p className="text-xs text-[var(--ts)] mt-2">OTP dikirim ke nomor WhatsApp yang didaftarkan admin untuk toko ini.</p>
                </div>
                {passwordTerpasang && (
                  <div>
                    <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Atau password lama</label>
                    <input
                      type="password" autoComplete="current-password" placeholder="Password lama"
                      value={formPassword.password_lama}
                      onChange={e => setFormPassword({ ...formPassword, password_lama: e.target.value })}
                      className="w-full p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] font-semibold"
                    />
                    <p className="text-xs text-[var(--ts)] mt-2">Isi salah satu saja: kode OTP atau password lama.</p>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Password baru</label>
                  <input
                    type="password" autoComplete="new-password" placeholder="Minimal 8 karakter"
                    value={formPassword.password_baru}
                    onChange={e => setFormPassword({ ...formPassword, password_baru: e.target.value })}
                    className="w-full p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-[var(--tp)] mb-1.5">Ulangi password baru</label>
                  <input
                    type="password" autoComplete="new-password" placeholder="Ketik ulang password baru"
                    value={formPassword.ulangi}
                    onChange={e => setFormPassword({ ...formPassword, ulangi: e.target.value })}
                    className="w-full p-3.5 rounded-xl border border-[var(--bo)] bg-[var(--cr)]/50 focus:outline-none focus:ring-2 focus:ring-[var(--accent)] font-semibold"
                  />
                </div>
              </div>
              <div className="pt-5 mt-5 border-t border-[var(--bo)]">
                <button
                  onClick={simpanPassword}
                  disabled={simpanPasswordLoading || passwordSqlAktif === false}
                  className="btn-heroic w-full md:w-auto px-8 py-3.5 rounded-xl flex items-center justify-center gap-2 font-bold shadow-lg disabled:opacity-50 min-h-[44px]"
                >
                  {simpanPasswordLoading ? <Loader2 size={19.5} className="animate-spin" /> : <CheckCircle size={19.5} />}
                  {passwordTerpasang ? "Reset Password" : "Simpan Password"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigasi bawah HP ala Seller Center */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-[var(--warna-permukaan)] border-t border-[var(--bo)] grid grid-cols-4" style={{ paddingBottom: "env(safe-area-inset-bottom)" }} aria-label="Navigasi penjual">
        {[
          { id: "dashboard", icon: <Wallet size={21.5} />, label: "Beranda", badge: 0 },
          { id: "pesanan", icon: <ShoppingBag size={21.5} />, label: "Pesanan", badge: perluProses.length + perluResi.length },
          { id: "produk", icon: <Package size={21.5} />, label: "Produk", badge: stokMenipis.length },
          { id: "pengaturan", icon: <Settings size={21.5} />, label: "Toko", badge: 0 },
        ].map(item => (
          <button key={item.id} onClick={() => setTab(item.id as any)}
            className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 min-h-[56px] text-[12.5px] font-bold ${tab === item.id ? "text-[var(--fo)]" : "text-[var(--ts)]"}`}>
            {item.icon}
            {item.label}
            {item.badge > 0 && <span className="absolute top-1.5 right-[calc(50%-22px)] min-w-5 h-5 px-1 rounded-full bg-[var(--warna-aksen)] text-white text-[11.5px] font-black flex items-center justify-center">{item.badge}</span>}
          </button>
        ))}
      </nav>
    </div>
  );
}
