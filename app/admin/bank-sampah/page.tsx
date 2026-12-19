"use client";
import { useState, useEffect, useMemo } from "react";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import { aksiPoin } from "@/lib/ecoReward";
import { BerasKampung, GulaKampung, HadiahKampung, KarungSetoran, KartuEktp, KoinSimpul, MinyakKampung, PaketSembako, PulsaKampung, SembakoKampung, TimbanganKampung, UangTunai } from "@/components/ui/IkonCiburial";
import { Recycle, Settings, Trophy } from "@/components/ui/IkonTangan";

// Saldo resmi PER ORANG (anggota_kk.saldo_poin). Saldo KK (saldo_poin)
// hanya turunan yang disinkronkan server tiap operasi poin.
// Semua ubah poin lewat POST /api/admin/poin (sesi admin dicek server);
// CRUD jenis/hadiah lewat shim /api/admin/data seperti pola lama.

interface KK { id: string; kepala_keluarga: string; rt: string }
interface Anggota { id: string; kk_id: string; nama: string; hubungan: string; saldo_poin: number }
interface JenisSampah { id: string; nama: string; kategori: string; poin_per_kg: number; aktif?: boolean | null }
interface Hadiah { id: string; nama: string; kategori: string; poin_dibutuhkan: number; stok: number; aktif?: boolean | null }
interface SaldoKK { kk_id: string; total_poin: number; total_setor_kg: number; keluarga?: { kepala_keluarga: string; rt: string } }
interface Penukaran {
  id: string; kk_id: string; anggota_id?: string | null; hadiah_id?: string | null;
  poin_dipakai: number; status: string; tgl_request: string;
  katalog_hadiah?: { nama: string } | null; keluarga?: { kepala_keluarga: string } | null;
}
interface Setoran {
  id: string; kk_id: string; jenis_sampah_id: string; berat_kg: number;
  poin_didapat: number; dicatat_oleh?: string; tanggal?: string;
  keluarga?: { kepala_keluarga: string } | null;
  jenis_sampah?: { nama: string; kategori: string } | null;
}
interface Riwayat {
  id: string; jumlah: number; jenis: string; sumber: string;
  keterangan: string; created_at: string;
}

const inp: React.CSSProperties = {
  width: "100%", minHeight: 44, padding: "10px 12px", borderRadius: 10,
  border: "1.5px solid rgba(45,90,64,0.25)", fontSize: 14.5, background: "#fafaf8",
  outline: "none", boxSizing: "border-box",
};
const btn: React.CSSProperties = {
  minHeight: 44, padding: "10px 16px", borderRadius: 10, fontSize: 13.5,
  fontWeight: 700, cursor: "pointer", border: "1.5px solid rgba(45,90,64,0.25)",
  background: "transparent", color: "#2d5a40",
};
const btnUtama: React.CSSProperties = { ...btn, background: "#2d5a40", color: "white", border: "none" };
const btnBahaya: React.CSSProperties = { ...btn, background: "rgba(220,53,69,0.08)", color: "#9C3226", border: "1px solid rgba(220,53,69,0.35)" };
const chip = (aktif: boolean): React.CSSProperties => ({
  minHeight: 44, padding: "10px 14px", borderRadius: 22, fontSize: 12.5, fontWeight: 700,
  border: "1.5px solid rgba(45,90,64,0.25)", cursor: "pointer",
  background: aktif ? "#2d5a40" : "transparent", color: aktif ? "white" : "#4a5d4e",
});
const SUMBER_LABEL: Record<string, string> = {
  bank_sampah: "Bank sampah", koreksi_admin: "Koreksi admin", reset_admin: "Reset admin",
  tukar_poin: "Tukar hadiah", refund_tukar: "Pengembalian tukar", posyandu: "Posyandu",
  posyandu_kunjungan: "Posyandu", posyandu_timbangan: "Posyandu", ronda: "Ronda",
  learning_hub: "Ruang Belajar",
};
/** Tanda riwayat lama bisa positif untuk keluar; normalkan untuk tampil. */
function jumlahBertanda(r: Riwayat) {
  const n = Number(r.jumlah) || 0;
  if (r.jenis === "keluar") return -Math.abs(n);
  if (r.jenis === "masuk") return Math.abs(n);
  return n;
}
function penerimaDariCatatan(s: Setoran) {
  const m = /\[anggota:([0-9a-f-]{36})\]/i.exec(String(s.dicatat_oleh ?? ""));
  return m ? m[1] : "";
}
function tgl(v?: string) {
  if (!v) return "—";
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export default function AdminBankSampahPage() {
  const [kkList, setKkList] = useState<KK[]>([]);
  const [anggotaList, setAnggotaList] = useState<Anggota[]>([]);
  const [jenisList, setJenisList] = useState<JenisSampah[]>([]);
  const [hadiahList, setHadiahList] = useState<Hadiah[]>([]);
  const [saldoKK, setSaldoKK] = useState<SaldoKK[]>([]);
  const [penukaran, setPenukaran] = useState<Penukaran[]>([]);
  const [setoran, setSetoran] = useState<Setoran[]>([]);
  const [tab, setTab] = useState<"setor" | "saldo" | "tukar" | "kelola" | "peringkat">("setor");
  const [sibuk, setSibuk] = useState("");
  const [toast, setToast] = useState<{ msg: string; ok: boolean } | null>(null);
  const [cari, setCari] = useState("");

  const [form, setForm] = useState({ kk_id: "", anggota_id: "", jenis_sampah_id: "", berat_kg: "" });
  const [editSetor, setEditSetor] = useState<null | { id: string; kk_id: string; anggota_id: string; jenis_sampah_id: string; berat_kg: string }>(null);
  const [filterTukar, setFilterTukar] = useState<"pending" | "selesai" | "ditolak" | "semua">("pending");
  const [terpilih, setTerpilih] = useState<Anggota | null>(null);
  const [riwayat, setRiwayat] = useState<Riwayat[]>([]);
  const [filterSumber, setFilterSumber] = useState("semua");
  const [koreksi, setKoreksi] = useState({ arah: "tambah", jumlah: "", alasan: "", izinkanMinus: false });
  const [resetAlasan, setResetAlasan] = useState("");
  const [resetMassal, setResetMassal] = useState({ alasan: "", ketik: "" });
  const [formJenis, setFormJenis] = useState({ id: "", nama: "", kategori: "", poin_per_kg: "", aktif: true });
  const [formHadiah, setFormHadiah] = useState({ id: "", nama: "", kategori: "", poin_dibutuhkan: "", stok: "", aktif: true });

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 4500);
  }
  const kkById = useMemo(() => new Map(kkList.map((k) => [k.id, k])), [kkList]);
  const anggotaById = useMemo(() => new Map(anggotaList.map((a) => [a.id, a])), [anggotaList]);
  const anggotaKK = (kkId: string) => anggotaList.filter((a) => a.kk_id === kkId);
  const kepalaKK = (kkId: string) => {
    const rows = anggotaKK(kkId);
    return rows.find((a) => a.hubungan === "kepala") ?? rows[0];
  };
  const jenisAktif = jenisList.filter((j) => j.aktif !== false);
  const hadiahAktif = hadiahList.filter((h) => h.aktif !== false);
  const pending = penukaran.filter((p) => p.status === "pending").length;

  async function fetchAll() {
    if (!isSupabaseReady()) return;
    const [kk, ang, jenis, had, saldo, tukar, setor] = await Promise.all([
      supabase.from("keluarga").select("id,kepala_keluarga,rt").order("kepala_keluarga"),
      supabase.from("anggota_kk").select("id,kk_id,nama,hubungan,saldo_poin").order("nama"),
      supabase.from("jenis_sampah").select("*").order("nama"),
      supabase.from("katalog_hadiah").select("*").order("poin_dibutuhkan"),
      supabase.from("saldo_poin").select("*,keluarga(kepala_keluarga,rt)").order("total_poin", { ascending: false }),
      supabase.from("penukaran_poin").select("*,katalog_hadiah(nama),keluarga(kepala_keluarga)").order("tgl_request", { ascending: false }).limit(500),
      supabase.from("setor_sampah").select("*,keluarga(kepala_keluarga),jenis_sampah(nama,kategori)").order("tanggal", { ascending: false }).limit(200),
    ]);
    const gagal = [kk, ang, jenis, had, saldo, tukar, setor].find((r) => r.error);
    if (kk.data) setKkList(kk.data);
    if (ang.data) {
      setAnggotaList(ang.data);
      setTerpilih((prev) => (prev ? ang.data.find((a: Anggota) => a.id === prev.id) ?? prev : prev));
    }
    if (jenis.data) setJenisList(jenis.data);
    if (had.data) setHadiahList(had.data);
    if (saldo.data) setSaldoKK(saldo.data);
    if (tukar.data) setPenukaran(tukar.data);
    if (setor.data) setSetoran(setor.data);
    if (gagal?.error) showToast(`Sebagian data gagal dimuat: ${gagal.error.message}`, false);
  }
  useEffect(() => { fetchAll(); }, []);

  async function muatRiwayat(anggota: Anggota) {
    setTerpilih(anggota);
    setFilterSumber("semua");
    setKoreksi({ arah: "tambah", jumlah: "", alasan: "", izinkanMinus: false });
    setResetAlasan("");
    const { data, error } = await supabase.from("riwayat_poin")
      .select("id,jumlah,jenis,sumber,keterangan,created_at")
      .eq("anggota_id", anggota.id).order("created_at", { ascending: false }).limit(500);
    if (error) { showToast(`Riwayat gagal dimuat: ${error.message}`, false); setRiwayat([]); return; }
    setRiwayat(data ?? []);
  }

  // ── Setor ──────────────────────────────────────────────────────────
  async function simpanSetor() {
    const berat = Number(form.berat_kg);
    if (!form.kk_id || !form.jenis_sampah_id) return showToast("Pilih warga/KK dan jenis sampah dulu.", false);
    if (!Number.isFinite(berat) || berat <= 0) return showToast("Berat harus lebih dari 0 kg.", false);
    setSibuk("setor");
    const hasil = await aksiPoin({
      aksi: "setor", kkId: form.kk_id,
      anggotaId: form.anggota_id || kepalaKK(form.kk_id)?.id,
      jenisSampahId: form.jenis_sampah_id, beratKg: berat,
    });
    setSibuk("");
    if (!hasil.ok) return showToast(hasil.msg, false); // form dipertahankan
    showToast(hasil.peringatan ? `${hasil.msg} ${hasil.peringatan}` : hasil.msg);
    setForm({ kk_id: "", anggota_id: "", jenis_sampah_id: "", berat_kg: "" });
    fetchAll();
  }

  async function simpanEditSetor(izinkanMinus = false) {
    if (!editSetor) return;
    const berat = Number(editSetor.berat_kg);
    if (!editSetor.jenis_sampah_id || !Number.isFinite(berat) || berat <= 0) {
      return showToast("Jenis sampah wajib dan berat harus lebih dari 0 kg.", false);
    }
    setSibuk("edit-setor");
    // Penerima dikirim: API setor_edit mendukung pindah penerima penuh
    // (poin lama ditarik dari penerima awal, poin baru ke penerima ini).
    const hasil = await aksiPoin({
      aksi: "setor_edit", setorId: editSetor.id, jenisSampahId: editSetor.jenis_sampah_id,
      beratKg: berat, anggotaId: editSetor.anggota_id || undefined, izinkanMinus,
    });
    setSibuk("");
    if (!hasil.ok) {
      if (hasil.kode === "minus" && !izinkanMinus &&
        window.confirm(`${hasil.msg}\n\nTetap lanjutkan? Saldo warga akan menjadi minus.`)) {
        return simpanEditSetor(true);
      }
      return showToast(hasil.msg, false);
    }
    showToast(hasil.msg);
    setEditSetor(null);
    fetchAll();
    if (terpilih) muatRiwayat(terpilih);
  }

  async function hapusSetor(s: Setoran, izinkanMinus = false) {
    if (!izinkanMinus && !window.confirm(
      `Hapus setoran ${s.berat_kg} kg (${s.poin_didapat} poin) milik ${s.keluarga?.kepala_keluarga ?? "warga"}?\nPoinnya ditarik kembali sebagai koreksi tercatat.`)) return;
    setSibuk(`hapus-${s.id}`);
    const hasil = await aksiPoin({
      aksi: "setor_hapus", setorId: s.id,
      anggotaId: penerimaDariCatatan(s) || undefined, izinkanMinus,
    });
    setSibuk("");
    if (!hasil.ok) {
      if (hasil.kode === "minus" && !izinkanMinus &&
        window.confirm(`${hasil.msg}\n\nTetap hapus? Saldo warga akan menjadi minus.`)) {
        return hapusSetor(s, true);
      }
      return showToast(hasil.msg, false);
    }
    showToast(hasil.msg);
    if (editSetor?.id === s.id) setEditSetor(null);
    fetchAll();
  }

  // ── Koreksi & reset ────────────────────────────────────────────────
  async function simpanKoreksi() {
    if (!terpilih) return;
    const n = Number(koreksi.jumlah);
    if (!Number.isInteger(n) || n <= 0) return showToast("Jumlah koreksi harus bilangan bulat lebih dari 0.", false);
    if (!koreksi.alasan.trim()) return showToast("Alasan koreksi wajib diisi.", false);
    const jumlah = koreksi.arah === "kurang" ? -n : n;
    if (!window.confirm(`${jumlah > 0 ? "Tambah" : "Kurangi"} ${n} poin ${terpilih.nama}?\nAlasan: ${koreksi.alasan.trim()}`)) return;
    setSibuk("koreksi");
    const hasil = await aksiPoin({
      aksi: "koreksi", anggotaId: terpilih.id, kkId: terpilih.kk_id,
      jumlah, alasan: koreksi.alasan.trim(), izinkanMinus: koreksi.izinkanMinus,
    });
    setSibuk("");
    if (!hasil.ok) return showToast(hasil.msg, false);
    showToast(hasil.peringatan ? `${hasil.msg} ${hasil.peringatan}` : hasil.msg);
    setKoreksi({ arah: "tambah", jumlah: "", alasan: "", izinkanMinus: false });
    await fetchAll();
    muatRiwayat({ ...terpilih, saldo_poin: hasil.saldoBaru ?? terpilih.saldo_poin });
  }

  async function resetWarga() {
    if (!terpilih) return;
    if (!resetAlasan.trim()) return showToast("Alasan reset wajib diisi.", false);
    if (!window.confirm(`Reset saldo ${terpilih.nama} dari ${terpilih.saldo_poin} menjadi 0 poin?\nAlasan: ${resetAlasan.trim()}`)) return;
    setSibuk("reset");
    const hasil = await aksiPoin({
      aksi: "reset", anggotaId: terpilih.id, kkId: terpilih.kk_id, alasan: resetAlasan.trim(),
    });
    setSibuk("");
    if (!hasil.ok) return showToast(hasil.msg, false);
    showToast(hasil.msg);
    setResetAlasan("");
    await fetchAll();
    muatRiwayat({ ...terpilih, saldo_poin: 0 });
  }

  async function resetSemua() {
    if (!resetMassal.alasan.trim()) return showToast("Alasan reset massal wajib diisi.", false);
    if (resetMassal.ketik !== "RESET SEMUA POIN") return showToast("Ketik persis RESET SEMUA POIN untuk konfirmasi.", false);
    if (!window.confirm("Reset SEMUA saldo poin warga menjadi 0? Tiap warga tercatat transaksi reset.")) return;
    setSibuk("reset-semua");
    const hasil = await aksiPoin({
      aksi: "reset_semua", alasan: resetMassal.alasan.trim(), konfirmasi: resetMassal.ketik,
    });
    setSibuk("");
    showToast(hasil.msg, hasil.ok);
    if (hasil.ok) setResetMassal({ alasan: "", ketik: "" });
    fetchAll();
  }

  // ── Penukaran ──────────────────────────────────────────────────────
  async function prosesTukar(p: Penukaran, setujui: boolean) {
    const namaHadiah = p.katalog_hadiah?.nama ?? "hadiah";
    const namaWarga = (p.anggota_id && anggotaById.get(p.anggota_id)?.nama) || p.keluarga?.kepala_keluarga || "warga";
    if (setujui) {
      const hadiah = hadiahList.find((h) => h.id === p.hadiah_id);
      // Stok sudah dipesan (berkurang 1) sejak permintaan warga masuk,
      // jadi angka stok di katalog adalah stok bebas di luar pesanan ini.
      const stokInfo = hadiah ? `\nStok bebas ${hadiah.nama}: ${hadiah.stok} (unit untuk permintaan ini sudah dipesan).` : "";
      if (!window.confirm(`Setujui penukaran ${namaHadiah} (${p.poin_dipakai} poin) untuk ${namaWarga}?${stokInfo}\nSetelah disetujui, warga mengambil hadiahnya ke pengurus dengan Kartu Warga yang sama.`)) return;
      setSibuk(`tukar-${p.id}`);
      // Stok unit ini sudah direservasi sejak permintaan masuk;
      // persetujuan tidak mengurangi stok lagi.
      const hasil = await aksiPoin({ aksi: "tukar_setujui", penukaranId: p.id });
      setSibuk("");
      showToast(hasil.msg, hasil.ok);
      if (hasil.ok) fetchAll();
      return;
    }
    if (!window.confirm(`Tolak penukaran ${namaHadiah} untuk ${namaWarga}?\n${p.poin_dipakai} poin dikembalikan ke saldo warga dan stok yang dipesan dilepas kembali.`)) return;
    const alasan = window.prompt("Alasan penolakan (boleh kosong):") ?? "";
    setSibuk(`tukar-${p.id}`);
    const hasil = await aksiPoin({ aksi: "tukar_tolak", penukaranId: p.id, alasan: alasan.trim() });
    setSibuk("");
    showToast(hasil.msg, hasil.ok);
    if (hasil.ok) fetchAll();
  }

  // ── CRUD jenis & hadiah (toleran kolom aktif belum ada) ───────────
  async function simpanBaris(tabel: string, payload: Record<string, unknown>, id: string) {
    const jalankan = (p: Record<string, unknown>) =>
      id ? supabase.from(tabel).update(p).eq("id", id) : supabase.from(tabel).insert(p);
    let r = await jalankan(payload);
    if (r.error && "aktif" in payload && /aktif/i.test(r.error.message)) {
      const { aktif: _abaikan, ...tanpaAktif } = payload;
      r = await jalankan(tanpaAktif);
      if (!r.error) showToast("Tersimpan, tetapi kolom aktif belum ada di tabel — status aktif/nonaktif belum berpengaruh.");
    }
    return r;
  }
  async function simpanJenis() {
    const poin = Number(formJenis.poin_per_kg);
    if (!formJenis.nama.trim() || !formJenis.kategori.trim() || !Number.isFinite(poin) || poin < 0) {
      return showToast("Nama, kategori, dan tarif poin/kg (≥ 0) wajib benar.", false);
    }
    setSibuk("jenis");
    const r = await simpanBaris("jenis_sampah", {
      nama: formJenis.nama.trim(), kategori: formJenis.kategori.trim().toLowerCase(),
      poin_per_kg: poin, aktif: formJenis.aktif,
    }, formJenis.id);
    setSibuk("");
    if (r.error) return showToast(`Gagal menyimpan jenis sampah: ${r.error.message}`, false);
    showToast(formJenis.id ? "Jenis sampah diperbarui." : "Jenis sampah ditambahkan.");
    setFormJenis({ id: "", nama: "", kategori: "", poin_per_kg: "", aktif: true });
    fetchAll();
  }
  async function simpanHadiah() {
    const poin = Number(formHadiah.poin_dibutuhkan);
    const stok = Number(formHadiah.stok);
    if (!formHadiah.nama.trim() || !formHadiah.kategori.trim() ||
      !Number.isInteger(poin) || poin <= 0 || !Number.isInteger(stok) || stok < 0) {
      return showToast("Nama, kategori, harga poin (> 0), dan stok (≥ 0) wajib benar.", false);
    }
    setSibuk("hadiah");
    const r = await simpanBaris("katalog_hadiah", {
      nama: formHadiah.nama.trim(), kategori: formHadiah.kategori.trim().toLowerCase(),
      poin_dibutuhkan: poin, stok, aktif: formHadiah.aktif,
    }, formHadiah.id);
    setSibuk("");
    if (r.error) return showToast(`Gagal menyimpan hadiah: ${r.error.message}`, false);
    showToast(formHadiah.id ? "Hadiah diperbarui." : "Hadiah ditambahkan.");
    setFormHadiah({ id: "", nama: "", kategori: "", poin_dibutuhkan: "", stok: "", aktif: true });
    fetchAll();
  }
  async function hapusBaris(tabel: string, id: string, label: string) {
    if (!window.confirm(`Hapus ${label}? Bila sudah dipakai riwayat, penghapusan bisa ditolak — pakai nonaktif saja.`)) return;
    const { error } = await supabase.from(tabel).delete().eq("id", id);
    if (error) return showToast(`Gagal menghapus: ${error.message}. Coba nonaktifkan saja.`, false);
    showToast(`${label} dihapus.`);
    fetchAll();
  }
  async function toggleAktif(tabel: string, id: string, aktifSekarang: boolean | null | undefined) {
    const r = await simpanBaris(tabel, { aktif: aktifSekarang === false }, id);
    if (r.error) return showToast(`Gagal mengubah status: ${r.error.message}`, false);
    fetchAll();
  }

  // ── Tampilan turunan ───────────────────────────────────────────────
  const q = cari.trim().toLowerCase();
  const cocok = (...teks: (string | undefined | null)[]) =>
    !q || teks.some((t) => (t ?? "").toLowerCase().includes(q));
  const saldoOrang = [...anggotaList]
    .sort((a, b) => (b.saldo_poin || 0) - (a.saldo_poin || 0))
    .filter((a) => cocok(a.nama, kkById.get(a.kk_id)?.kepala_keluarga));
  const totalPerKK = useMemo(() => {
    const m = new Map<string, number>();
    anggotaList.forEach((a) => m.set(a.kk_id, (m.get(a.kk_id) ?? 0) + (Number(a.saldo_poin) || 0)));
    return m;
  }, [anggotaList]);
  const tukarTampil = penukaran.filter((p) =>
    (filterTukar === "semua" || p.status === filterTukar) &&
    cocok(p.keluarga?.kepala_keluarga, p.katalog_hadiah?.nama,
      p.anggota_id ? anggotaById.get(p.anggota_id)?.nama : ""));
  const setorTampil = setoran.filter((s) =>
    cocok(s.keluarga?.kepala_keluarga, s.jenis_sampah?.nama)).slice(0, 50);
  const jenisByKat: Record<string, JenisSampah[]> = {};
  jenisAktif.forEach((j) => { (jenisByKat[j.kategori] ??= []).push(j); });
  const sumberAda = [...new Set(riwayat.map((r) => r.sumber))];
  const riwayatTampil = riwayat.filter((r) => filterSumber === "semua" || r.sumber === filterSumber);
  // Saldo berjalan: mundur dari saldo resmi sekarang.
  const berjalan = new Map<string, number>();
  if (terpilih) {
    let sisa = Number(terpilih.saldo_poin) || 0;
    for (const r of riwayat) { berjalan.set(r.id, sisa); sisa -= jumlahBertanda(r); }
  }
  const previewPoin = form.jenis_sampah_id && Number(form.berat_kg) > 0
    ? Math.round(Number(form.berat_kg) * (jenisList.find((j) => j.id === form.jenis_sampah_id)?.poin_per_kg || 0))
    : null;
  const MEDAL = ["1", "2", "3"];
  // Peringkat penabung: urut total kg disetor (bukan saldo poin, yang
  // bisa berasal dari posyandu/ronda/dll). Seri kg -> poin KK lebih besar dulu.
  const peringkatKK = [...saldoKK].sort((a, b) =>
    (Number(b.total_setor_kg) || 0) - (Number(a.total_setor_kg) || 0) ||
    (totalPerKK.get(b.kk_id) ?? b.total_poin) - (totalPerKK.get(a.kk_id) ?? a.total_poin));

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh", fontFamily: "'Segoe UI', system-ui, sans-serif" }}>
      {toast && (
        <div role="status" style={{
          position: "fixed", top: 16, left: "50%", transform: "translateX(-50%)",
          background: toast.ok ? "#2d5a40" : "#9C3226", color: "white", padding: "12px 18px",
          borderRadius: 12, zIndex: 999, fontSize: 14.5, maxWidth: "92vw", textAlign: "center",
          boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
        }}>{toast.msg}</div>
      )}

      <header style={{ background: "#f5f0e8", borderBottom: "1px solid rgba(45,90,64,0.12)", padding: "12px 16px", position: "sticky", top: 0, zIndex: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <a href="/admin" style={{ color: "#4a5d4e", textDecoration: "none", fontSize: 13.5, minHeight: 44, display: "inline-flex", alignItems: "center" }}>← Admin</a>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontWeight: 800, fontSize: 16.5, color: "#1a2e1f", display: "flex", alignItems: "center", gap: 8 }}><KarungSetoran size={28.5} /> Bank Sampah Digital</div>
            <div style={{ fontSize: 11.5, color: "#5f7a63", textTransform: "uppercase", letterSpacing: "0.06em" }}>
              {anggotaList.length} warga · saldo resmi per orang
            </div>
          </div>
        </div>
        <nav style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }} aria-label="Bagian bank sampah">
          {(["setor", "saldo", "tukar", "kelola", "peringkat"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={chip(tab === t)}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
                {{ setor: <KarungSetoran size={21.5} />, saldo: <KartuEktp size={21.5} />, tukar: <HadiahKampung size={21.5} />, kelola: <Settings size={19.5} />, peringkat: <Trophy size={19.5} /> }[t]}
                {{ setor: "Setor", saldo: "Saldo", tukar: `Tukar${pending ? ` (${pending})` : ""}`, kelola: "Kelola", peringkat: "Top" }[t]}
              </span>
            </button>
          ))}
        </nav>
      </header>

      <main style={{ maxWidth: 920, margin: "0 auto", padding: "18px 14px 48px" }}>
        {(tab === "saldo" || tab === "tukar" || tab === "setor") && (
          <input type="search" value={cari} onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nama warga, kepala keluarga, atau hadiah…" aria-label="Cari di bank sampah"
            style={{ ...inp, marginBottom: 14 }} />
        )}

        {tab === "setor" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,320px),1fr))", gap: 16 }}>
              <section className="card-heroic">
                <h3 style={{ margin: "0 0 14px", color: "#1a2e1f", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><TimbanganKampung size={26.5} /> Input Setor Sampah</h3>
                <label className="form-label-heroic">Warga / KK *</label>
                <select value={form.kk_id} style={{ ...inp, marginBottom: 12 }}
                  onChange={(e) => setForm({ ...form, kk_id: e.target.value, anggota_id: kepalaKK(e.target.value)?.id ?? "" })}>
                  <option value="">-- Pilih KK --</option>
                  {kkList.map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt})</option>)}
                </select>
                <label className="form-label-heroic">Poin masuk ke *</label>
                <select value={form.anggota_id} style={{ ...inp, marginBottom: 12 }} disabled={!form.kk_id}
                  onChange={(e) => setForm({ ...form, anggota_id: e.target.value })}>
                  <option value="">{form.kk_id ? "-- Kepala keluarga (bawaan) --" : "-- Pilih KK dulu --"}</option>
                  {anggotaKK(form.kk_id).map((a) => (
                    <option key={a.id} value={a.id}>{a.nama} ({a.hubungan}) · {a.saldo_poin} poin</option>
                  ))}
                </select>
                <label className="form-label-heroic">Jenis Sampah *</label>
                <select value={form.jenis_sampah_id} style={{ ...inp, marginBottom: 12 }}
                  onChange={(e) => setForm({ ...form, jenis_sampah_id: e.target.value })}>
                  <option value="">-- Pilih jenis --</option>
                  {Object.entries(jenisByKat).map(([kat, items]) => (
                    <optgroup key={kat} label={kat.toUpperCase()}>
                      {items.map((j) => <option key={j.id} value={j.id}>{j.nama} ({j.poin_per_kg} poin/kg)</option>)}
                    </optgroup>
                  ))}
                </select>
                <label className="form-label-heroic">Berat (kg) *</label>
                <input type="number" inputMode="decimal" step="0.1" min="0" value={form.berat_kg}
                  onChange={(e) => setForm({ ...form, berat_kg: e.target.value })} placeholder="2.5"
                  style={{ ...inp, marginBottom: 14 }} />
                {previewPoin !== null && (
                  <div style={{ background: "rgba(45,90,64,0.06)", border: "1px solid rgba(45,90,64,0.15)", borderRadius: 12, padding: "10px 14px", marginBottom: 14, textAlign: "center", fontSize: 13.5, color: "#2d5a40" }}>
                    <strong>+{previewPoin} poin</strong> untuk {anggotaById.get(form.anggota_id)?.nama ?? kepalaKK(form.kk_id)?.nama ?? "kepala keluarga"}
                    {previewPoin === 0 && (
                      <div style={{ marginTop: 6, fontSize: 12.5, lineHeight: 1.6 }}>
                        Poin dihitung berat × tarif lalu dibulatkan; hasil di bawah 0,5 poin
                        menjadi 0. Setorannya tetap tercatat — poin baru masuk bila hasil
                        hitungnya mencapai 0,5 poin ke atas.
                      </div>
                    )}
                  </div>
                )}
                <button onClick={simpanSetor} disabled={sibuk === "setor"} style={{ ...btnUtama, width: "100%" }}>
                  {sibuk === "setor" ? "Menyimpan…" : "💾 Catat Setoran"}
                </button>
              </section>

              <section className="card-heroic">
                <h3 style={{ margin: "0 0 14px", color: "#1a2e1f", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><KoinSimpul size={25.5} /> Tabel Poin Sampah</h3>
                {Object.entries(jenisByKat).map(([kat, items]) => (
                  <div key={kat} style={{ marginBottom: 12 }}>
                    <div style={{ fontSize: 11.5, fontWeight: 700, color: "#5f7a63", textTransform: "uppercase", marginBottom: 6 }}>{kat}</div>
                    {items.map((j) => (
                      <div key={j.id} style={{ display: "flex", justifyContent: "space-between", gap: 8, padding: "8px 10px", borderRadius: 8, background: "#fafaf8", marginBottom: 4, fontSize: 13.5 }}>
                        <span>{j.nama}</span><strong style={{ color: "#2d5a40" }}>{j.poin_per_kg} poin/kg</strong>
                      </div>
                    ))}
                  </div>
                ))}
                {jenisAktif.length === 0 && <p style={{ color: "#7a8a7c", fontSize: 13.5 }}>Belum ada jenis sampah aktif. Tambahkan di tab Kelola.</p>}
              </section>
            </div>

            <section className="card-heroic" style={{ marginTop: 16 }}>
              <h3 style={{ margin: "0 0 6px", color: "#1a2e1f", fontSize: 15.5 }}>🧾 Daftar Setoran Terakhir</h3>
              <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#5f7a63" }}>
                Edit/hapus menyesuaikan poin selisihnya sebagai koreksi tercatat. Menampilkan {setorTampil.length} dari {setoran.length} setoran termuat.
              </p>
              {setorTampil.length === 0 && <p style={{ color: "#7a8a7c", fontSize: 13.5 }}>Belum ada setoran yang cocok.</p>}
              {setorTampil.map((s) => {
                const penerima = anggotaById.get(penerimaDariCatatan(s));
                const sedangEdit = editSetor?.id === s.id;
                return (
                  <div key={s.id} style={{ borderTop: "1px solid rgba(45,90,64,0.1)", padding: "12px 2px" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 180 }}>
                        <div style={{ fontWeight: 700, fontSize: 14.5 }}>{s.keluarga?.kepala_keluarga ?? "KK"}</div>
                        <div style={{ fontSize: 12.5, color: "#5f7a63" }}>
                          {tgl(s.tanggal)} · {s.jenis_sampah?.nama ?? "Sampah"} · {s.berat_kg} kg
                          {penerima ? ` · poin ke ${penerima.nama}` : " · poin ke kepala keluarga"}
                        </div>
                      </div>
                      <strong style={{ color: "#2d5a40" }}>+{s.poin_didapat} poin</strong>
                      {Number(s.poin_didapat) === 0 && (
                        <span style={{ fontSize: 11.5, color: "#5f7a63", flexBasis: "100%" }}>
                          0 poin karena berat × tarif di bawah 0,5 poin lalu dibulatkan ke bawah; setoran tetap tercatat.
                        </span>
                      )}
                      <button style={btn} onClick={() => setEditSetor(sedangEdit ? null : {
                        id: s.id, kk_id: s.kk_id,
                        anggota_id: penerimaDariCatatan(s) || kepalaKK(s.kk_id)?.id || "",
                        jenis_sampah_id: s.jenis_sampah_id, berat_kg: String(s.berat_kg),
                      })}>{sedangEdit ? "Tutup" : "✏️ Edit"}</button>
                      <button style={btnBahaya} disabled={sibuk === `hapus-${s.id}`}
                        onClick={() => hapusSetor(s)}>{sibuk === `hapus-${s.id}` ? "Menghapus…" : "🗑️ Hapus"}</button>
                    </div>
                    {sedangEdit && editSetor && (
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: 10, marginTop: 12 }}>
                        <div>
                          <label className="form-label-heroic">Jenis sampah</label>
                          <select style={inp} value={editSetor.jenis_sampah_id}
                            onChange={(e) => setEditSetor({ ...editSetor, jenis_sampah_id: e.target.value })}>
                            {jenisList.map((j) => <option key={j.id} value={j.id}>{j.nama} ({j.poin_per_kg}/kg){j.aktif === false ? " — nonaktif" : ""}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className="form-label-heroic">Berat (kg)</label>
                          <input style={inp} type="number" inputMode="decimal" step="0.1" min="0" value={editSetor.berat_kg}
                            onChange={(e) => setEditSetor({ ...editSetor, berat_kg: e.target.value })} />
                        </div>
                        <div>
                          <label className="form-label-heroic">Penerima poin</label>
                          <select style={inp} value={editSetor.anggota_id}
                            onChange={(e) => setEditSetor({ ...editSetor, anggota_id: e.target.value })}
                            aria-describedby={`penerima-bantu-${s.id}`}>
                            {anggotaKK(s.kk_id).map((a) => <option key={a.id} value={a.id}>{a.nama} ({a.hubungan})</option>)}
                          </select>
                          <p id={`penerima-bantu-${s.id}`} style={{ margin: "6px 0 0", fontSize: 12.5, color: "#5f7a63", lineHeight: 1.5 }}>
                            Penerima boleh diganti: poin lama ditarik dari penerima awal dan
                            poin hasil edit diberikan ke penerima baru, dua-duanya tercatat di riwayat.
                          </p>
                        </div>
                        <div style={{ display: "flex", alignItems: "end", gap: 8 }}>
                          <button style={{ ...btnUtama, flex: 1 }} disabled={sibuk === "edit-setor"} onClick={() => simpanEditSetor()}>
                            {sibuk === "edit-setor" ? "Menyimpan…" : "Simpan perubahan"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          </>
        )}

        {tab === "saldo" && (
          <>
            <section className="card-heroic">
              <h3 style={{ margin: "0 0 6px", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><KartuEktp size={27.5} /> Saldo Poin per Warga</h3>
              <p style={{ margin: "0 0 10px", fontSize: 12.5, color: "#5f7a63" }}>Klik nama untuk riwayat, koreksi manual, dan reset.</p>
              {saldoOrang.length === 0 && <p style={{ color: "#7a8a7c", fontSize: 13.5 }}>Tidak ada warga yang cocok.</p>}
              {saldoOrang.map((a, i) => {
                const kk = kkById.get(a.kk_id);
                const turunan = totalPerKK.get(a.kk_id) ?? 0;
                const barisKK = saldoKK.find((s) => s.kk_id === a.kk_id);
                const selisihKK = barisKK ? turunan - (Number(barisKK.total_poin) || 0) : 0;
                return (
                  <button key={a.id} onClick={() => muatRiwayat(a)} style={{
                    display: "flex", width: "100%", minHeight: 56, alignItems: "center", gap: 12,
                    padding: "10px 8px", background: terpilih?.id === a.id ? "rgba(45,90,64,0.07)" : "transparent",
                    border: "none", borderTop: i ? "1px solid rgba(45,90,64,0.08)" : "none",
                    cursor: "pointer", textAlign: "left", font: "inherit",
                  }}>
                    <span style={{ fontWeight: 800, color: "#2d5a40", width: 34 }}>#{i + 1}</span>
                    <span style={{ flex: 1, minWidth: 140 }}>
                      <span style={{ display: "block", fontWeight: 700, fontSize: 14.5 }}>{a.nama}</span>
                      <span style={{ display: "block", fontSize: 12.5, color: "#5f7a63" }}>
                        {a.hubungan} · KK {kk?.kepala_keluarga ?? "—"} RT {kk?.rt ?? "—"} · total KK {turunan} poin
                        {selisihKK !== 0 ? ` · ⚠️ saldo KK tersimpan selisih ${selisihKK}` : ""}
                      </span>
                    </span>
                    <span style={{ textAlign: "right" }}>
                      <strong style={{ fontSize: 18.5, color: (a.saldo_poin || 0) < 0 ? "#9C3226" : "#2d5a40" }}>{a.saldo_poin || 0}</strong>
                      <span style={{ display: "block", fontSize: 10.5, color: "#5f7a63" }}>POIN</span>
                    </span>
                  </button>
                );
              })}
            </section>

            {terpilih && (
              <section className="card-heroic" style={{ marginTop: 16 }} aria-label={`Detail poin ${terpilih.nama}`}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                  <h3 style={{ margin: 0, fontSize: 16.5 }}>{terpilih.nama} · {terpilih.saldo_poin || 0} poin</h3>
                  <button style={btn} onClick={() => { setTerpilih(null); setRiwayat([]); }}>Tutup</button>
                </div>

                <h4 style={{ margin: "18px 0 8px", fontSize: 14.5 }}>Koreksi poin manual</h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,180px),1fr))", gap: 10 }}>
                  <select style={inp} value={koreksi.arah} aria-label="Arah koreksi"
                    onChange={(e) => setKoreksi({ ...koreksi, arah: e.target.value })}>
                    <option value="tambah">Tambah poin</option>
                    <option value="kurang">Kurangi poin</option>
                  </select>
                  <input style={inp} type="number" inputMode="numeric" min="1" step="1" placeholder="Jumlah poin"
                    value={koreksi.jumlah} onChange={(e) => setKoreksi({ ...koreksi, jumlah: e.target.value })} />
                  <input style={inp} placeholder="Alasan koreksi (wajib)" value={koreksi.alasan}
                    onChange={(e) => setKoreksi({ ...koreksi, alasan: e.target.value })} />
                  <button style={btnUtama} disabled={sibuk === "koreksi"} onClick={simpanKoreksi}>
                    {sibuk === "koreksi" ? "Menyimpan…" : "Simpan koreksi"}
                  </button>
                </div>
                <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, fontSize: 13.5, marginTop: 6 }}>
                  <input type="checkbox" checked={koreksi.izinkanMinus} style={{ width: 20, height: 20 }}
                    onChange={(e) => setKoreksi({ ...koreksi, izinkanMinus: e.target.checked })} />
                  Izinkan saldo menjadi minus (hanya bila memang disengaja)
                </label>

                <h4 style={{ margin: "14px 0 8px", fontSize: 14.5 }}>Reset saldo warga ini</h4>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 10 }}>
                  <input style={inp} placeholder="Alasan reset (wajib)" value={resetAlasan}
                    onChange={(e) => setResetAlasan(e.target.value)} />
                  <button style={btnBahaya} disabled={sibuk === "reset"} onClick={resetWarga}>
                    {sibuk === "reset" ? "Mereset…" : `Reset ke 0 poin`}
                  </button>
                </div>

                <h4 style={{ margin: "20px 0 8px", fontSize: 14.5 }}>Riwayat poin</h4>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 10 }}>
                  <button style={chip(filterSumber === "semua")} onClick={() => setFilterSumber("semua")}>Semua sumber</button>
                  {sumberAda.map((s) => (
                    <button key={s} style={chip(filterSumber === s)} onClick={() => setFilterSumber(s)}>
                      {SUMBER_LABEL[s] ?? s}
                    </button>
                  ))}
                </div>
                {riwayatTampil.length === 0 && <p style={{ color: "#7a8a7c", fontSize: 13.5 }}>Belum ada riwayat untuk saringan ini.</p>}
                {riwayatTampil.map((r) => {
                  const n = jumlahBertanda(r);
                  return (
                    <div key={r.id} style={{ display: "flex", gap: 10, padding: "10px 2px", borderTop: "1px solid rgba(45,90,64,0.08)", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 200 }}>
                        <div style={{ fontSize: 13.5, fontWeight: 600 }}>{r.keterangan || SUMBER_LABEL[r.sumber] || r.sumber}</div>
                        <div style={{ fontSize: 12.5, color: "#5f7a63" }}>{tgl(r.created_at)} · {SUMBER_LABEL[r.sumber] ?? r.sumber}</div>
                      </div>
                      <div style={{ textAlign: "right" }}>
                        <strong style={{ color: n >= 0 ? "#2d5a40" : "#9C3226" }}>{n > 0 ? "+" : ""}{n}</strong>
                        <div style={{ fontSize: 11.5, color: "#5f7a63" }}>saldo {berjalan.get(r.id) ?? "—"}</div>
                      </div>
                    </div>
                  );
                })}
                {riwayat.length >= 500 && <p style={{ fontSize: 12.5, color: "#5f7a63" }}>Hanya 500 riwayat terakhir yang dimuat; saldo berjalan dihitung dari saldo resmi sekarang.</p>}
              </section>
            )}

            <section className="card-heroic" style={{ marginTop: 16, border: "1px solid rgba(220,53,69,0.35)" }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 15.5, color: "#9C3226" }}>⚠️ Reset poin semua warga</h3>
              <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#5f7a63" }}>
                Semua saldo menjadi 0, tiap warga tercatat transaksi reset. Ketik ulang konfirmasinya.
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,220px),1fr))", gap: 10 }}>
                <input style={inp} placeholder="Alasan reset massal (wajib)" value={resetMassal.alasan}
                  onChange={(e) => setResetMassal({ ...resetMassal, alasan: e.target.value })} />
                <input style={inp} placeholder="Ketik: RESET SEMUA POIN" value={resetMassal.ketik}
                  onChange={(e) => setResetMassal({ ...resetMassal, ketik: e.target.value })} />
                <button style={btnBahaya} disabled={sibuk === "reset-semua"} onClick={resetSemua}>
                  {sibuk === "reset-semua" ? "Mereset…" : "Reset semua poin"}
                </button>
              </div>
            </section>
          </>
        )}

        {tab === "tukar" && (
          <>
            <p style={{ margin: "0 0 12px", fontSize: 12.5, color: "#5f7a63", lineHeight: 1.6 }}>
              Permintaan warga langsung memotong poinnya dan memesan stok (stok katalog berkurang 1).
              Setujui bila hadiah siap diserahkan; tolak bila tidak bisa dipenuhi — poin warga dan stok
              yang dipesan dikembalikan. Angka stok pada tiap baris adalah stok bebas di luar pesanan yang menunggu.
            </p>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 14 }}>
              {([["pending", `Menunggu (${pending})`], ["selesai", "Selesai"], ["ditolak", "Ditolak"], ["semua", "Semua"]] as const).map(([v, label]) => (
                <button key={v} style={chip(filterTukar === v)} onClick={() => setFilterTukar(v)}>{label}</button>
              ))}
            </div>
            {tukarTampil.length === 0 && (
              <div className="card-heroic" style={{ color: "#5f7a63", fontSize: 14.5 }}>
                Tidak ada penukaran pada saringan ini.
              </div>
            )}
            {tukarTampil.map((p) => {
              const hadiah = hadiahList.find((h) => h.id === p.hadiah_id);
              const namaWarga = (p.anggota_id && anggotaById.get(p.anggota_id)?.nama) || p.keluarga?.kepala_keluarga || "Warga";
              return (
                <article key={p.id} style={{ background: "white", borderRadius: 14, padding: 16, marginBottom: 10, border: "1px solid rgba(45,90,64,0.12)" }}>
                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <div style={{ flex: 1, minWidth: 190 }}>
                      <div style={{ fontWeight: 700, fontSize: 14.5 }}>{namaWarga}</div>
                      <div style={{ fontSize: 13.5, color: "#4a5d4e" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><HadiahKampung size={20.5} /> {p.katalog_hadiah?.nama ?? "Hadiah"} · {p.poin_dipakai} poin</span>
                        {hadiah ? ` · stok bebas ${hadiah.stok}` : ""}
                      </div>
                      <div style={{ fontSize: 12.5, color: "#7a8a7c" }}>{tgl(p.tgl_request)} · KK {p.keluarga?.kepala_keluarga ?? "—"}</div>
                    </div>
                    <span style={{
                      fontSize: 12.5, fontWeight: 700, padding: "6px 10px", borderRadius: 999,
                      background: p.status === "pending" ? "#F7EEDD" : p.status === "selesai" ? "#d9ead3" : "#F9ECE8",
                      color: p.status === "pending" ? "#7a5b00" : p.status === "selesai" ? "#2d5a40" : "#9C3226",
                    }}>
                      {p.status === "pending" ? "Menunggu" : p.status === "selesai" ? "Selesai" : p.status === "ditolak" ? "Ditolak" : p.status}
                    </span>
                    {p.status === "pending" && (
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button style={btnUtama} disabled={sibuk === `tukar-${p.id}`} onClick={() => prosesTukar(p, true)}>✅ Setujui</button>
                        <button style={btnBahaya} disabled={sibuk === `tukar-${p.id}`} onClick={() => prosesTukar(p, false)}>✕ Tolak</button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </>
        )}

        {tab === "kelola" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,340px),1fr))", gap: 16 }}>
            <section className="card-heroic">
              <h3 style={{ margin: "0 0 12px", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><Recycle size={24.5} /> Jenis Sampah & Tarif</h3>
              <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
                <input style={inp} placeholder="Nama, mis. Botol plastik" value={formJenis.nama}
                  onChange={(e) => setFormJenis({ ...formJenis, nama: e.target.value })} />
                <input style={inp} placeholder="Kategori, mis. plastik" value={formJenis.kategori}
                  onChange={(e) => setFormJenis({ ...formJenis, kategori: e.target.value })} />
                <input style={inp} type="number" inputMode="numeric" min="0" placeholder="Tarif poin per kg"
                  value={formJenis.poin_per_kg} onChange={(e) => setFormJenis({ ...formJenis, poin_per_kg: e.target.value })} />
                <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, fontSize: 13.5 }}>
                  <input type="checkbox" checked={formJenis.aktif} style={{ width: 20, height: 20 }}
                    onChange={(e) => setFormJenis({ ...formJenis, aktif: e.target.checked })} /> Aktif
                </label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button style={{ ...btnUtama, flex: 1 }} disabled={sibuk === "jenis"} onClick={simpanJenis}>
                    {formJenis.id ? "Simpan perubahan" : "Tambah jenis"}
                  </button>
                  {formJenis.id && (
                    <button style={btn} onClick={() => setFormJenis({ id: "", nama: "", kategori: "", poin_per_kg: "", aktif: true })}>Batal</button>
                  )}
                </div>
              </div>
              {jenisList.map((j) => (
                <div key={j.id} style={{ borderTop: "1px solid rgba(45,90,64,0.1)", padding: "10px 2px", opacity: j.aktif === false ? 0.55 : 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{j.nama}{j.aktif === false ? " (nonaktif)" : ""}</div>
                  <div style={{ fontSize: 12.5, color: "#5f7a63", marginBottom: 8 }}>{j.kategori} · {j.poin_per_kg} poin/kg</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={btn} onClick={() => setFormJenis({
                      id: j.id, nama: j.nama, kategori: j.kategori,
                      poin_per_kg: String(j.poin_per_kg), aktif: j.aktif !== false,
                    })}>✏️ Edit</button>
                    <button style={btn} onClick={() => toggleAktif("jenis_sampah", j.id, j.aktif)}>
                      {j.aktif === false ? "Aktifkan" : "Nonaktifkan"}
                    </button>
                    <button style={btnBahaya} onClick={() => hapusBaris("jenis_sampah", j.id, `jenis ${j.nama}`)}>Hapus</button>
                  </div>
                </div>
              ))}
            </section>

            <section className="card-heroic">
              <h3 style={{ margin: "0 0 12px", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><HadiahKampung size={26.5} /> Katalog Hadiah</h3>
              <div style={{ display: "grid", gap: 10, marginBottom: 14 }}>
                <input style={inp} placeholder="Nama hadiah" value={formHadiah.nama}
                  onChange={(e) => setFormHadiah({ ...formHadiah, nama: e.target.value })} />
                <input style={inp} placeholder="Kategori, mis. sembako" value={formHadiah.kategori}
                  onChange={(e) => setFormHadiah({ ...formHadiah, kategori: e.target.value })} />
                <input style={inp} type="number" inputMode="numeric" min="1" placeholder="Harga poin"
                  value={formHadiah.poin_dibutuhkan} onChange={(e) => setFormHadiah({ ...formHadiah, poin_dibutuhkan: e.target.value })} />
                <input style={inp} type="number" inputMode="numeric" min="0" placeholder="Stok"
                  value={formHadiah.stok} onChange={(e) => setFormHadiah({ ...formHadiah, stok: e.target.value })} />
                <label style={{ display: "flex", gap: 10, alignItems: "center", minHeight: 44, fontSize: 13.5 }}>
                  <input type="checkbox" checked={formHadiah.aktif} style={{ width: 20, height: 20 }}
                    onChange={(e) => setFormHadiah({ ...formHadiah, aktif: e.target.checked })} /> Aktif
                </label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button style={{ ...btnUtama, flex: 1 }} disabled={sibuk === "hadiah"} onClick={simpanHadiah}>
                    {formHadiah.id ? "Simpan perubahan" : "Tambah hadiah"}
                  </button>
                  {formHadiah.id && (
                    <button style={btn} onClick={() => setFormHadiah({ id: "", nama: "", kategori: "", poin_dibutuhkan: "", stok: "", aktif: true })}>Batal</button>
                  )}
                </div>
              </div>
              {hadiahList.map((h) => (
                <div key={h.id} style={{ borderTop: "1px solid rgba(45,90,64,0.1)", padding: "10px 2px", opacity: h.aktif === false ? 0.55 : 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 14.5 }}>{h.nama}{h.aktif === false ? " (nonaktif)" : ""}</div>
                  <div style={{ fontSize: 12.5, color: "#5f7a63", marginBottom: 8 }}>
                    {h.kategori} · {h.poin_dibutuhkan} poin · stok {h.stok}{h.stok <= 0 ? " ⚠️ habis" : ""}
                  </div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button style={btn} onClick={() => setFormHadiah({
                      id: h.id, nama: h.nama, kategori: h.kategori,
                      poin_dibutuhkan: String(h.poin_dibutuhkan), stok: String(h.stok), aktif: h.aktif !== false,
                    })}>✏️ Edit</button>
                    <button style={btn} onClick={() => toggleAktif("katalog_hadiah", h.id, h.aktif)}>
                      {h.aktif === false ? "Aktifkan" : "Nonaktifkan"}
                    </button>
                    <button style={btnBahaya} onClick={() => hapusBaris("katalog_hadiah", h.id, `hadiah ${h.nama}`)}>Hapus</button>
                  </div>
                </div>
              ))}
            </section>
          </div>
        )}

        {tab === "peringkat" && (
          <>
            <section className="card-heroic">
              <h3 style={{ margin: "0 0 4px", fontSize: 16.5, display: "flex", alignItems: "center", gap: 8 }}><Trophy size={25.5} /> Peringkat Penabung Sampah (per KK, urut kg)</h3>
              <p style={{ margin: "0 0 14px", color: "#5f7a63", fontSize: 12.5 }}>
                Diurutkan dari total kg sampah yang disetor tiap KK. Poin KK (jumlah saldo semua anggota) hanya keterangan tambahan.
              </p>
              {peringkatKK.slice(0, 10).map((s, i) => (
                <div key={s.kk_id} style={{
                  display: "flex", alignItems: "center", gap: 12, padding: "12px 10px", borderRadius: 12,
                  background: i < 3 ? "rgba(45,90,64,0.05)" : "transparent", marginBottom: 6,
                }}>
                  <div style={{ fontSize: i < 3 ? 22.5 : 15.5, width: 34, textAlign: "center", fontWeight: 800, color: "#5f7a63" }}>
                    {i < 3 ? MEDAL[i] : `#${i + 1}`}
                  </div>
                  <div style={{ flex: 1, minWidth: 140 }}>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>{s.keluarga?.kepala_keluarga ?? kkById.get(s.kk_id)?.kepala_keluarga ?? "KK"}</div>
                    <div style={{ fontSize: 12.5, color: "#5f7a63" }}>RT {s.keluarga?.rt ?? "—"} · {totalPerKK.get(s.kk_id) ?? s.total_poin} poin KK</div>
                  </div>
                  <div style={{ textAlign: "right" }}>
                    <strong style={{ fontSize: 19.5, color: "#2d5a40" }}>{Number(s.total_setor_kg || 0).toFixed(1)}</strong>
                    <div style={{ fontSize: 10.5, color: "#5f7a63" }}>KG DISETOR</div>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 14, padding: "12px 14px", background: "rgba(45,90,64,0.06)", borderRadius: 12, display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13.5, color: "#2d5a40", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 7 }}><KarungSetoran size={22.5} /> Total Sampah Terkelola</span>
                <strong style={{ fontSize: 13.5, color: "#2d5a40" }}>
                  {saldoKK.reduce((a, s) => a + Number(s.total_setor_kg || 0), 0).toFixed(1)} kg
                </strong>
              </div>
            </section>
            <h3 style={{ margin: "18px 0 12px", fontSize: 15.5, display: "flex", alignItems: "center", gap: 8 }}><HadiahKampung size={26.5} /> Katalog Hadiah Aktif</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(min(100%,180px),1fr))", gap: 10 }}>
              {hadiahAktif.map((h) => (
                <div key={h.id} style={{ background: "white", borderRadius: 14, padding: 14, border: "1px solid rgba(45,90,64,0.12)" }}>
                  <div style={{ marginBottom: 6 }}>{/beras/i.test(h.nama) ? <BerasKampung size={34.5} /> : /gula/i.test(h.nama) ? <GulaKampung size={34.5} /> : /minyak/i.test(h.nama) ? <MinyakKampung size={34.5} /> : /paket/i.test(h.nama) ? <PaketSembako size={34.5} /> : h.kategori === "pulsa" ? <PulsaKampung size={34.5} /> : h.kategori === "uang" ? <UangTunai size={34.5} /> : h.kategori === "sembako" ? <SembakoKampung size={34.5} /> : <HadiahKampung size={34.5} />}</div>
                  <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>{h.nama}</div>
                  <div style={{ fontWeight: 900, fontSize: 16.5, color: "#2d5a40" }}>{h.poin_dibutuhkan} <span style={{ fontSize: 11.5, fontWeight: 400 }}>poin</span></div>
                  <div style={{ fontSize: 11.5, color: "#7a8a7c", marginTop: 2 }}>Stok: {h.stok}</div>
                </div>
              ))}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
