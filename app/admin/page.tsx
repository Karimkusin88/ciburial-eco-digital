"use client";
// app/admin/page.tsx
// Akses di: https://your-site.vercel.app/admin
// Login admin: Supabase Auth + ADMIN_EMAILS (lihat app/admin/login)
import { useState, useEffect, useCallback } from "react";
import { 
  LayoutDashboard, Users, Calendar, ShoppingCart, Wallet, MessageSquare, Video, UserCircle, 
  Home, Recycle, Coins, Baby, Landmark, ArrowUpCircle, ArrowDownCircle, 
  LogOut, ExternalLink, Mail, Trash2, Plus, ShieldCheck, FileText, 
  Image as ImageIcon, Package, Book, Info, AlertTriangle, ChevronRight, Save, Send, Sparkles
} from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import { formatRupiah, formatBertanda, poinBertanda, hitungGender, deretEnamBulan, unduhCsv } from "@/lib/angka";
import { KATEGORI_PRODUK, normalisasiKategoriProduk, labelKategoriProduk } from "@/lib/kategori-produk";
import { LABEL_PERAN, NAMA_PWA_PORTAL, portalUntukPeran, tugasUntukPeran, TAB_PERAN, punyaPeran } from "@/lib/admin-portal";
import { useAdminRole } from "./AdminRoleContext";
import { hrefDalamPortal, portalDariPath, scopePortal } from "@/lib/admin-pwa";
import { usePathname } from "next/navigation";
import { BadgeMerah, useAdminBadge } from "./AdminBadge";
import "./admin-styles-heroic.css";

// Data lewat /api/admin/data (server, sesi admin)

interface Kegiatan { id: string; judul: string; tanggal: string; kategori: string; deskripsi: string; foto?: string; fotos?: string[]; }
interface Produk    { id: string; nama: string; deskripsi: string; harga: number; tag: string; icon: string; foto?: string; }
interface Transaksi { id: string; tanggal: string; keterangan: string; kategori: string; tipe: "masuk" | "keluar"; jumlah: number; }
interface Testimoni { id: string; nama: string; jabatan: string; pesan: string; foto?: string; tipe: "tokoh" | "berita"; }
interface Iklan { id: string; judul: string; deskripsi: string; mediaUrl: string; tipe: "video" | "foto"; linkTujuan?: string; }
interface Pengurus { id: string; nama: string; jabatan: string; kategori: "pelindung" | "pengawas" | "eksekutif" | "divisi"; urutan: number; foto?: string; }

type AdminTab = "dashboard" | "kegiatan" | "produk" | "transaksi" | "testimoni" | "iklan" | "pengurus";

const formatRp = formatRupiah;

// 7 kategori kegiatan yang sama dengan admin/kalender + beranda (KAT_CFG).
const KAT_OPTIONS = [
  { value: "keagamaan",     label: "Keagamaan" },
  { value: "kemasyarakatan",label: "Kemasyarakatan" },
  { value: "kesehatan",     label: "Kesehatan" },
  { value: "pendidikan",    label: "Pendidikan" },
  { value: "lingkungan",    label: "Lingkungan" },
  { value: "olahraga",      label: "Olahraga" },
  { value: "lainnya",       label: "Lainnya" },
];

// Kategori MASUK — untuk sumber pemasukan
const KAT_MASUK = [
  "Donasi Warga",
  "Donasi Online",
  "Donasi Institusi",
  "Donasi Perantau",
  "Infak / Sedekah DKM",
  "Marketplace",
  "Bank Sampah",
  "Lainnya",
];
// Kategori KELUAR — HARUS SAMA PERSIS dengan label ALOKASI di types.ts
// agar chart distribusi pengeluaran di Transparansi Dana terpetakan dengan benar
const KAT_KELUAR = [
  "Tiang PJU Stainless",
  "Lampu PJU Cobra 50Watt",
  "Kabel Twisted SR 2x10mm",
  "Semen & Pasir",
  "Cetakan PJU",
  "Cat & Material",
  "Lainnya",
];


function openGmailNotif(t: Transaksi) {
  const tipe = t.tipe === "masuk" ? "PEMASUKAN" : "PENGELUARAN";
  const sub  = encodeURIComponent(`[${t.tipe === "masuk" ? "PEMASUKAN" : "PENGELUARAN"}] Dana Ciburial — ${t.keterangan}`);
  const body = encodeURIComponent(
`═══════════════════════════════════
   NOTIFIKASI DANA CIBURIAL
═══════════════════════════════════

Tipe       : ${tipe}
Tanggal    : ${new Date(t.tanggal).toLocaleDateString("id-ID", { weekday:"long", year:"numeric", month:"long", day:"numeric" })}
Keterangan : ${t.keterangan}
Kategori   : ${t.kategori}
Jumlah     : ${formatRp(t.jumlah)}

Cek transparansi lengkap:
https://www.ciburial.org/transparansi

Hormat,
Sistem Ciburial Eco Digital`);
  window.open(`https://mail.google.com/mail/?view=cm&to=bendahara@ciburial.org&su=${sub}&body=${body}`, "_blank");
}

export default function AdminPage() {
  const [auth] = useState(true); // sesi diverifikasi layout server
  const { email: emailAdmin, peran } = useAdminRole();
  const utama = peran.includes("utama");
  const bolehTab = (tab: AdminTab) => tab === "dashboard" || punyaPeran(peran, TAB_PERAN[tab] ?? []);
  const tugasSaya = tugasUntukPeran(peran);
  const appPortal = portalDariPath(usePathname() ?? "");
  const dalam = (href: string) => (appPortal ? hrefDalamPortal(href, appPortal) : href);
  const badge = useAdminBadge();
  const [activeTab,  setActiveTab]  = useState<AdminTab>("dashboard");
  // Tab mengikuti URL ?tab= agar tombol Back dan refresh tidak mengacak posisi.
  useEffect(() => {
    const dariUrl = () => {
      const t = new URLSearchParams(window.location.search).get("tab");
      const valid: AdminTab[] = ["dashboard","kegiatan","produk","transaksi","testimoni","iklan","pengurus"];
      setActiveTab(valid.includes(t as AdminTab) ? (t as AdminTab) : "dashboard");
    };
    dariUrl();
    window.addEventListener("popstate", dariUrl);
    return () => window.removeEventListener("popstate", dariUrl);
  }, []);
  const pilihTab = (key: AdminTab) => {
    setActiveTab(key);
    window.history.pushState(null, "", dalam(key === "dashboard" ? "/admin" : `/admin?tab=${key}`));
  };
  // Dashboard state
  const [dashData,   setDashData]   = useState<any>({});
  const [aktivitas,  setAktivitas]  = useState<any[]>([]);
  const [ultahHari,  setUltahHari]  = useState<any[]>([]);
  const [ultahMinggu,setUltahMinggu]= useState<any[]>([]);
  const [sampahTren, setSampahTren] = useState<{b:string;kg:number}[]>([]);
  const [toast,      setToast]      = useState("");

  /* ─── data state ─── */
  const [kegiatanList,  setKegiatanList]  = useState<Kegiatan[]>([]);
  const [produkList,    setProdukList]    = useState<Produk[]>([]);
  const [transaksiList, setTransaksiList] = useState<Transaksi[]>([]);
  const [testimoniList, setTestimoniList] = useState<Testimoni[]>([]);
  const [iklanList, setIklanList] = useState<Iklan[]>([]);
  const [pengurusList, setPengurusList] = useState<Pengurus[]>([]);

  /* ─── form state ─── */
  const emptyK = { judul:"", tanggal: new Date().toISOString().split("T")[0], kategori:"keagamaan", deskripsi:"", foto:"" };
  const emptyP = { nama:"", deskripsi:"", harga:"", tag:"makanan-minuman", icon:"🎋", foto:"" };
  const emptyT: { tanggal:string; keterangan:string; kategori:string; tipe:"masuk"|"keluar"; jumlah:string } = { tanggal: new Date().toISOString().split("T")[0], keterangan:"", kategori:"Donasi Warga", tipe:"masuk", jumlah:"" };
  const emptyTm: { nama:string; jabatan:string; pesan:string; tipe:"tokoh"|"berita"; foto:string } = { nama:"", jabatan:"", pesan:"", tipe:"tokoh", foto:"" };
  const emptyIk: { judul:string; deskripsi:string; tipe:"video"|"foto"; mediaUrl:string; linkTujuan:string } = { judul:"", deskripsi:"", tipe:"video", mediaUrl:"", linkTujuan:"" };
  const emptyPg: { nama:string; jabatan:string; kategori:"pelindung"|"pengawas"|"eksekutif"|"divisi"; urutan:string; foto:string } = { nama:"", jabatan:"", kategori:"pelindung", urutan:"1", foto:"" };

  const [kForm, setKForm] = useState(emptyK);
  const [kFile, setKFile] = useState<File | null>(null);
  const [kFiles, setKFiles] = useState<File[]>([]);
  const [pForm, setPForm] = useState(emptyP);
  const [pFile, setPFile] = useState<File | null>(null);
  const [pFiles, setPFiles] = useState<(File | null)[]>([null, null, null, null, null]); // 5 photo slots
  const [tForm, setTForm] = useState(emptyT);
  const [tmForm, setTmForm] = useState(emptyTm);
  const [tmFile, setTmFile] = useState<File | null>(null);
  const [ikForm, setIkForm] = useState(emptyIk);
  const [ikFile, setIkFile] = useState<File | null>(null);
  const [pgForm, setPgForm] = useState(emptyPg);
  const [pgFile, setPgFile] = useState<File | null>(null);
  const [editProdukId, setEditProdukId] = useState<string | null>(null);
  const [editTransaksiId, setEditTransaksiId] = useState<string | null>(null);
  const [editKegiatanId, setEditKegiatanId] = useState<string | null>(null);
  const [editTestimoniId, setEditTestimoniId] = useState<string | null>(null);
  const [editIklanId, setEditIklanId] = useState<string | null>(null);
  const [editPengurusId, setEditPengurusId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 3000); };

  /* ─── fetch all ─── */
  const fetchAll = useCallback(async () => {
    if (!isSupabaseReady()) return;
    // Hanya data portal sendiri yang diminta; server juga menolak sisanya.
    const kosong = { data: null };
    const [k, p, t] = await Promise.all([
      bolehTab("kegiatan")
        ? supabase.from("kegiatan").select("*").order("tanggal", { ascending: false }).limit(1000)
        : Promise.resolve(kosong),
      bolehTab("produk")
        ? supabase.from("produk").select("*").order("created_at", { ascending: false }).limit(1000)
        : Promise.resolve(kosong),
      bolehTab("transaksi")
        ? supabase.from("transaksi").select("*").order("tanggal", { ascending: false }).limit(1000)
        : Promise.resolve(kosong),
    ]);
    let tm: any = kosong;
    let ik: any = kosong;
    let pg: any = kosong;
    try {
      if (bolehTab("testimoni"))
        tm = await supabase.from("testimoni").select("*").order("created_at", { ascending: false }).limit(1000);
      if (bolehTab("iklan"))
        ik = await supabase.from("iklan").select("*").order("created_at", { ascending: false }).limit(1000);
      if (utama)
        pg = await supabase.from("pengurus_desa").select("*").order("kategori").order("urutan", { ascending: true }).limit(1000);
    } catch (e) {}

    if (k.data) setKegiatanList(k.data as Kegiatan[]);
    if (p.data) setProdukList(p.data as Produk[]);
    if (t.data) setTransaksiList(t.data as Transaksi[]);
    if (tm.data) setTestimoniList(tm.data as Testimoni[]);
    if (ik.data) setIklanList(ik.data as Iklan[]);
    if (pg.data) setPengurusList(pg.data as Pengurus[]);

    // Ringkasan lintas portal hanya untuk Admin Utama.
    if (utama && isSupabaseReady()) {
      const [kk, ang, anak, imun, rp, pgd, setor] = await Promise.all([
        supabase.from("keluarga").select("id,rt,golongan_zakat").limit(10000),
        supabase.from("anggota_kk").select("id,nama,tgl_lahir,hubungan,saldo_poin,jenis_kelamin").limit(10000),
        supabase.from("anak_posyandu").select("id", {count:"exact",head:true}),
        supabase.from("imunisasi").select("status,tanggal_jadwal").limit(10000),
        supabase.from("riwayat_poin").select("*,anggota_kk(nama)").order("created_at",{ascending:false}).limit(8),
        supabase.from("pengaduan").select("status").limit(10000),
        supabase.from("setor_sampah").select("tanggal,berat_kg").limit(10000),
      ]);
      const allAng = ang.data || [];
      const totalJiwa = allAng.length;
      // Satu sumber: gender dinormalisasi (yang tidak pasti tidak ditebak),
      // total poin dari saldo resmi per orang, sampah dari setoran tercatat.
      const { laki, perempuan, belumTercatat } = hitungGender(allAng);
      const totKg = (setor.data||[]).reduce((s:number,x:any)=>s+(Number(x.berat_kg)||0),0);
      const totPoin = allAng.reduce((s:number,a:any)=>s+(Number(a.saldo_poin)||0),0);
      // Imunisasi: persen hanya dari jadwal yang sudah jatuh tempo
      // (tanggal jadwal lewat, atau sudah/terlewat tercatat).
      const hariIniStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
      const imunJatuhTempo = (imun.data||[]).filter((i:any) =>
        i.status === "sudah" || i.status === "terlewat" ||
        (i.tanggal_jadwal && String(i.tanggal_jadwal).slice(0,10) <= hariIniStr));
      const imunSudah = imunJatuhTempo.filter((i:any)=>i.status==="sudah").length;
      const imunTotal = imunJatuhTempo.length;
      const kkData = kk.data || [];
      setDashData({
        totalKK: kkData.length, totalJiwa, laki, perempuan, belumTercatat,
        totKg, totPoin, imunSudah, imunTotal,
        anakPosyandu: anak.count||0,
        muzakki: kkData.filter((k:any)=>k.golongan_zakat==="muzakki").length,
        mustahiq: kkData.filter((k:any)=>k.golongan_zakat==="mustahiq").length,
        pengaduanMasuk: (pgd.data||[]).filter((x:any)=>x.status==="masuk").length,
        pengaduanDiproses: (pgd.data||[]).filter((x:any)=>x.status==="diproses").length,
        pengaduanSelesai: (pgd.data||[]).filter((x:any)=>x.status==="selesai").length,
      });
      if (rp.data) setAktivitas(rp.data);

      // Ultah
      const hariIni = new Date();
      setUltahHari(allAng.filter((a:any) => {
        if (!a.tgl_lahir) return false;
        const l = new Date(a.tgl_lahir);
        return l.getDate()===hariIni.getDate() && l.getMonth()===hariIni.getMonth();
      }));
      setUltahMinggu(allAng.filter((a:any) => {
        if (!a.tgl_lahir) return false;
        const l = new Date(a.tgl_lahir);
        const next = new Date(hariIni.getFullYear(), l.getMonth(), l.getDate());
        const diff = (next.getTime()-hariIni.getTime())/(1000*60*60*24);
        return diff>0 && diff<=7;
      }));

      // Tren sampah: tepat 6 bulan kalender terakhir, urut kronologis,
      // bulan tanpa setoran tampil 0 (sumber sama dengan total kg).
      setSampahTren(deretEnamBulan(setor.data || [], (x:any)=>x.tanggal, (x:any)=>Number(x.berat_kg)||0)
        .map((b)=>({ b: b.label, kg: b.total })));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [peran.join(",")]);

  useEffect(() => { if (auth) fetchAll(); }, [auth, fetchAll]);


  /* ─── HELPER UPLOAD ─── */
  const uploadToSupabase = async (file: File) => {
    const ext = file.name.split('.').pop() || "jpg";
    const fName = `ast_${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('ciburial-assets').upload(fName, file);
    if (error) throw error;
    return supabase.storage.from('ciburial-assets').getPublicUrl(fName).data.publicUrl;
  };

  const hapusDariSupabase = (url?: string) => {
    if (url && url.includes("ciburial-assets")) {
      const fn = url.split("/").pop();
      if (fn) supabase.storage.from('ciburial-assets').remove([fn]);
    }
  };

  /* ─── kegiatan CRUD ─── */
  const mulaiUbahKegiatan = (k: Kegiatan) => {
    setEditKegiatanId(k.id);
    setKForm({ judul: k.judul, tanggal: String(k.tanggal).slice(0,10), kategori: k.kategori, deskripsi: k.deskripsi || "", foto: k.foto || "" });
    setKFiles([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Mengubah kegiatan — foto lama tetap dipakai kecuali kamu memilih foto baru.");
  };

  const addKegiatan = async () => {
    if (!kForm.judul || !kForm.tanggal) return showToast("Judul & tanggal wajib diisi");
    setLoading(true);
    try {
      const uploadedUrls: string[] = [];
      let gagalUnggah = 0;
      for (const file of kFiles) {
        if (file) {
          try {
            const url = await uploadToSupabase(file);
            uploadedUrls.push(url);
          } catch (e) {
            gagalUnggah++;
          }
        }
      }

      const kegiatanData: any = {
        judul: kForm.judul,
        tanggal: kForm.tanggal,
        kategori: kForm.kategori,
        deskripsi: kForm.deskripsi
      };

      if (uploadedUrls.length > 0) {
        kegiatanData.foto = uploadedUrls.join(',');
      } else if (kForm.foto) {
        kegiatanData.foto = kForm.foto;
      }
      
      const { error } = editKegiatanId
        ? await supabase.from("kegiatan").update(kegiatanData).eq("id", editKegiatanId)
        : await supabase.from("kegiatan").insert(kegiatanData);
      if (error) throw error;

      const sedangUbahK = !!editKegiatanId;
      setEditKegiatanId(null);
      setKForm(emptyK);
      setKFile(null);
      setKFiles([]);
      fetchAll();
      showToast(gagalUnggah ? `Kegiatan tersimpan, tetapi ${gagalUnggah} foto gagal diunggah.` : sedangUbahK ? "Kegiatan berhasil diubah." : "Kegiatan berhasil ditambahkan.");
    } catch (err: any) {
      showToast(err.message?.includes("Bucket not found") ? "Buat bucket 'ciburial-assets' dulu!" : "Gagal: " + err.message);
    }
    setLoading(false);
  };

  const deleteKegiatan = async (id: string, foto?: string) => {
    if (!confirm("Hapus kegiatan ini? Kegiatan yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("kegiatan").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus kegiatan: " + error.message);
    hapusDariSupabase(foto);
    if (editKegiatanId === id) { setEditKegiatanId(null); setKForm(emptyK); }
    fetchAll(); showToast("Kegiatan dihapus.");
  };

  /* ─── produk CRUD ─── */
  const mulaiUbahProduk = (p: Produk) => {
    setEditProdukId(p.id);
    setPForm({ nama: p.nama, deskripsi: p.deskripsi || "", harga: String(p.harga), tag: normalisasiKategoriProduk(p.tag, p.nama), icon: p.icon || "🎋", foto: p.foto || "" });
    setPFiles([null, null, null, null, null]);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Mengubah produk — foto lama tetap dipakai kecuali kamu memilih foto baru.");
  };

  const addProduk = async () => {
    if (!pForm.nama.trim() || !pForm.harga) return showToast("Nama & harga wajib diisi");
    if (!Number.isFinite(Number(pForm.harga)) || Number(pForm.harga) <= 0) return showToast("Harga harus lebih dari Rp0");
    setLoading(true);
    try {
      const uploadedUrls: string[] = [];
      let gagalUnggah = 0;
      for (const file of pFiles) {
        if (file) {
          try {
            const url = await uploadToSupabase(file);
            uploadedUrls.push(url);
          } catch (e) {
            gagalUnggah++;
          }
        }
      }

      const produkData: any = {
        nama: pForm.nama,
        deskripsi: pForm.deskripsi,
        harga: Number(pForm.harga),
        tag: normalisasiKategoriProduk(pForm.tag, pForm.nama),
        icon: pForm.icon
      };

      // Save fotos array
      if (uploadedUrls.length > 0) {
        produkData.fotos = uploadedUrls;
        produkData.foto = uploadedUrls[0]; // Main foto for backward compat
      }
      
      const { error } = editProdukId
        ? await supabase.from("produk").update(produkData).eq("id", editProdukId)
        : await supabase.from("produk").insert(produkData);
      if (error) throw error;

      const sedangUbah = !!editProdukId;
      setEditProdukId(null);
      setPForm(emptyP);
      setPFile(null);
      setPFiles([null, null, null, null, null]);
      fetchAll();
      showToast(gagalUnggah
        ? `Produk tersimpan, tetapi ${gagalUnggah} foto gagal diunggah.`
        : sedangUbah ? "Produk berhasil diubah!" : "Produk berhasil ditambahkan!");
    } catch (err: any) {
      // Form tidak dibuang saat gagal — isian tetap utuh untuk dicoba lagi.
      showToast("Gagal: " + err.message);
    }
    setLoading(false);
  };

  const deleteProduk = async (id: string, foto?: string) => {
    if (!confirm("Hapus produk ini? Produk yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("produk").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus produk: " + error.message);
    if (foto) hapusDariSupabase(foto);
    if (editProdukId === id) { setEditProdukId(null); setPForm(emptyP); }
    fetchAll(); showToast("Produk dihapus");
  };

  /* ─── transaksi CRUD ─── */
  const mulaiUbahTransaksi = (t: Transaksi) => {
    setEditTransaksiId(t.id);
    setTForm({ tanggal: t.tanggal, keterangan: t.keterangan, kategori: t.kategori, tipe: t.tipe, jumlah: String(t.jumlah) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addTransaksi = async (kirimNotif: boolean) => {
    if (!tForm.keterangan.trim() || !tForm.jumlah) return showToast("Keterangan & jumlah wajib diisi");
    if (!Number.isFinite(Number(tForm.jumlah)) || Number(tForm.jumlah) <= 0) return showToast("Jumlah harus lebih dari Rp0");
    if (!tForm.tanggal || Number.isNaN(Date.parse(tForm.tanggal))) return showToast("Tanggal transaksi belum benar");
    setLoading(true);
    const payload = { ...tForm, keterangan: tForm.keterangan.trim(), jumlah: Number(tForm.jumlah) };
    const { data, error } = editTransaksiId
      ? await supabase.from("transaksi").update(payload).eq("id", editTransaksiId).select().single()
      : await supabase.from("transaksi").insert(payload).select().single();
    setLoading(false);
    if (error) return showToast("Gagal: " + error.message);
    const sedangUbah = !!editTransaksiId;
    setEditTransaksiId(null);
    setTForm(emptyT); fetchAll();
    showToast(sedangUbah ? "Transaksi berhasil diubah!" : "Transaksi disimpan!");
    if (kirimNotif && data) openGmailNotif(data as Transaksi);
  };

  const deleteTransaksi = async (id: string) => {
    if (!confirm("Hapus transaksi ini? Transaksi yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("transaksi").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus transaksi: " + error.message);
    if (editTransaksiId === id) { setEditTransaksiId(null); setTForm(emptyT); }
    fetchAll(); showToast("Transaksi dihapus");
  };

  /* ─── testimoni CRUD ─── */
  const mulaiUbahTestimoni = (tm: Testimoni) => {
    setEditTestimoniId(tm.id);
    setTmForm({ nama: tm.nama, jabatan: tm.jabatan || "", pesan: tm.pesan, tipe: tm.tipe, foto: tm.foto || "" });
    setTmFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addTestimoni = async () => {
    if (!tmForm.nama || !tmForm.pesan) return showToast("Nama & pesan wajib diisi");
    setLoading(true);
    let finalUrl = tmForm.foto;
    try {
      if (tmFile) finalUrl = await uploadToSupabase(tmFile);
      const { error } = editTestimoniId
        ? await supabase.from("testimoni").update({ ...tmForm, foto: finalUrl || null }).eq("id", editTestimoniId)
        : await supabase.from("testimoni").insert({ ...tmForm, foto: finalUrl || null });
      if (error) throw error;
      const sedangUbahTm = !!editTestimoniId;
      setEditTestimoniId(null);
      setTmForm(emptyTm); setTmFile(null); fetchAll(); showToast(sedangUbahTm ? "Testimoni berhasil diubah." : "Testimoni ditambahkan.");
    } catch (err: any) {
      showToast(err.message?.includes("Bucket not found") ? "Buat bucket 'ciburial-assets' dulu!" : "Gagal: " + err.message);
    }
    setLoading(false);
  };

  const deleteTestimoni = async (id: string, foto?: string) => {
    if (!confirm("Hapus tulisan ini? Tulisan yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("testimoni").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus testimoni: " + error.message);
    hapusDariSupabase(foto);
    fetchAll(); showToast("Testimoni dihapus");
  };

  /* ─── iklan CRUD ─── */
  const mulaiUbahIklan = (ik: Iklan) => {
    setEditIklanId(ik.id);
    setIkForm({ judul: ik.judul, deskripsi: ik.deskripsi || "", tipe: ik.tipe, mediaUrl: ik.mediaUrl || "", linkTujuan: ik.linkTujuan || "" });
    setIkFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("Mengubah iklan — media lama tetap dipakai kecuali kamu memilih berkas baru.");
  };

  const addIklan = async () => {
    if (!ikForm.judul || !ikForm.deskripsi) return showToast("Judul & deskripsi wajib diisi");
    setLoading(true);
    let finalUrl = ikForm.mediaUrl;
    try {
      if (ikFile) finalUrl = await uploadToSupabase(ikFile);
      if (!finalUrl) throw new Error("Media belum diunggah/diinput");
      const { error } = editIklanId
        ? await supabase.from("iklan").update({ ...ikForm, mediaUrl: finalUrl }).eq("id", editIklanId)
        : await supabase.from("iklan").insert({ ...ikForm, mediaUrl: finalUrl });
      if (error) throw error;
      const sedangUbahIk = !!editIklanId;
      setEditIklanId(null);
      setIkForm(emptyIk); setIkFile(null); fetchAll(); showToast(sedangUbahIk ? "Iklan berhasil diubah." : "Iklan ditambahkan.");
    } catch (err: any) {
      showToast(err.message?.includes("Bucket not found") ? "Buat bucket 'ciburial-assets' dulu!" : "Gagal: " + err.message);
    }
    setLoading(false);
  };

  const deleteIklan = async (id: string, mediaUrl?: string) => {
    if (!confirm("Hapus iklan ini? Iklan yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("iklan").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus iklan: " + error.message);
    hapusDariSupabase(mediaUrl);
    fetchAll(); showToast("Iklan dihapus");
  };

  /* ─── pengurus CRUD ─── */
  const mulaiUbahPengurus = (pg: Pengurus) => {
    setEditPengurusId(pg.id);
    setPgForm({ nama: pg.nama, jabatan: pg.jabatan || "", kategori: pg.kategori, urutan: String(pg.urutan ?? 1), foto: pg.foto || "" });
    setPgFile(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const addPengurus = async () => {
    if (!pgForm.nama || !pgForm.jabatan) return showToast("Nama & jabatan wajib diisi");
    setLoading(true);
    let finalUrl = pgForm.foto;
    try {
      if (pgFile) finalUrl = await uploadToSupabase(pgFile);
      const { error } = editPengurusId
        ? await supabase.from("pengurus_desa").update({ ...pgForm, urutan: Number(pgForm.urutan), foto: finalUrl || null }).eq("id", editPengurusId)
        : await supabase.from("pengurus_desa").insert({ ...pgForm, urutan: Number(pgForm.urutan), foto: finalUrl || null });
      if (error) throw error;
      const sedangUbahPg = !!editPengurusId;
      setEditPengurusId(null);
      setPgForm(emptyPg); setPgFile(null); fetchAll(); showToast(sedangUbahPg ? "Pengurus berhasil diubah." : "Pengurus ditambahkan.");
    } catch (err: any) {
      showToast("Gagal: " + err.message);
    }
    setLoading(false);
  };

  const deletePengurus = async (id: string, foto?: string) => {
    if (!confirm("Hapus pengurus ini? Data yang terhapus tidak bisa dikembalikan.")) return;
    const { error } = await supabase.from("pengurus_desa").delete().eq("id", id);
    if (error) return showToast("Gagal menghapus pengurus: " + error.message);
    hapusDariSupabase(foto);
    fetchAll(); showToast("Pengurus dihapus");
  };

  /* ─── Ringkasan keuangan ─── */
  const totalMasuk  = transaksiList.filter(t => t.tipe === "masuk").reduce((s, t) => s + t.jumlah, 0);
  const totalKeluar = transaksiList.filter(t => t.tipe === "keluar").reduce((s, t) => s + t.jumlah, 0);
  const saldo       = totalMasuk - totalKeluar;

  /* ══════ ADMIN DASHBOARD ══════ */
  return (
    <div className="admin-page heroic-bg" style={{ minHeight:"100vh" }}>
      {toast && <div className="admin-toast pulse-glow-heroic">{toast}</div>}


      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "clamp(24px, 4vw, 40px) clamp(16px, 4vw, 32px) 100px" }}>



        {/* ── HARI INI: pilih portal / tugas saya ── */}
        <section aria-label="Hari ini" style={{ marginBottom: 28 }}>
          <p style={{ margin: 0, fontSize: 12.5, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
            Hari Ini
          </p>
          <h1 className="fnt" style={{ margin: "6px 0 8px", fontSize: "calc(clamp(28px,5vw,42px) + 1.5px)", lineHeight: 1.1, color: "var(--warna-utama)" }}>
            {utama ? "Pilih portal" : `Tugas ${peran.map((x) => LABEL_PERAN[x]).join(" & ")}`}
          </h1>
          <p style={{ margin: "0 0 18px", maxWidth: 680, lineHeight: 1.6, color: "var(--warna-teks-lembut)" }}>
            {utama
              ? "Semua portal terbuka untuk Admin Utama. Darurat dan Pengurus khusus di sini."
              : "Yang tampil hanya tugas portal Anda. Data portal lain tidak bisa dibuka dari akun ini."}
          </p>
          {portalUntukPeran(peran).map((portal) => {
            const isi = tugasSaya.filter((t) => t.portal === portal);
            if (!isi.length) return null;
            return (
              <div key={portal} style={{ marginBottom: 18 }}>
                <h2 style={{ margin: "0 0 10px", fontSize: 14.5, letterSpacing: ".1em", textTransform: "uppercase", color: "var(--warna-teks-samar)", display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  {LABEL_PERAN[portal]}
                  <a href={scopePortal(portal)} style={{ fontSize: 13.5, letterSpacing: 0, textTransform: "none", color: "var(--warna-aksi)", fontWeight: 800 }}>
                    Pasang {NAMA_PWA_PORTAL[portal]} di HP
                  </a>
                </h2>
                <nav aria-label={LABEL_PERAN[portal]} className="pintu-modul">
                  {isi.map((m) => (
                    <a key={m.href} href={dalam(m.href)} style={{ display: "flex", flexDirection: "column", gap: 2, padding: "14px 16px", minHeight: 64, borderRadius: 14, background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", textDecoration: "none" }}>
                      <span style={{ fontSize: 16.5, fontWeight: 800, color: "var(--warna-utama)" }}>{m.label}<BadgeMerah jumlah={badge[m.href] ?? 0} /></span>
                      <span style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)" }}>{m.desc}</span>
                    </a>
                  ))}
                </nav>
              </div>
            );
          })}
          {utama && (
            <div className="admin-kartu" style={{ marginTop: 6 }}>
              <strong style={{ color: "var(--warna-utama)" }}>Operator &amp; audit</strong>
              <p style={{ margin: "8px 0 0", lineHeight: 1.65, color: "var(--warna-teks-lembut)", fontSize: 15.5 }}>
                Akun di ADMIN_EMAILS selalu Admin Utama. Operator ditambah tanpa mengubah kode:
                buat akun emailnya di Supabase Auth, lalu isi <code>ADMIN_ROLES</code> di Vercel,
                contoh <code>nama@contoh.id:bendahara</code> atau <code>nama@contoh.id:layanan+konten</code>,
                lalu deploy ulang. Jejak mutasi tercatat di log server; zakat, voting, darurat,
                dan poin punya catatan auditnya masing-masing.
              </p>
              <small style={{ color: "var(--warna-teks-samar)" }}>Masuk sebagai {emailAdmin}</small>
            </div>
          )}
        </section>

        {/* ── RINGKASAN ANGKA (Admin Utama) ── */}
        {utama && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(220px, 1fr))", gap:20, marginBottom:40 }}>
          {[
            { label:"Total Kegiatan", value: kegiatanList.length, unit: "Acara", icon:<Calendar size={19.5} />, desc: "Agenda kampung aktif" },
            { label:"Produk Desa",   value: produkList.length, unit: "Item", icon:<ShoppingCart size={19.5} />, desc: "Karya UMKM lokal" },
            { label:"Total Masuk",    value: formatRp(totalMasuk), unit: "", icon:<ArrowUpCircle size={19.5} />, desc: "Pemasukan dana", color: "var(--warna-aksi)" },
            { label:"Total Keluar",   value: formatRp(totalKeluar), unit: "", icon:<ArrowDownCircle size={19.5} />, desc: "Alokasi dana", color: "var(--warna-bahaya)" },
            { label:"Saldo Kas",   value: formatRp(saldo), unit: "", icon:<Wallet size={19.5} />, desc: "Dari semua transaksi tercatat", color: "var(--warna-utama)" },
          ].map((card, i) => (
            <div key={i} className="stat-box-heroic">
              <div className="stat-label-heroic">{card.label}</div>
              <div className="stat-value-heroic" style={{ color: card.color }}>
                {card.value}<span style={{ fontSize: 17.5, marginLeft: 4 }}>{card.unit}</span>
              </div>
              <div className="stat-desc-heroic" style={{display:"flex", alignItems:"center", gap:6, justifyContent:"center"}}>{card.icon} {card.desc}</div>
            </div>
          ))}
        </div>
        )}

        {/* ── TAB NAV HEROIC ── */}
        <div style={{ 
          display:"flex", 
          gap:8, 
          marginBottom:32, 
          background:"var(--warna-permukaan)", 
          padding:6, 
          borderRadius:16, 
          border:"1px solid var(--warna-garis)", 
          width:"fit-content", 
          flexWrap:"wrap",
          backdropFilter: "blur(8px)"
        }}>
          {([
            ["dashboard", <><LayoutDashboard size={17.5}/> Hari Ini</>],
            ["pengurus", <><Users size={17.5}/> Pengurus</>],
            ["kegiatan", <><Calendar size={17.5}/> Kegiatan</>],
            ["produk", <><ShoppingCart size={17.5}/> Produk</>],
            ["transaksi", <><Wallet size={17.5}/> Transaksi</>],
            ["testimoni", <><MessageSquare size={17.5}/> Tokoh & Berita</>],
            ["iklan", <><Video size={17.5}/> Iklan & Sponsor</>]
          ] as const).filter(([key]) => bolehTab(key)).map(([key, label]) => (
            <button key={key} onClick={() => pilihTab(key)} style={{
              padding:"10px 24px", 
              borderRadius:12, 
              fontSize:13.5, 
              fontWeight:800, 
              letterSpacing:".04em",
              border:"none", 
              cursor:"pointer", 
              transition:"all 0.3s cubic-bezier(0.22, 1, 0.36, 1)",
              background: activeTab === key ? "var(--warna-aksi)" : "transparent",
              color: activeTab === key ? "#FAF7F1" : "var(--warna-teks-lembut)",
              
              transform: activeTab === key ? "translateY(-2px)" : "none",
              display: "flex",
              alignItems: "center",
              gap: 8
            }}>{label}</button>
          ))}
        </div>

        {/* ═══════════════ TAB: DASHBOARD ═══════════════ */}
        {activeTab === "dashboard" && utama && (() => {
          const imunPct = dashData.imunTotal>0?Math.round((dashData.imunSudah/dashData.imunTotal)*100):0; // penyebut: jadwal jatuh tempo saja
          // Donut chart SVG helper
          function DonutChart({laki,perempuan,belum,jiwa}:{laki:number;perempuan:number;belum:number;jiwa:number}) {
            const total = laki+perempuan+belum||1;
            const R=40,cx=50,cy=50,sw=14,circ=2*Math.PI*R;
            const segs = [
              { v: laki, c: "var(--warna-aksi)" },
              { v: perempuan, c: "var(--warna-aksen)" },
              { v: belum, c: "var(--warna-tanah-lembut)" },
            ];
            let mulai = 0;
            return (
              <svg width={100} height={100}>
                {segs.map((seg,i)=>{
                  const dash=circ*(seg.v/total); const off=circ*0.25-mulai; mulai+=dash;
                  return <circle key={i} cx={cx} cy={cy} r={R} fill="none" stroke={seg.c} strokeWidth={sw} strokeDasharray={`${dash} ${circ-dash}`} strokeDashoffset={off}/>;
                })}
                <text x={cx} y={cy-4} textAnchor="middle" fontSize={14} fontWeight="900" fill="var(--warna-utama)">{jiwa}</text>
                <text x={cx} y={cy+12} textAnchor="middle" fontSize={8} fill="var(--warna-teks-samar)" fontWeight="700">JIWA</text>
              </svg>
            );
          }
          // Radial progress
          function RadialBar({pct}:{pct:number}) {
            const R=36,circ=2*Math.PI*R,dash=circ*(pct/100);
            return (
              <svg width={90} height={90}>
                <circle cx={45} cy={45} r={R} fill="none" stroke="rgba(46,125,79,.1)" strokeWidth={10}/>
                <circle cx={45} cy={45} r={R} fill="none" stroke="var(--warna-aksi)" strokeWidth={10} strokeDasharray={`${dash} ${circ-dash}`} strokeDashoffset={circ*0.25} strokeLinecap="round"/>
                <text x={45} y={41} textAnchor="middle" fontSize={14} fontWeight="900" fill="var(--warna-utama)">{pct}%</text>
                <text x={45} y={55} textAnchor="middle" fontSize={8} fill="var(--warna-teks-samar)" fontWeight="700">TARGET</text>
              </svg>
            );
          }
          // Area chart sampah
          function AreaChart() {
            if (sampahTren.length < 2 || sampahTren.every(d=>d.kg===0)) return <div style={{textAlign:"center",padding:20,color:"var(--warna-teks-samar)",fontSize:12.5}}>Belum ada setoran pada 6 bulan terakhir.</div>;
            const W=260,H=90,P=20;
            const maxKg=Math.max(...sampahTren.map(d=>d.kg))*1.1||1;
            const xStep=(W-P*2)/(sampahTren.length-1);
            const yFn=(v:number)=>H-P-((v/maxKg)*(H-P*2));
            const pts=sampahTren.map((d,i)=>({x:P+i*xStep,y:yFn(d.kg),kg:d.kg,b:d.b}));
            const path=pts.map((p,i)=>`${i===0?"M":"L"}${p.x},${p.y}`).join(" ");
            const area=`${path} L${pts[pts.length-1].x},${H-P} L${P},${H-P} Z`;
            return (
              <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none">
                <defs><linearGradient id="dg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--warna-aksi)" stopOpacity="0.2"/><stop offset="100%" stopColor="var(--warna-aksi)" stopOpacity="0"/></linearGradient></defs>
                <path d={area} fill="url(#dg)"/>
                <path d={path} fill="none" stroke="var(--warna-aksi)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round"/>
                {pts.map((p,i)=>(
                  <g key={i}>
                    <circle cx={p.x} cy={p.y} r={4} fill="var(--warna-aksi)" stroke="white" strokeWidth={2}/>
                    <text x={p.x} y={H-4} fontSize={8} textAnchor="middle" fill="var(--warna-teks-samar)" fontWeight="700">{p.b}</text>
                  </g>
                ))}
              </svg>
            );
          }
          const ICON:Record<string,React.ReactNode>={
            posyandu:<Baby size={21.5}/>,
            ronda:<ShieldCheck size={21.5}/>,
            bank_sampah:<Recycle size={21.5}/>,
            tukar:<Sparkles size={21.5}/>,
            kerja_bakti:<Users size={21.5}/>,
            masjid:<Landmark size={21.5}/>,
            learning_hub:<Book size={21.5}/>,
            lapor_fasilitas:<Info size={21.5}/>
          };
          return (
            <div className="float-heroic-subtle">
              {/* Banner ultah hari ini heroic */}
              {ultahHari.length>0 && (
                <div className="pulse-glow-heroic" style={{background:"var(--warna-utama-pekat)", borderRadius:16, padding:"clamp(16px, 4vw, 20px) clamp(20px, 5vw, 28px)", marginBottom:32, color:"white", display:"flex", alignItems:"center", gap:20, border: "none" }}>
                  <div className="float-heroic" style={{background:"rgba(255,255,255,0.2)", width:60, height:60, borderRadius:"50%", display:"flex", alignItems:"center", justifyContent:"center"}}><Sparkles size={33.5} /></div>
                  <div>
                    <div style={{fontWeight:900, fontSize:19.5, letterSpacing: "-0.02em"}}>Ulang tahun warga hari ini </div>
                    <div style={{fontSize:16.5, opacity:0.95, fontWeight: 500}}>Warga berulang tahun: {ultahHari.map((a:any)=>{
                      const umur=new Date().getFullYear()-new Date(a.tgl_lahir).getFullYear();
                      return `${a.nama} (${umur} thn)`;
                    }).join(" · ")}</div>
                  </div>
                </div>
              )}

              {/* Stats row dash - mini heroic boxes */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:16,marginBottom:32}}>
                {[
                  {i:<Home size={25.5}/>,v:dashData.totalKK||0,l:"TOTAL KK",c:"var(--warna-utama)"},
                  {i:<Users size={25.5}/>,v:dashData.totalJiwa||0,l:"TOTAL JIWA",c:"var(--warna-utama)"},
                  {i:<Recycle size={25.5}/>,v:`${(dashData.totKg||0).toFixed(0)}`,u:"kg",l:"SAMPAH",c:"var(--warna-aksi)"},
                  {i:<Coins size={25.5}/>,v:(dashData.totPoin||0).toLocaleString(),l:"TOTAL POIN",c:"var(--warna-aksi-terang)"},
                  {i:<Baby size={25.5}/>,v:dashData.anakPosyandu||0,l:"ANAK POSYANDU",c:"var(--warna-bahaya)"},
                  {i:<Landmark size={25.5}/>,v:`${dashData.muzakki||0}/${dashData.mustahiq||0}`,l:"ZAKAT",c:"var(--warna-utama)"},
                ].map((s, idx)=>(
                  <div key={idx} className="stat-box-heroic" style={{ padding: "20px", textAlign: "left" }}>
                    <div style={{color: s.c, marginBottom:12}}>{s.i}</div>
                    <div className="stat-value-heroic" style={{fontSize:25.5, color: s.c}}>{s.v}<span style={{fontSize:13.5, marginLeft:2}}>{s.u}</span></div>
                    <div className="stat-label-heroic" style={{fontSize:11.5}}>{s.l}</div>
                  </div>
                ))}
              </div>

              {/* Charts row heroic cards */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(300px, 1fr))",gap:24,marginBottom:32}}>
                {/* Donut demografi */}
                <div className="card-heroic">
                  <div className="badge-heroic" style={{marginBottom:20}}>DEMOGRAFI WARGA</div>
                  <div style={{display:"flex", alignItems:"center", gap: 32}}>
                    <DonutChart laki={dashData.laki||0} perempuan={dashData.perempuan||0} belum={dashData.belumTercatat||0} jiwa={dashData.totalJiwa||0}/>
                    <div style={{display:"flex", flexDirection:"column", gap:8}}>
                      <div style={{display:"flex", alignItems:"center", gap:8}}>
                        <div style={{width:12, height:12, borderRadius:3, background:"var(--warna-aksi)"}}/>
                        <span style={{fontSize:14.5, fontWeight:700, color:"var(--warna-utama)"}}>LAKI-LAKI: {dashData.laki||0}</span>
                      </div>
                      <div style={{display:"flex", alignItems:"center", gap:8}}>
                        <div style={{width:12, height:12, borderRadius:3, background:"var(--warna-aksen)"}}/>
                        <span style={{fontSize:14.5, fontWeight:700, color:"var(--warna-utama)"}}>PEREMPUAN: {dashData.perempuan||0}</span>
                      </div>
                      {(dashData.belumTercatat||0)>0 && (
                      <div style={{display:"flex", alignItems:"center", gap:8}}>
                        <div style={{width:12, height:12, borderRadius:3, background:"var(--warna-tanah-lembut)"}}/>
                        <span style={{fontSize:14.5, fontWeight:700, color:"var(--warna-utama)"}}>BELUM TERCATAT: {dashData.belumTercatat}</span>
                      </div>)}
                    </div>
                  </div>
                </div>

                {/* Radial imunisasi */}
                <div className="card-heroic" style={{textAlign:"center"}}>
                  <div className="badge-heroic" style={{marginBottom:20}}>IMUNISASI JATUH TEMPO</div>
                  <div style={{display:"flex", justifyContent:"center", marginBottom: 16}}><RadialBar pct={imunPct}/></div>
                  <div style={{fontSize:13.5, fontWeight: 700, color:"var(--warna-teks-samar)"}}>{(dashData.imunTotal||0)>0 ? `${dashData.imunSudah||0} dari ${dashData.imunTotal} jadwal yang sudah jatuh tempo` : "Belum ada jadwal imunisasi yang jatuh tempo"}</div>
                </div>

                {/* Area chart sampah */}
                <div className="card-heroic">
                  <div className="badge-heroic" style={{marginBottom:20}}>BANK SAMPAH 6 BULAN TERAKHIR (KG)</div>
                  <div style={{ marginTop: 10 }}><AreaChart/></div>
                </div>
              </div>


              {/* Pengaduan warga */}
              <div className="card-heroic" style={{ marginBottom:24, display:"flex", flexWrap:"wrap", gap:16, alignItems:"center", justifyContent:"space-between" }}>
                <div>
                  <div className="badge-heroic" style={{marginBottom:8}}>PENGADUAN WARGA</div>
                  <div style={{ fontSize:15.5, color:"var(--warna-utama-sedang)", fontWeight:600 }}>
                    {dashData.pengaduanMasuk||0} baru masuk · {dashData.pengaduanDiproses||0} sedang diproses · {dashData.pengaduanSelesai||0} selesai
                  </div>
                </div>
                <a href="/admin/pengaduan" className="btn-heroic" style={{ textDecoration:"none", display:"inline-flex", alignItems:"center", minHeight:44 }}><span>Kelola Pengaduan</span></a>
              </div>

              {/* Aktivitas warga */}
              <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit, minmax(min(100%, 400px), 1fr))",gap:24}}>
                {/* Aktivitas realtime */}
                <div className="card-heroic">
                  <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:24}}>
                    <div className="badge-heroic">AKTIVITAS POIN TERAKHIR</div>
                  </div>
                  <div style={{fontSize:12.5, color:"var(--warna-teks-samar)", marginBottom:16}}>Menampilkan {aktivitas.length} aktivitas terakhir (maksimal 8).</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    {aktivitas.length===0?(
                      <div style={{textAlign:"center",padding:"clamp(24px, 5vw, 40px)",color:"var(--warna-teks-samar)",fontSize:14.5, fontWeight: 600}}>Belum ada aktivitas poin tercatat.</div>
                    ):aktivitas.map((a:any,i:number)=>(
                      <div key={a.id} style={{display:"flex",gap:16,paddingBottom:16,borderBottom:i<aktivitas.length-1?"1px solid rgba(46,125,79,0.1)":"none",alignItems:"flex-start"}}>
                        <div style={{width:40, height:40, borderRadius:10, background:"rgba(46,125,79,0.1)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:21.5, flexShrink:0}}>{ICON[a.sumber]||<Info size={21.5}/>}</div>
                        <div style={{flex:1}}>
                          <div style={{fontSize:15.5, fontWeight:700, color:"var(--warna-utama)", marginBottom:4}}>{a.keterangan}</div>
                          <div style={{fontSize:12.5, color:"var(--warna-teks-samar)", fontWeight: 700}}>{a.anggota_kk?.nama || "Warga"} · {formatBertanda(poinBertanda(a.jumlah, a.jenis))} poin</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right col: Quick Links & Ultah */}
                <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                  {/* Ulang tahun terdekat */}
                  {ultahMinggu.length > 0 && (
                    <div className="card-heroic">
                      <div className="badge-heroic" style={{marginBottom:20}}>ULANG TAHUN 7 HARI KE DEPAN</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {ultahMinggu.slice(0,4).map((a:any,i:number)=>(
                          <div key={i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",fontSize:14.5,paddingBottom:10,borderBottom:i<ultahMinggu.length-1?"1px solid rgba(0,0,0,0.05)":"none"}}>
                            <span style={{fontWeight: 700, color: "var(--warna-utama)"}}>{a.nama}</span>
                            <span className="badge-heroic" style={{fontSize:11.5, padding: "4px 10px"}}>{new Date(a.tgl_lahir).getDate()}/{new Date(a.tgl_lahir).getMonth()+1}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══════════════ TAB: KEGIATAN ═══════════════ */}
        {activeTab === "kegiatan" && bolehTab("kegiatan") && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(350px, 1fr))", gap:32, alignItems:"start" }}>

            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editKegiatanId ? "UBAH KEGIATAN" : "TAMBAH KEGIATAN"}</div>
              <div className="form-heroic">
                <div className="form-group-heroic">
                  <label className="form-label-heroic">JUDUL ACARA *</label>
                  <input className="form-input-heroic" value={kForm.judul} onChange={e => setKForm({...kForm, judul:e.target.value})} placeholder="Cth: Peringatan Maulid Nabi SAW" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">TANGGAL *</label>
                  <input type="date" className="form-input-heroic" value={kForm.tanggal} onChange={e => setKForm({...kForm, tanggal:e.target.value})} />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">KATEGORI *</label>
                  <select className="form-input-heroic" value={kForm.kategori} onChange={e => setKForm({...kForm, kategori:e.target.value})}>
                    {KAT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">DESKRIPSI</label>
                  <textarea className="form-input-heroic" rows={3} value={kForm.deskripsi} onChange={e => setKForm({...kForm, deskripsi:e.target.value})} placeholder="Ceritakan sedikit tentang acara ini..." style={{ resize:"vertical" }} />
                </div>
                <div className="gradient-border-heroic" style={{ padding: 20 }}>
                  <label className="form-label-heroic" style={{ color:"var(--warna-utama)", marginBottom:12, display: "block" }}>GALERI FOTO (MAKS 20)</label>
                  <input type="file" accept="image/*,video/mp4,video/webm" multiple onChange={e => {
                    const files = Array.from(e.target.files || []);
                    if (kFiles.length + files.length > 20) {
                      showToast("Maksimal 20 foto/video");
                      return;
                    }
                    setKFiles([...kFiles, ...files]);
                    e.target.value = '';
                  }} style={{ marginBottom: 12, display: 'block', width: '100%', padding: '10px', border: '1px solid rgba(0,0,0,0.1)', borderRadius: '8px' }} />

                  {kFiles.length > 0 && (
                    <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                      {kFiles.map((f, i) => (
                        <div key={i} style={{ width: 80, height: 80, position: "relative", borderRadius: 8, overflow: "hidden", border: "1px solid rgba(0,0,0,0.1)" }}>
                          {f.type.includes('video') ? (
                            <video src={URL.createObjectURL(f)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <img src={URL.createObjectURL(f)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          )}
                          <button onClick={(e) => {
                            e.preventDefault();
                            setKFiles(kFiles.filter((_, idx) => idx !== i));
                          }} style={{ position: "absolute", top: 4, right: 4, background: "var(--warna-bahaya)", color: "white", borderRadius: "50%", width: 20, height: 20, fontSize: 15.5, border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 2px 4px rgba(0,0,0,0.2)" }}>&times;</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button className="btn-heroic" onClick={addKegiatan} disabled={loading} style={{ marginTop: 8, minHeight: 44 }}>
                  <span>{loading ? "MENYIMPAN..." : editKegiatanId ? "SIMPAN PERUBAHAN KEGIATAN" : "SIMPAN KEGIATAN"}</span>
                </button>
                { editKegiatanId && (
                  <button onClick={() => { setEditKegiatanId(null); setKForm(emptyK); setKFiles([]); }}
                    style={{ minHeight: 44, borderRadius: 12, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>
                    Batal Ubah
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                <div className="badge-heroic">DAFTAR KEGIATAN ({kegiatanList.length} termuat{kegiatanList.length>=1000 ? ", 1.000 pertama" : ""})</div>
              </div>
              {kegiatanList.length === 0 ? (
                <div style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada agenda kegiatan.</div>
              ) : (
                <div style={{ maxHeight:600, overflowY:"auto" }}>
                  {kegiatanList.map((k) => {
                    const kat = KAT_OPTIONS.find(o => o.value === k.kategori);
                    return (
                      <div key={k.id} style={{ padding:"20px 32px", borderBottom:"1px solid rgba(0,0,0,0.05)", display:"flex", gap:20, alignItems:"flex-start", transition:"all 0.3s" }} className="row-hover-heroic">
                        {k.foto && (() => {
                          const f = k.foto.split(',')[0];
                          return (f.toLowerCase().includes(".mp4") || f.toLowerCase().includes(".webm")) 
                            ? <video src={f} muted style={{ width:64, height:64, borderRadius:12, objectFit:"cover", flexShrink:0, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                            : <img src={f} alt="" style={{ width:64, height:64, borderRadius:12, objectFit:"cover", flexShrink:0, boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />;
                        })()}
                        <div style={{ flex:1, minWidth:0 }}>
                          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:6 }}>
                            <span style={{ fontSize:11.5, fontWeight:800, padding:"3px 10px", borderRadius:99, background:"rgba(46,125,79,0.1)", color:"var(--warna-aksi)" }}>{kat?.label || k.kategori}</span>
                            <span style={{ fontSize:12.5, color:"var(--warna-teks-samar)", fontWeight: 700 }}>{new Date(k.tanggal).toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric" })}</span>
                          </div>
                          <div style={{ fontSize:16.5, fontWeight:800, color:"var(--warna-utama)", marginBottom:4 }}>{k.judul}</div>
                          {k.deskripsi && <div style={{ fontSize:14.5, color:"var(--warna-teks-lembut)", lineHeight:1.6, opacity: 0.8 }}>{k.deskripsi.substring(0, 100)}...</div>}
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => mulaiUbahKegiatan(k)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>
                          <button onClick={() => deleteKegiatan(k.id, k.foto)} aria-label={`Hapus kegiatan ${k.judul}`} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontWeight: 800, cursor: "pointer" }}>Hapus</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: PRODUK ═══════════════ */}
        {activeTab === "produk" && bolehTab("produk") && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(350px, 1fr))", gap:32, alignItems:"start" }}>

            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editProdukId ? "UBAH PRODUK" : "TAMBAH PRODUK BARU"}</div>
              <div className="form-heroic">
                <div className="form-group-heroic">
                  <label className="form-label-heroic">NAMA PRODUK *</label>
                  <input className="form-input-heroic" value={pForm.nama} onChange={e => setPForm({...pForm, nama:e.target.value})} placeholder="Cth: Produk A" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">DESKRIPSI</label>
                  <textarea className="form-input-heroic" rows={3} value={pForm.deskripsi} onChange={e => setPForm({...pForm, deskripsi:e.target.value})} placeholder="Deskripsi singkat produk..." style={{ resize:"vertical" }} />
                </div>
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:16 }}>
                  <div className="form-group-heroic">
                    <label className="form-label-heroic">HARGA (RP) *</label>
                    <input type="number" className="form-input-heroic" value={pForm.harga} onChange={e => setPForm({...pForm, harga:e.target.value})} placeholder="150000" />
                  </div>
                  <div className="form-group-heroic">
                    <label className="form-label-heroic">IKON PRODUK</label>
                    <input className="form-input-heroic" value={pForm.icon} onChange={e => setPForm({...pForm, icon:e.target.value})} placeholder="Ikon" style={{ fontSize:21.5 }} />
                  </div>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">KATEGORI PRODUK</label>
                  <select className="form-input-heroic" value={pForm.tag} onChange={e => setPForm({...pForm, tag:e.target.value})}>
                    {KATEGORI_PRODUK.map((k) => (
                      <option key={k.nilai} value={k.nilai}>{k.label}</option>
                    ))}
                  </select>
                </div>
                <div className="gradient-border-heroic" style={{ padding: 20 }}>
                  <label className="form-label-heroic" style={{ color:"var(--warna-utama)", marginBottom:12, display: "block" }}>FOTO PRODUK (MAX 5)</label>
                  <div style={{ display:"grid", gridTemplateColumns:"repeat(5,1fr)", gap:8 }}>
                    {[0,1,2,3,4].map((idx) => (
                      <label key={idx} style={{ aspectRatio:"1", background:pFiles[idx] ? "rgba(46,125,79,0.1)" : "rgba(0,0,0,0.03)", border:pFiles[idx] ? "2px solid var(--warna-aksi)" : "1px dashed rgba(0,0,0,0.1)", borderRadius:8, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", overflow:"hidden", transition: "all 0.3s" }}>
                        <input type="file" accept="image/*" onChange={(e) => {
                          const newFiles = [...pFiles];
                          newFiles[idx] = e.target.files?.[0] || null;
                          setPFiles(newFiles);
                        }} style={{ display:"none" }} />
                        {pFiles[idx] ? <span style={{ fontSize:17.5 }}></span> : <span style={{ fontSize:15.5, color:"rgba(0,0,0,0.2)" }}>+</span>}
                      </label>
                    ))}
                  </div>
                </div>
                <button className="btn-heroic" onClick={addProduk} disabled={loading} style={{ marginTop: 8, minHeight: 44 }}>
                  <span>{loading ? "MENYIMPAN..." : editProdukId ? "SIMPAN PERUBAHAN PRODUK" : "SIMPAN PRODUK"}</span>
                </button>
                {editProdukId && (
                  <button onClick={() => { setEditProdukId(null); setPForm(emptyP); setPFiles([null, null, null, null, null]); }}
                    style={{ minHeight: 44, borderRadius: 12, border: "1.5px solid rgba(46,125,79,0.3)", background: "var(--warna-permukaan)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>
                    Batal Ubah
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)" }}>
                <div className="badge-heroic">DAFTAR PRODUK ({produkList.length} termuat{produkList.length>=1000 ? ", 1.000 pertama" : ""})</div>
              </div>
              {produkList.length === 0 ? (
                <div style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada produk terdaftar.</div>
              ) : (
                <div style={{ maxHeight:600, overflowY:"auto" }}>
                  {produkList.map((p) => (
                    <div key={p.id} style={{ padding:"20px 32px", borderBottom:"1px solid rgba(0,0,0,0.05)", display:"flex", gap:20, alignItems:"center", transition:"all 0.3s" }} className="row-hover-heroic">
                      <div style={{ width:56, height:56, borderRadius:12, background:"linear-gradient(135deg, rgba(46,125,79,0.1), rgba(111,175,135,0.1))", display:"flex", alignItems:"center", justifyContent:"center", fontSize:29.5, flexShrink:0 }}>{p.icon}</div>
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                          <span style={{ fontSize:16.5, fontWeight:800, color:"var(--warna-utama)" }}>{p.nama}</span>
                          <span style={{ fontSize:10.5, fontWeight:800, padding:"2px 8px", borderRadius:99, background:"var(--warna-aksi)", color:"#FAF7F1" }}>{labelKategoriProduk(p.tag, p.nama)}</span>
                        </div>
                        <div style={{ fontSize:15.5, color:"var(--warna-aksi)", fontWeight:800 }}>{formatRp(p.harga)}</div>
                        {p.deskripsi && <div style={{ fontSize:13.5, color:"var(--warna-teks-samar)", marginTop:4, fontWeight: 500 }}>{p.deskripsi}</div>}
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => mulaiUbahProduk(p)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "rgba(46,125,79,0.08)", border: "1px solid rgba(46,125,79,0.25)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>
                        <button onClick={() => deleteProduk(p.id, p.foto)} aria-label={`Hapus produk ${p.nama}`} style={{ minHeight: 44, minWidth: 44, padding: "8px", borderRadius: 8, background: "rgba(139,32,32,0.05)", border: "1px solid rgba(139,32,32,0.1)", color: "var(--warna-bahaya)", cursor: "pointer" }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: TRANSAKSI ═══════════════ */}
        {activeTab === "transaksi" && bolehTab("transaksi") && (
          <div style={{ display:"flex", flexDirection:"column", gap:32 }}>

            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editTransaksiId ? "UBAH TRANSAKSI" : "CATAT TRANSAKSI BARU"}</div>
              {!utama && (
                <p style={{ margin: "0 0 18px", lineHeight: 1.6, color: "var(--warna-teks-lembut)", fontSize: 15.5 }}>
                  Transaksi lama tidak diubah atau dihapus. Bila ada yang keliru, catat koreksi
                  sebagai transaksi baru berlawanan arah dan tulis alasannya di keterangan.
                </p>
              )}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(200px, 1fr))", gap:20 }}>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">TANGGAL *</label>
                  <input type="date" className="form-input-heroic" value={tForm.tanggal} onChange={e => setTForm({...tForm, tanggal:e.target.value})} />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">TIPE ALIRAN DANA *</label>
                  <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:8 }}>
                    {(["masuk","keluar"] as const).map(t => (
                      <button key={t} onClick={() => setTForm(f => ({
                        ...f,
                        tipe: t,
                        kategori: t === "masuk" ? KAT_MASUK[0] : KAT_KELUAR[0],
                      }))} style={{
                        padding:"12px", borderRadius:10, fontSize:12.5, fontWeight:800, border:"2px solid transparent", cursor:"pointer", transition:"all 0.3s",
                        background: tForm.tipe === t ? (t === "masuk" ? "rgba(46,125,79,0.15)" : "rgba(139,32,32,0.1)") : "rgba(0,0,0,0.03)",
                        color: tForm.tipe === t ? (t === "masuk" ? "var(--warna-aksi)" : "var(--warna-bahaya)") : "var(--warna-teks-samar)",
                        borderColor: tForm.tipe === t ? (t === "masuk" ? "var(--warna-aksi)" : "var(--warna-bahaya)") : "transparent",
                      }}>
                        {t === "masuk" ? "↑ MASUK" : "↓ KELUAR"}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">KATEGORI</label>
                  <select className="form-input-heroic" value={tForm.kategori} onChange={e => setTForm({...tForm, kategori:e.target.value})}>
                    {(tForm.tipe === "masuk" ? KAT_MASUK : KAT_KELUAR).map(k => <option key={k}>{k}</option>)}
                  </select>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">JUMLAH (RP) *</label>
                  <input type="number" className="form-input-heroic" value={tForm.jumlah} onChange={e => setTForm({...tForm, jumlah:e.target.value})} placeholder="500000" />
                </div>
                <div className="form-group-heroic" style={{ gridColumn:"1/-1" }}>
                  <label className="form-label-heroic">KETERANGAN TRANSAKSI *</label>
                  <input className="form-input-heroic" value={tForm.keterangan} onChange={e => setTForm({...tForm, keterangan:e.target.value})} placeholder="Cth: Donasi QRIS dari Bpk. Ahmad" />
                </div>
              </div>
              <div style={{ display:"flex", gap:12, marginTop:24 }}>
                <button className="btn-heroic" onClick={() => addTransaksi(false)} disabled={loading} style={{ flex:1, minHeight:44, background: "var(--warna-aksi)" }}>
                  <span>{loading ? "MENYIMPAN..." : editTransaksiId ? "SIMPAN PERUBAHAN" : "SIMPAN DATA"}</span>
                </button>
                {editTransaksiId && (
                  <button onClick={() => { setEditTransaksiId(null); setTForm(emptyT); }}
                    style={{ flex:1, minHeight:44, borderRadius:12, border:"1.5px solid rgba(46,125,79,0.3)", background:"white", color:"var(--warna-aksi)", fontWeight:800, cursor:"pointer" }}>
                    Batal Ubah
                  </button>
                )}
                <button className="btn-heroic" onClick={() => addTransaksi(true)} disabled={loading} style={{ flex:1, background: "var(--warna-utama-sedang)" }}>
                  <span>SIMPAN & NOTIF GMAIL</span>
                </button>
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)", display:"flex", justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:16 }}>
                <div className="badge-heroic">RIWAYAT TRANSAKSI ({transaksiList.length} termuat{transaksiList.length>=1000 ? ", 1.000 pertama" : ""})</div>
                <div style={{ display:"flex", gap:20, alignItems:"center", flexWrap:"wrap" }}>
                  <button onClick={() => unduhCsv("transaksi-ciburial.csv", [["Tanggal","Keterangan","Kategori","Tipe","Jumlah (Rp)"], ...transaksiList.map(t=>[String(t.tanggal).slice(0,10), t.keterangan, t.kategori, t.tipe, t.tipe==="keluar" ? -Math.abs(t.jumlah) : Math.abs(t.jumlah)])])}
                    style={{ minHeight:44, padding:"0 16px", borderRadius:10, border:"1.5px solid var(--warna-garis)", background:"var(--warna-permukaan)", color:"var(--warna-aksi)", fontWeight:800, cursor:"pointer" }}>
                    Unduh CSV
                  </button>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: "var(--warna-teks-samar)" }}>TOTAL MASUK</div>
                    <div style={{ fontSize: 15.5, fontWeight: 900, color: "var(--warna-aksi)" }}>{formatRp(totalMasuk)}</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <div style={{ fontSize: 11.5, fontWeight: 800, color: "var(--warna-teks-samar)" }}>TOTAL KELUAR</div>
                    <div style={{ fontSize: 15.5, fontWeight: 900, color: "var(--warna-bahaya)" }}>{formatRp(totalKeluar)}</div>
                  </div>
                </div>
              </div>
              <div style={{ overflowX:"auto" }}>
                <table className="table-heroic">
                  <thead>
                    <tr>
                      {["Tanggal","Keterangan","Kategori","Tipe","Jumlah","Aksi"].map(h => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {transaksiList.length === 0 ? (
                      <tr><td colSpan={6} style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada data transaksi.</td></tr>
                    ) : transaksiList.map(t => (
                      <tr key={t.id}>
                        <td style={{ whiteSpace:"nowrap", fontSize: 13.5, fontWeight: 700 }}>
                          {new Date(t.tanggal).toLocaleDateString("id-ID", { day:"numeric", month:"short", year:"numeric" })}
                        </td>
                        <td style={{ fontSize: 14.5, fontWeight: 600, color: "var(--warna-utama)" }}>{t.keterangan}</td>
                        <td><span className="badge-heroic" style={{ padding: "4px 10px", fontSize: 11.5, border: "none", background: "rgba(0,0,0,0.05)" }}>{t.kategori}</span></td>
                        <td>
                          <span style={{ fontSize:11.5, fontWeight:900, color: t.tipe === "masuk" ? "var(--warna-aksi)" : "var(--warna-bahaya)" }}>
                            {t.tipe === "masuk" ? "↑ MASUK" : "↓ KELUAR"}
                          </span>
                        </td>
                        <td style={{ fontSize:14.5, fontWeight:900, whiteSpace:"nowrap", color: t.tipe === "masuk" ? "var(--warna-aksi)" : "var(--warna-bahaya)" }}>
                          {t.tipe === "masuk" ? "+" : "-"}{formatRp(t.jumlah)}
                        </td>
                        <td>
                          <div style={{ display:"flex", gap:8 }}>
                            {utama && <button onClick={() => mulaiUbahTransaksi(t)} style={{ minHeight:44, padding: "0 12px", borderRadius: 6, background: "rgba(46,125,79,0.08)", border: "1px solid rgba(46,125,79,0.25)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>}
                            {!utama && <button onClick={() => { setEditTransaksiId(null); setTForm({ tanggal: new Date().toISOString().split("T")[0], keterangan: `Koreksi: ${t.keterangan}`, kategori: t.tipe === "masuk" ? KAT_KELUAR[6] : KAT_MASUK[7], tipe: t.tipe === "masuk" ? "keluar" : "masuk", jumlah: String(t.jumlah) }); window.scrollTo({ top: 0, behavior: "smooth" }); }} style={{ minHeight:44, padding: "0 12px", borderRadius: 6, background: "rgba(46,125,79,0.08)", border: "1px solid rgba(46,125,79,0.25)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Koreksi</button>}
                            <button onClick={() => openGmailNotif(t)} aria-label="Kirim pemberitahuan Gmail" style={{ minHeight:44, minWidth:44, padding: "6px", borderRadius: 6, background: "rgba(184,148,63,0.1)", border: "none", cursor: "pointer" }}>Kirim</button>
                            {utama && <button onClick={() => deleteTransaksi(t.id)} aria-label="Hapus transaksi" style={{ minHeight:44, minWidth:44, padding: "6px", borderRadius: 6, background: "rgba(139,32,32,0.05)", border: "none", cursor: "pointer" }}>Hapus</button>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: TESTIMONI ═══════════════ */}
        {activeTab === "testimoni" && bolehTab("testimoni") && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(350px, 1fr))", gap:32, alignItems:"start" }}>
            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editTestimoniId ? "UBAH TESTIMONI / BERITA" : "TAMBAH TESTIMONI / BERITA"}</div>
              <div className="form-heroic">
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                  <button onClick={() => setTmForm({...tmForm, tipe:"tokoh"})} style={{ padding:"12px", fontSize:12.5, fontWeight:800, borderRadius:10, border:"2px solid", cursor:"pointer", transition: "all 0.3s", background: tmForm.tipe === "tokoh" ? "var(--warna-utama)" : "rgba(0,0,0,0.03)", color: tmForm.tipe === "tokoh" ? "#FAF7F1" : "var(--warna-teks-samar)", borderColor: tmForm.tipe === "tokoh" ? "var(--warna-utama)" : "transparent" }}>DARI TOKOH</button>
                  <button onClick={() => setTmForm({...tmForm, tipe:"berita"})} style={{ padding:"12px", fontSize:12.5, fontWeight:800, borderRadius:10, border:"2px solid", cursor:"pointer", transition: "all 0.3s", background: tmForm.tipe === "berita" ? "var(--warna-info)" : "rgba(0,0,0,0.03)", color: tmForm.tipe === "berita" ? "#FAF7F1" : "var(--warna-teks-samar)", borderColor: tmForm.tipe === "berita" ? "var(--warna-info)" : "transparent" }}>ARTIKEL BERITA</button>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">NAMA TOKOH / MEDIA *</label>
                  <input className="form-input-heroic" value={tmForm.nama} onChange={e => setTmForm({...tmForm, nama:e.target.value})} placeholder="Cth: Garut News / H. Kepala Desa" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">JABATAN / SUBTEKS</label>
                  <input className="form-input-heroic" value={tmForm.jabatan} onChange={e => setTmForm({...tmForm, jabatan:e.target.value})} placeholder="Cth: Media Lokal / Kepala Kecamatan" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">ISI PESAN / KUTIPAN *</label>
                  <textarea className="form-input-heroic" rows={4} value={tmForm.pesan} onChange={e => setTmForm({...tmForm, pesan:e.target.value})} placeholder="Ketik disini..." style={{ resize:"vertical" }} />
                </div>
                <div className="gradient-border-heroic" style={{ padding: 20 }}>
                  <label className="form-label-heroic" style={{ marginBottom: 12, display: "block" }}>UPLOAD FOTO / LOGO</label>
                  <input type="file" accept="image/*" onChange={e => setTmFile(e.target.files?.[0] || null)} style={{ fontSize:13.5, width:"100%" }} />
                  {tmFile && <p style={{ fontSize:11.5, color:"var(--warna-aksi)", marginTop:8, fontWeight:800 }}>✓ {tmFile.name}</p>}
                </div>
                <button className="btn-heroic" onClick={addTestimoni} disabled={loading} style={{ marginTop: 8, minHeight: 44 }}>
                  <span>{loading ? "MENYIMPAN..." : editTestimoniId ? "SIMPAN PERUBAHAN" : "SIMPAN DATA"}</span>
                </button>
                { editTestimoniId && (
                  <button onClick={() => { setEditTestimoniId(null); setTmForm(emptyTm); setTmFile(null); }}
                    style={{ minHeight: 44, borderRadius: 12, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>
                    Batal Ubah
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)" }}>
                <div className="badge-heroic">DAFTAR TESTIMONI & BERITA ({testimoniList.length} termuat{testimoniList.length>=1000 ? ", 1.000 pertama" : ""})</div>
              </div>
              {testimoniList.length === 0 ? (
                <div style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada data testimoni.</div>
              ) : (
                <div style={{ maxHeight:600, overflowY:"auto" }}>
                  {testimoniList.map((tm) => (
                    <div key={tm.id} style={{ padding:"20px 32px", borderBottom:"1px solid rgba(0,0,0,0.05)", display:"flex", gap:20, alignItems:"flex-start", transition: "all 0.3s" }} className="row-hover-heroic">
                      {tm.foto ? <img src={tm.foto} alt="" style={{ width:56, height:56, borderRadius:"50%", objectFit:"cover", flexShrink:0, border:"3px solid rgba(46,125,79,0.2)" }} /> : <div style={{ width:56, height:56, borderRadius:"50%", background:"rgba(0,0,0,0.05)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12.5, fontWeight:800, color:"var(--warna-teks-samar)", flexShrink:0 }}>FOTO</div>}
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                          <span style={{ fontSize:16.5, fontWeight:800, color:"var(--warna-utama)" }}>{tm.nama}</span>
                          <span style={{ fontSize:10.5, fontWeight:800, padding:"2px 8px", borderRadius:6, textTransform:"uppercase", background: tm.tipe === "tokoh" ? "rgba(184,148,63,.1)" : "rgba(45,90,160,.1)", color: tm.tipe === "tokoh" ? "var(--warna-peringatan)" : "var(--warna-info)" }}>
                            {tm.tipe}
                          </span>
                        </div>
                        <div style={{ fontSize:12.5, fontWeight:800, color:"var(--warna-teks-samar)", textTransform:"uppercase", letterSpacing:".04em", marginBottom:8 }}>{tm.jabatan}</div>
                        <div style={{ fontSize:14.5, color:"var(--warna-teks-lembut)", fontStyle:"italic", lineHeight:1.6, opacity: 0.8 }}>&quot;{tm.pesan}&quot;</div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => mulaiUbahTestimoni(tm)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>
                        <button onClick={() => deleteTestimoni(tm.id, tm.foto)} aria-label={`Hapus testimoni ${tm.nama}`} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontWeight: 800, cursor: "pointer" }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: IKLAN ═══════════════ */}
        {activeTab === "iklan" && bolehTab("iklan") && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(350px, 1fr))", gap:32, alignItems:"start" }}>
            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editIklanId ? "UBAH IKLAN / PROMO" : "TAMBAH IKLAN / PROMO"}</div>
              <p style={{ margin: "0 0 18px", lineHeight: 1.6, color: "var(--warna-teks-lembut)", fontSize: 15.5 }}>
                Iklan promo diatur di sini. Panel sponsor “Didukung oleh” ada di{" "}
                <a href="/admin/sponsor" style={{ color: "var(--warna-aksi)", fontWeight: 800 }}>Iklan &amp; Sponsor — Sponsor</a>.
              </p>
              <div className="form-heroic">
                <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                  <button onClick={() => setIkForm({...ikForm, tipe:"foto"})} style={{ padding:"12px", fontSize:12.5, fontWeight:800, borderRadius:10, border:"2px solid", cursor:"pointer", transition: "all 0.3s", background: ikForm.tipe === "foto" ? "var(--warna-utama)" : "rgba(0,0,0,0.03)", color: ikForm.tipe === "foto" ? "#FAF7F1" : "var(--warna-teks-samar)", borderColor: ikForm.tipe === "foto" ? "var(--warna-utama)" : "transparent" }}> FOTO PROMO</button>
                  <button onClick={() => setIkForm({...ikForm, tipe:"video"})} style={{ padding:"12px", fontSize:12.5, fontWeight:800, borderRadius:10, border:"2px solid", cursor:"pointer", transition: "all 0.3s", background: ikForm.tipe === "video" ? "var(--warna-info)" : "rgba(0,0,0,0.03)", color: ikForm.tipe === "video" ? "#FAF7F1" : "var(--warna-teks-samar)", borderColor: ikForm.tipe === "video" ? "var(--warna-info)" : "transparent" }}>VIDEO PROMO</button>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">JUDUL IKLAN *</label>
                  <input className="form-input-heroic" value={ikForm.judul} onChange={e => setIkForm({...ikForm, judul:e.target.value})} placeholder="Cth: Promo Ramadhan" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">DESKRIPSI *</label>
                  <textarea className="form-input-heroic" rows={3} value={ikForm.deskripsi} onChange={e => setIkForm({...ikForm, deskripsi:e.target.value})} placeholder="Diskon besar-besaran..." style={{ resize:"vertical" }} />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">LINK TUJUAN (OPSIONAL)</label>
                  <input className="form-input-heroic" value={ikForm.linkTujuan} onChange={e => setIkForm({...ikForm, linkTujuan:e.target.value})} placeholder="https://..." />
                </div>
                <div className="gradient-border-heroic" style={{ padding: 20 }}>
                  <label className="form-label-heroic" style={{ marginBottom: 12, display: "block" }}>UPLOAD {ikForm.tipe.toUpperCase()} *</label>
                  <input type="file" accept={ikForm.tipe === "video" ? "video/*" : "image/*"} onChange={e => setIkFile(e.target.files?.[0] || null)} style={{ fontSize:13.5, width:"100%" }} />
                  {ikFile && <p style={{ fontSize:11.5, color:"var(--warna-aksi)", marginTop:8, fontWeight:800 }}>✓ {ikFile.name}</p>}
                </div>
                <button className="btn-heroic" onClick={addIklan} disabled={loading} style={{ marginTop: 8, minHeight: 44 }}>
                  <span>{loading ? "MENYIMPAN..." : editIklanId ? "SIMPAN PERUBAHAN IKLAN" : "SIMPAN IKLAN"}</span>
                </button>
                { editIklanId && (
                  <button onClick={() => { setEditIklanId(null); setIkForm(emptyIk); setIkFile(null); }}
                    style={{ minHeight: 44, borderRadius: 12, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>
                    Batal Ubah
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)" }}>
                <div className="badge-heroic">DAFTAR IKLAN PROMO ({iklanList.length} termuat{iklanList.length>=1000 ? ", 1.000 pertama" : ""})</div>
              </div>
              {iklanList.length === 0 ? (
                <div style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada promo aktif.</div>
              ) : (
                <div style={{ maxHeight:600, overflowY:"auto" }}>
                  {iklanList.map((ik) => (
                    <div key={ik.id} style={{ padding:"20px 32px", borderBottom:"1px solid rgba(0,0,0,0.05)", display:"flex", gap:20, alignItems:"flex-start", transition: "all 0.3s" }} className="row-hover-heroic">
                      {ik.tipe === "video" ? (
                        <div style={{ width:80, height:56, background:"var(--warna-pekat)", borderRadius:10, display:"flex", alignItems:"center", justifyContent:"center", color:"#FAF7F1", fontSize:12.5, fontWeight:800, flexShrink:0 }}>VIDEO</div>
                      ) : (
                        <img src={ik.mediaUrl} alt="" style={{ width:80, height:56, borderRadius:10, objectFit:"cover", flexShrink:0, border:"2px solid rgba(0,0,0,0.05)", boxShadow: "0 4px 12px rgba(0,0,0,0.1)" }} />
                      )}
                      <div style={{ flex:1 }}>
                        <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                          <span style={{ fontSize:16.5, fontWeight:800, color:"var(--warna-utama)" }}>{ik.judul}</span>
                          <span style={{ fontSize:10.5, fontWeight:800, padding:"2px 8px", borderRadius:6, textTransform:"uppercase", background: ik.tipe === "video" ? "rgba(45,90,160,.1)" : "rgba(184,148,63,.1)", color: ik.tipe === "video" ? "var(--warna-info)" : "var(--warna-peringatan)" }}>
                            {ik.tipe}
                          </span>
                        </div>
                        <div style={{ fontSize:14.5, color:"var(--warna-teks-lembut)", lineHeight:1.4, opacity: 0.8 }}>{ik.deskripsi}</div>
                        {ik.linkTujuan && <div style={{ fontSize:12.5, color:"var(--warna-aksi)", marginTop:6, fontWeight: 700 }}>{ik.linkTujuan.substring(0, 30)}...</div>}
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button onClick={() => mulaiUbahIklan(ik)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>
                        <button onClick={() => deleteIklan(ik.id, ik.mediaUrl)} aria-label={`Hapus iklan ${ik.judul}`} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontWeight: 800, cursor: "pointer" }}>Hapus</button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════ TAB: PENGURUS ═══════════════ */}
        {activeTab === "pengurus" && bolehTab("pengurus") && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(350px, 1fr))", gap:32, alignItems:"start" }}>
            {/* Form tambah */}
            <div className="card-heroic">
              <div className="badge-heroic" style={{marginBottom:24}}>{editPengurusId ? "UBAH PENGURUS" : "TAMBAH PENGURUS"}</div>
              <div className="form-heroic">
                <div className="form-group-heroic">
                  <label className="form-label-heroic">KATEGORI *</label>
                  <select className="form-input-heroic" value={pgForm.kategori} onChange={e => setPgForm({...pgForm, kategori:e.target.value as any})}>
                    <option value="pelindung">Dewan Pelindung & Penasihat</option>
                    <option value="pengawas">Pengawas Dana</option>
                    <option value="eksekutif">Tim Eksekutif Lapangan</option>
                    <option value="divisi">5 Divisi Operasional (Garda Depan)</option>
                  </select>
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">NAMA LENGKAP *</label>
                  <input className="form-input-heroic" value={pgForm.nama} onChange={e => setPgForm({...pgForm, nama:e.target.value})} placeholder="Cth: Bpk. Enang" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">JABATAN / PERAN *</label>
                  <input className="form-input-heroic" value={pgForm.jabatan} onChange={e => setPgForm({...pgForm, jabatan:e.target.value})} placeholder="Cth: Ketua RW 02" />
                </div>
                <div className="form-group-heroic">
                  <label className="form-label-heroic">URUTAN TAMPIL (ANGKA)</label>
                  <input type="number" className="form-input-heroic" value={pgForm.urutan} onChange={e => setPgForm({...pgForm, urutan:e.target.value})} placeholder="1" />
                </div>
                <div className="gradient-border-heroic" style={{ padding: 20 }}>
                  <label className="form-label-heroic" style={{ marginBottom: 12, display: "block" }}>FOTO PROFIL (OPSIONAL)</label>
                  <input type="file" accept="image/*" onChange={e => setPgFile(e.target.files?.[0] || null)} style={{ fontSize:13.5, width:"100%" }} />
                  {pgFile && <p style={{ fontSize:11.5, color:"var(--warna-aksi)", marginTop:8, fontWeight:800 }}>✓ {pgFile.name}</p>}
                </div>
                <button className="btn-heroic" onClick={addPengurus} disabled={loading} style={{ marginTop: 8, minHeight: 44 }}>
                  <span>{loading ? "MENYIMPAN..." : editPengurusId ? "SIMPAN PERUBAHAN PENGURUS" : "SIMPAN PENGURUS"}</span>
                </button>
                { editPengurusId && (
                  <button onClick={() => { setEditPengurusId(null); setPgForm(emptyPg); setPgFile(null); }}
                    style={{ minHeight: 44, borderRadius: 12, border: "1.5px solid var(--warna-garis)", background: "var(--warna-permukaan)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>
                    Batal Ubah
                  </button>
                )}
              </div>
            </div>

            {/* List */}
            <div className="card-heroic" style={{ padding: 0, overflow: "hidden" }}>
              <div style={{ padding:"24px 32px", borderBottom:"1px solid rgba(46,125,79,0.1)" }}>
                <div className="badge-heroic">DAFTAR PENGURUS ({pengurusList.length} termuat{pengurusList.length>=1000 ? ", 1.000 pertama" : ""})</div>
              </div>
              {pengurusList.length === 0 ? (
                <div style={{ padding:"60px", textAlign:"center", color:"var(--warna-teks-samar)", fontWeight: 600 }}>Belum ada pengurus terdaftar.</div>
              ) : (
                <div style={{ maxHeight:600, overflowY:"auto" }}>
                  {pengurusList.map((pg) => {
                    const bgKat = pg.kategori === 'pelindung' ? 'rgba(184,148,63,0.1)' : pg.kategori === 'pengawas' ? 'rgba(46,125,79,0.1)' : pg.kategori === 'eksekutif' ? 'rgba(139,32,32,0.1)' : 'rgba(26,58,107,0.1)';
                    const colKat = pg.kategori === 'pelindung' ? 'var(--warna-peringatan)' : pg.kategori === 'pengawas' ? 'var(--warna-aksi)' : pg.kategori === 'eksekutif' ? 'var(--warna-bahaya)' : 'var(--warna-info)';
                    return (
                      <div key={pg.id} style={{ padding:"20px 32px", borderBottom:"1px solid rgba(0,0,0,0.05)", display:"flex", gap:20, alignItems:"center", transition: "all 0.3s" }} className="row-hover-heroic">
                        <div style={{ width:64, height:64, borderRadius:"50%", background:"rgba(0,0,0,0.05)", border:"3px solid rgba(46,125,79,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:12.5, fontWeight:800, color:"var(--warna-teks-samar)", flexShrink:0, overflow:"hidden" }}>
                          {pg.foto ? <img src={pg.foto} style={{width:"100%",height:"100%",objectFit:"cover"}} alt=""/> : "FOTO"}
                        </div>
                        <div style={{ flex:1 }}>
                          <div style={{ display:"flex", gap:8, alignItems:"center", marginBottom:4 }}>
                            <span style={{ fontSize:17.5, fontWeight:800, color:"var(--warna-utama)" }}>{pg.nama}</span>
                            <span style={{ fontSize:10.5, fontWeight:800, padding:"3px 10px", borderRadius:99, textTransform:"uppercase", background:bgKat, color:colKat }}>
                              {pg.kategori}
                            </span>
                          </div>
                          <div style={{ fontSize:13.5, fontWeight:800, color:"var(--warna-teks-samar)", letterSpacing: ".02em" }}>{pg.jabatan}</div>
                          <div style={{ fontSize:11.5, color:"var(--warna-teks-samar)", fontWeight: 700, marginTop: 4 }}>PRIORITAS TAMPIL: #{pg.urutan}</div>
                        </div>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button onClick={() => mulaiUbahPengurus(pg)} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-sukses-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-aksi)", fontWeight: 800, cursor: "pointer" }}>Ubah</button>
                          <button onClick={() => deletePengurus(pg.id, pg.foto)} aria-label={`Hapus pengurus ${pg.nama}`} style={{ minHeight: 44, padding: "0 14px", borderRadius: 8, background: "var(--warna-bahaya-latar)", border: "1px solid var(--warna-garis)", color: "var(--warna-bahaya)", fontWeight: 800, cursor: "pointer" }}>Hapus</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
      <style>{`@keyframes pulse-soft-heroic{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(0.95)}}`}</style>
    </div>
  );
}