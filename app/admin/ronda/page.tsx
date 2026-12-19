"use client";
import { selCsvAman } from "@/lib/angka";
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { useState, useEffect, useRef } from "react";
import "../admin-styles-heroic.css";
import { supabase } from "@/lib/admin-supabase";

// Admin Ronda lengkap (16 Des 2026): regu bergilir, petugas terjadwal
// per malam (hanya mereka yang bisa tap), status izin/sakit/tukar/
// kontribusi uang masuk Transparansi, laporan kejadian, siaran
// keamanan menjelang malam yang diatur admin, rekap bulanan.
// Semua mutasi lewat /api/ronda/admin; baca lewat /api/admin/data.
// Poin Ronda dipause (khusus Bank Sampah) — tidak ada janji poin di sini.

interface Jadwal { id: string; tanggal: string; rt: string; jam_mulai: string; jam_selesai: string; regu_id?: string | null; regu_nama?: string | null; }
interface Absensi { id: string; jadwal_id: string; kk_id: string; nama: string; waktu_tap: string; metode: string; anggota_id?: string | null; telat?: boolean; }
interface Petugas { id: string; jadwal_id: string; anggota_id: string | null; kk_id: string | null; nama: string; regu_nama: string | null; status: string; catatan: string | null; pengganti_nama: string | null; kontribusi_rp: number | null; }
interface Regu { id: string; nama: string; urutan: number; aktif: boolean; }
interface AnggotaRegu { id: string; regu_id: string; anggota_id: string; kk_id: string | null; nama: string; ketua: boolean; }
interface Laporan { id: string; jadwal_id: string; nama: string | null; jenis: string; isi: string; lokasi: string | null; status: string; created_at: string; }

const LABEL_STATUS: Record<string, string> = {
  terjadwal: "Terjadwal", hadir: "Hadir", izin: "Izin", sakit: "Sakit",
  tukar: "Tukar jadwal", kontribusi: "Kontribusi uang", alpa: "Alpa",
};
const LABEL_JENIS: Record<string, string> = {
  keamanan: "Keamanan / orang mencurigakan", lampu_mati: "Lampu jalan mati",
  jalan_rusak: "Jalan / drainase rusak", banjir: "Banjir / genangan",
  hewan_liar: "Hewan liar", kebersihan: "Kebersihan", lainnya: "Lainnya",
};
const NAMA_HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const PESAN_KEAMANAN_BAWAAN = [
  "*Ciburial Eco Digital — Pengingat Keamanan*",
  "",
  "Assalamu'alaikum, menjelang malam jangan lupa amankan rumah masing-masing ya.",
  "{tips}",
  "Petugas ronda malam ini juga berjaga keliling kampung. Bila melihat hal mencurigakan, kabari petugas ronda atau admin.",
].join("\n");

function hariWib(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}
function fmtTgl(tgl: string): string {
  if (!tgl) return "-";
  return new Date(String(tgl).slice(0, 10) + "T00:00:00+07:00")
    .toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });
}
function fmtRp(n: number): string {
  return "Rp" + Math.round(n || 0).toLocaleString("id-ID");
}
const HARI_REGU = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"];
function umurTahun(tglLahir?: string | null): number | null {
  const lahir = String(tglLahir ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lahir)) return null;
  const [y, m, d] = lahir.split("-").map(Number);
  const kini = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  let umur = kini.getFullYear() - y;
  if (kini.getMonth() + 1 < m || (kini.getMonth() + 1 === m && kini.getDate() < d)) umur--;
  return umur;
}
/** Hanya kepala KK dan anak laki-laki di atas 20 tahun yang boleh ronda;
 * kakek-kakek di atas 60 tahun tidak dimasukkan. */
function layakRonda(a: any): boolean {
  const umur = umurTahun(a?.tgl_lahir);
  if (umur !== null && umur > 60) return false;
  const hubungan = String(a?.hubungan ?? "").trim().toLowerCase();
  if (hubungan === "kepala" || hubungan === "kepala_keluarga" || hubungan === "kepala keluarga") return true;
  if (hubungan !== "anak") return false;
  const jk = String(a?.jenis_kelamin ?? "").trim().toLowerCase();
  if (jk !== "l" && jk !== "laki-laki" && jk !== "laki laki") return false;
  const lahir = String(a?.tgl_lahir ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lahir)) return false;
  const kini = new Date(new Date().toLocaleString("en-US", { timeZone: "Asia/Jakarta" }));
  const batas = new Date(Date.UTC(kini.getFullYear() - 20, kini.getMonth(), kini.getDate()))
    .toISOString().slice(0, 10);
  return lahir < batas;
}
function unduhCsv(namaBerkas: string, baris: (string | number)[][]) {
  const esc = (v: string | number) => selCsvAman(v);
  const isi = "\uFEFF" + baris.map((r) => r.map(esc).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = namaBerkas; a.click();
  URL.revokeObjectURL(url);
}

const LS = { fontSize: 11.5, fontWeight: 800 as const, color: "var(--warna-teks-lembut)", letterSpacing: "0.08em", textTransform: "uppercase" as const, display: "block", marginBottom: 6 };
const IS = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1.5px solid var(--warna-garis)", fontSize: 16.5, background: "var(--warna-permukaan)", outline: "none", boxSizing: "border-box" as const, fontFamily: "inherit", color: "var(--warna-teks)", fontWeight: 600, minHeight: 48 };
const BTN = { minHeight: 44, padding: "0 16px", borderRadius: 12, border: "none", background: "var(--warna-aksi)", color: "white", fontSize: 14.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } as const;
const BTN_LEMBUT = { ...BTN, background: "var(--warna-permukaan)", color: "var(--warna-utama)", border: "1.5px solid var(--warna-garis)" } as const;
const BTN_BAHAYA = { ...BTN, background: "var(--warna-bahaya-latar)", color: "var(--warna-bahaya)", border: "1.5px solid var(--warna-garis)" } as const;
const KARTU = { background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 18, padding: 18, boxShadow: "var(--bayangan-kartu)" } as const;

function ChipStatus({ status }: { status: string }) {
  const warna = status === "hadir" ? "var(--warna-sukses)"
    : status === "terjadwal" ? "var(--warna-teks-lembut)"
    : status === "alpa" ? "var(--warna-bahaya)" : "var(--warna-peringatan)";
  const latar = status === "hadir" ? "var(--warna-sukses-latar)"
    : status === "terjadwal" ? "var(--warna-permukaan-lembut)"
    : status === "alpa" ? "var(--warna-bahaya-latar)" : "var(--warna-peringatan-latar)";
  return (
    <span style={{ fontSize: 12.5, fontWeight: 800, color: warna, background: latar, padding: "4px 10px", borderRadius: 99, whiteSpace: "nowrap" }}>
      {LABEL_STATUS[status] ?? status}
    </span>
  );
}

export default function AdminRondaPage() {
  const [jadwal, setJadwal] = useState<Jadwal[]>([]);
  const [absensi, setAbsensi] = useState<Absensi[]>([]);
  const [petugas, setPetugas] = useState<Petugas[]>([]);
  const [regu, setRegu] = useState<Regu[]>([]);
  const [anggotaRegu, setAnggotaRegu] = useState<AnggotaRegu[]>([]);
  const [laporan, setLaporan] = useState<Laporan[]>([]);
  const [kkList, setKkList] = useState<any[]>([]);
  const [anggotaList, setAnggotaList] = useState<any[]>([]);
  const [sqlBelumAda, setSqlBelumAda] = useState(false);
  const [tab, setTab] = useState<"malam" | "regu" | "jadwal" | "pindai" | "laporan" | "keamanan" | "rekap">("malam");
  const [activeJadwal, setActiveJadwal] = useState<string | null>(null);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [sibuk, setSibuk] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [lastScan, setLastScan] = useState<{ nama: string; waktu: string } | null>(null);
  const nfcRef = useRef<any>(null);

  const [cariWarga, setCariWarga] = useState("");
  const [pilihWarga, setPilihWarga] = useState("");
  // Pemilih manual per kartu regu: state sendiri-sendiri, tidak berbagi
  // satu pilihan ke semua hari (bug 17 Des 2026: nama yang sama muncul
  // di semua regu dan terasa hanya satu orang yang bisa diisi).
  const [pilihPerRegu, setPilihPerRegu] = useState<Record<string, { cari: string; pilih: string }>>({});
  const [formJadwal, setFormJadwal] = useState({ tanggal: hariWib(), jam_mulai: "21:00", jam_selesai: "04:00", regu_id: "" });
  const [statusForm, setStatusForm] = useState<Record<string, { status: string; catatan: string; pengganti: string; kontribusi: string }>>({});
  const [bukaStatus, setBukaStatus] = useState<string | null>(null);
  const [formLaporan, setFormLaporan] = useState({ jenis: "keamanan", isi: "", lokasi: "" });
  const [bulanRekap, setBulanRekap] = useState(hariWib().slice(0, 7));
  const [keamanan, setKeamanan] = useState<{ aktif: boolean; hari: number[]; pesan: string }>({ aktif: false, hari: [1, 2, 3, 4, 5, 6, 0], pesan: PESAN_KEAMANAN_BAWAAN });
  const [konfirmasiKeamanan, setKonfirmasiKeamanan] = useState("");
  const [logKeamanan, setLogKeamanan] = useState<any[]>([]);

  function showToast(msg: string, ok = true) {
    setToast({ msg, ok });
    setTimeout(() => setToast({ msg: "", ok: true }), 5000);
  }

  async function fetchAll() {
    const enamBulanLalu = new Date(Date.now() - 183 * 24 * 3600_000).toISOString().slice(0, 10);
    const [j, a, kk, ang, rg, arg, pt, lp, pg, lg] = await Promise.all([
      supabase.from("jadwal_ronda").select("*").gte("tanggal", enamBulanLalu).order("tanggal", { ascending: true }).limit(400),
      supabase.from("absensi_ronda").select("*").order("waktu_tap", { ascending: false }).limit(2000),
      supabase.from("keluarga").select("id,kepala_keluarga,rt,no_wa").order("kepala_keluarga").limit(2000),
      supabase.from("anggota_kk").select("id,kk_id,nama,hubungan,jenis_kelamin,tgl_lahir,no_wa").order("nama").limit(2000),
      supabase.from("regu_ronda").select("*").order("urutan").order("nama"),
      supabase.from("anggota_regu_ronda").select("*").order("nama").limit(2000),
      supabase.from("petugas_ronda").select("*").order("created_at", { ascending: false }).limit(2000),
      supabase.from("laporan_ronda").select("*").order("created_at", { ascending: false }).limit(500),
      supabase.from("pengaturan_ronda").select("*").eq("id", 1).maybeSingle(),
      supabase.from("siaran_keamanan_log").select("*").order("created_at", { ascending: false }).limit(20),
    ]);
    if (j.data) setJadwal(j.data as Jadwal[]);
    if (a.data) setAbsensi(a.data as Absensi[]);
    if (kk.data) setKkList(kk.data);
    if (ang.data) setAnggotaList(ang.data);
    setSqlBelumAda(Boolean(rg.error || pt.error));
    if (rg.data) setRegu(rg.data as Regu[]);
    if (arg.data) setAnggotaRegu(arg.data as AnggotaRegu[]);
    if (pt.data) setPetugas(pt.data as Petugas[]);
    if (lp.data) setLaporan(lp.data as Laporan[]);
    if (lg.data) setLogKeamanan(lg.data);
    if (pg.data) {
      setKeamanan({
        aktif: !!pg.data.siaran_keamanan_aktif,
        hari: String(pg.data.siaran_keamanan_hari ?? "").split(",").map((h: string) => Number(h)).filter((h: number) => h >= 0 && h <= 6),
        pesan: pg.data.siaran_keamanan_pesan || PESAN_KEAMANAN_BAWAAN,
      });
    }
    if (j.data && !activeJadwal) {
      const hariIni = hariWib();
      const kemarin = new Date(Date.now() - 24 * 3600_000);
      const tglKemarin = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(kemarin);
      const jamWib = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jakarta", hour: "2-digit", hour12: false }).format(new Date()));
      const daftar = j.data as Jadwal[];
      const malamIni = daftar.find((x) => x.tanggal === hariIni)
        ?? (jamWib < 6 ? daftar.find((x) => x.tanggal === tglKemarin) : undefined)
        ?? daftar.find((x) => x.tanggal > hariIni)
        ?? daftar[daftar.length - 1];
      if (malamIni) setActiveJadwal(malamIni.id);
    }
  }
  useEffect(() => { fetchAll(); }, []);

  async function aksiRonda(body: Record<string, unknown>, muatUlang = true): Promise<boolean> {
    setSibuk(true);
    try {
      const res = await fetch("/api/ronda/admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) { showToast(data.error || "Gagal memproses.", false); return false; }
      showToast(data.msg || "Berhasil.");
      if (muatUlang) await fetchAll();
      return true;
    } catch {
      showToast("Gagal menghubungi server.", false);
      return false;
    } finally { setSibuk(false); }
  }

  const rtPerKk = new Map(kkList.map((k) => [k.id, k.rt]));
  const wargaLayak = anggotaList.filter(layakRonda);
  const wargaTersaring = wargaLayak
    .filter((a) => !cariWarga || a.nama.toLowerCase().includes(cariWarga.toLowerCase()))
    .slice(0, 200);
  const labelWarga = (a: any) => {
    const peran = String(a.hubungan ?? "").toLowerCase().startsWith("kepala")
      ? `kepala KK${umurTahun(a.tgl_lahir) !== null ? ` ${umurTahun(a.tgl_lahir)} th` : ""}`
      : `anak laki-laki${umurTahun(a.tgl_lahir) !== null ? ` ${umurTahun(a.tgl_lahir)} th` : ""}`;
    return `${a.nama}${rtPerKk.get(a.kk_id) ? ` · RT ${rtPerKk.get(a.kk_id)}` : ""} · ${peran}${a.no_wa ? "" : " · belum ada WA"}`;
  };

  const jadwalAktif = jadwal.find((j) => j.id === activeJadwal) ?? null;
  const petugasAktif = petugas.filter((p) => p.jadwal_id === activeJadwal)
    .sort((a, b) => a.nama.localeCompare(b.nama));
  const absensiAktif = absensi.filter((a) => a.jadwal_id === activeJadwal);
  const laporanAktif = laporan.filter((l) => l.jadwal_id === activeJadwal);

  function formStatus(p: Petugas) {
    return statusForm[p.id] ?? { status: p.status, catatan: p.catatan ?? "", pengganti: "", kontribusi: p.kontribusi_rp ? String(p.kontribusi_rp) : "" };
  }

  async function simpanStatus(p: Petugas) {
    const f = formStatus(p);
    const ok = await aksiRonda({
      aksi: "ubah_status_petugas", id: p.id, status: f.status, catatan: f.catatan,
      pengganti_anggota_id: f.pengganti || undefined,
      kontribusi_rp: f.kontribusi ? Number(f.kontribusi) : undefined,
    });
    if (ok) setBukaStatus(null);
  }

  async function catatManual(anggotaId: string) {
    if (!activeJadwal) return showToast("Pilih jadwal dulu.", false);
    if (!anggotaId) return showToast("Pilih warga dulu.", false);
    setSibuk(true);
    try {
      const res = await fetch("/api/ronda/absensi-admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jadwal_id: activeJadwal, anggota_id: anggotaId }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(data.error || "Gagal mencatat absensi.", false);
      showToast(data.msg);
      await fetchAll();
    } catch { showToast("Gagal menghubungi server absensi.", false); }
    finally { setSibuk(false); }
  }

  async function hapusAbsensi(id: string, nama: string) {
    if (!confirm(`Hapus absen ${nama}? Status petugasnya kembali terjadwal.`)) return;
    setSibuk(true);
    try {
      const res = await fetch("/api/ronda/absensi-admin", {
        method: "DELETE", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(data.error || "Gagal menghapus absensi.", false);
      showToast(data.msg);
      await fetchAll();
    } catch { showToast("Gagal menghubungi server absensi.", false); }
    finally { setSibuk(false); }
  }

  async function absensiNfc(nfcId: string) {
    if (!activeJadwal) return showToast("Pilih jadwal dulu.", false);
    try {
      const res = await fetch("/api/ronda/absensi", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: nfcId, jadwal_id: activeJadwal }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) return showToast(data.error || "Kartu ditolak.", false);
      setLastScan({ nama: data.nama, waktu: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }) });
      showToast(`${data.nama} tercatat hadir${data.telat ? " (telat)" : ""}.`);
      await fetchAll();
    } catch { showToast("Gagal menghubungi server absensi.", false); }
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Browser ini belum mendukung NFC. Gunakan Chrome Android.", false);
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      ndef.addEventListener("reading", ({ serialNumber }: any) => {
        absensiNfc(serialNumber.replace(/:/g, "").toUpperCase());
      });
    } catch { showToast("Gagal mengaktifkan NFC.", false); }
  }
  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch {}
    setScanning(false);
  }

  async function generateJadwal(days: number) {
    setSibuk(true);
    try {
      const res = await fetch("/api/ronda/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days }),
      });
      const data = await res.json().catch(() => ({}));
      showToast(data.message || (data.success ? "Jadwal dibuat." : "Gagal membuat jadwal."), !!data.success);
      await fetchAll();
    } catch { showToast("Gagal menghubungi server.", false); }
    finally { setSibuk(false); }
  }

  const pilihWargaEl = (
    <div>
      <label style={LS}>Cari warga ronda ({wargaLayak.length} layak)</label>
      <input value={cariWarga} onChange={(e) => setCariWarga(e.target.value)} placeholder="Ketik nama kepala KK / anak laki-laki…" style={{ ...IS, marginBottom: 8 }} />
      <select value={pilihWarga} onChange={(e) => setPilihWarga(e.target.value)} style={IS}>
        <option value="">— Pilih warga ronda —</option>
        {wargaTersaring.map((a) => <option key={a.id} value={a.id}>{labelWarga(a)}</option>)}
      </select>
      <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 6, lineHeight: 1.5 }}>
        Hanya kepala KK dan anak laki-laki di atas 20 tahun, kakek-kakek di atas 60 tahun tidak dimasukkan. Anak yang tanggal lahir/jenis kelaminnya belum ada di data warga tidak tampil.
      </div>
    </div>
  );

  // Warga layak yang belum masuk regu mana pun — hanya mereka yang
  // tampil di pemilih manual tiap regu, supaya satu orang tidak bisa
  // diisi ke semua hari dan semua yang layak tetap bisa dipilih.
  const sudahDiRegu = new Set(anggotaRegu.map((a) => a.anggota_id));
  const wargaBelumRegu = wargaLayak.filter((a) => !sudahDiRegu.has(a.id));
  const pilihWargaReguEl = (r: Regu) => {
    const st = pilihPerRegu[r.id] ?? { cari: "", pilih: "" };
    const ubah = (patch: Partial<{ cari: string; pilih: string }>) =>
      setPilihPerRegu((prev) => ({ ...prev, [r.id]: { ...st, ...patch } }));
    const opsi = wargaBelumRegu
      .filter((a) => !st.cari || a.nama.toLowerCase().includes(st.cari.toLowerCase()))
      .slice(0, 200);
    return (
      <div>
        <label style={LS}>Tambah manual ke {r.nama} ({wargaBelumRegu.length} layak belum masuk regu)</label>
        <input value={st.cari} onChange={(e) => ubah({ cari: e.target.value })} placeholder="Ketik nama kepala KK / anak laki-laki…" style={{ ...IS, marginBottom: 8 }} />
        <select value={st.pilih} onChange={(e) => ubah({ pilih: e.target.value })} style={IS}>
          <option value="">— Pilih warga ronda —</option>
          {opsi.map((a) => <option key={a.id} value={a.id}>{labelWarga(a)}</option>)}
        </select>
        <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 6, lineHeight: 1.5 }}>
          {wargaBelumRegu.length === 0
            ? "Semua warga layak sudah masuk regu. Keluarkan dulu dari regunya bila mau dipindah hari."
            : "Hanya kepala KK dan anak laki-laki di atas 20 tahun yang belum masuk regu mana pun; kakek-kakek di atas 60 tahun tidak dimasukkan."}
        </div>
        <button disabled={sibuk || !st.pilih} style={{ ...BTN, marginTop: 12 }}
          onClick={async () => {
            if (await aksiRonda({ aksi: "tambah_anggota_regu", regu_id: r.id, anggota_id: st.pilih })) ubah({ pilih: "", cari: "" });
          }}>
          Tambah ke {r.nama}
        </button>
      </div>
    );
  };

  const pilihJadwalEl = (
    <div>
      <label style={LS}>Jadwal ronda</label>
      <select value={activeJadwal ?? ""} onChange={(e) => setActiveJadwal(e.target.value)} style={IS}>
        <option value="">— Pilih jadwal —</option>
        {[...jadwal].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).map((j) => (
          <option key={j.id} value={j.id}>
            {fmtTgl(j.tanggal)}{j.regu_nama ? ` · ${j.regu_nama}` : ""} · {String(j.jam_mulai).slice(0, 5)}–{String(j.jam_selesai).slice(0, 5)}
          </option>
        ))}
      </select>
    </div>
  );

  const hitungStatus = (daftar: Petugas[]) => ({
    terjadwal: daftar.filter((p) => p.status === "terjadwal").length,
    hadir: daftar.filter((p) => p.status === "hadir").length,
    izinSakit: daftar.filter((p) => p.status === "izin" || p.status === "sakit").length,
    tukar: daftar.filter((p) => p.status === "tukar").length,
    kontribusi: daftar.filter((p) => p.status === "kontribusi"),
  });
  const ringkasAktif = hitungStatus(petugasAktif);

  return (
    <div className="admin-page" style={{ minHeight: "100vh", background: "var(--warna-latar)", color: "var(--warna-teks)" }}>
      {toast.msg && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "var(--warna-utama-pekat)" : "var(--warna-bahaya)", color: "white", padding: "12px 24px", borderRadius: 99, zIndex: 999, fontSize: 14.5, fontWeight: 700, boxShadow: "0 10px 25px rgba(23,61,41,0.3)", width: "max-content", maxWidth: "calc(100vw - 32px)", textAlign: "center", lineHeight: 1.45 }}>
          {toast.msg}
        </div>
      )}

      <header style={{ background: "var(--warna-utama-pekat)", color: "#FFFDF8", padding: "22px 20px 44px", borderBottomLeftRadius: 24, borderBottomRightRadius: 24, marginBottom: -28 }}>
        <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.14em", color: "var(--warna-aksi-terang)", marginBottom: 6 }}>ADMIN RONDA · CIBURIAL ECO DIGITAL</div>
        <h1 style={{ margin: "0 0 6px", fontSize: 26.5, fontWeight: 800 }}>Ronda</h1>
        <p style={{ margin: 0, color: "rgba(255,253,248,0.85)", fontSize: 14.5, maxWidth: 560, lineHeight: 1.55 }}>
          Regu Senin–Minggu, petugas terjadwal per malam, izin/tukar/kontribusi, laporan kejadian, dan siaran keamanan. Poin Ronda sedang dipause, khusus Bank Sampah.
        </p>
      </header>

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "0 16px 48px", position: "relative", zIndex: 10 }}>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "4px 2px 16px", scrollbarWidth: "none", position: "sticky", top: 0, zIndex: 20, background: "var(--warna-latar)" }}>
          {([
            ["malam", "Malam Ini"], ["regu", "Regu"], ["jadwal", "Jadwal"],
            ["pindai", "Pindai & Manual"], ["laporan", "Laporan Kejadian"],
            ["keamanan", "Siaran Keamanan"], ["rekap", "Rekap Bulanan"],
          ] as const).map(([t, label]) => (
            <button key={t} onClick={() => setTab(t)} className="btn-heroic"
              style={tab === t ? { background: "var(--warna-aksi)", color: "white", borderColor: "var(--warna-aksi)" } : {}}>
              {label}
              {t === "laporan" && laporan.filter((l) => l.status === "baru").length > 0 && (
                <span style={{ background: "var(--warna-bahaya)", color: "white", borderRadius: "50%", width: 20, height: 20, fontSize: 11.5, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 800, marginLeft: 6 }}>
                  {laporan.filter((l) => l.status === "baru").length}
                </span>
              )}
            </button>
          ))}
        </div>

        {sqlBelumAda && (
          <div style={{ background: "var(--warna-peringatan-latar)", border: "1px solid var(--warna-garis)", borderRadius: 16, padding: "14px 16px", marginBottom: 16, fontSize: 14.5, lineHeight: 1.6 }}>
            <strong>Penyimpanan Ronda lengkap belum siap.</strong> Hubungi Admin Utama agar regu, petugas terjadwal, laporan, dan siaran keamanan aktif. Sampai itu, tap e-KTP masih diterima tanpa daftar petugas.
          </div>
        )}

        {/* ── MALAM INI ── */}
        {tab === "malam" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={KARTU}>
              {pilihJadwalEl}
              {jadwalAktif && (
                <div style={{ marginTop: 14, fontSize: 14.5, lineHeight: 1.65 }}>
                  <strong>{jadwalAktif.regu_nama ?? "Regu belum diatur"}</strong> · {fmtTgl(jadwalAktif.tanggal)} pukul {String(jadwalAktif.jam_mulai).slice(0, 5)}–{String(jadwalAktif.jam_selesai).slice(0, 5)} WIB.
                  <br />
                  Petugas {petugasAktif.length} orang: {ringkasAktif.hadir} hadir, {ringkasAktif.terjadwal} belum absen
                  {ringkasAktif.izinSakit > 0 && `, ${ringkasAktif.izinSakit} izin/sakit`}
                  {ringkasAktif.tukar > 0 && `, ${ringkasAktif.tukar} tukar jadwal`}
                  {ringkasAktif.kontribusi.length > 0 && `, kontribusi ${fmtRp(ringkasAktif.kontribusi.reduce((t, p) => t + (p.kontribusi_rp ?? 0), 0))}`}.
                </div>
              )}
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                <button disabled={sibuk || !activeJadwal} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "kirim_pengingat", jadwal_id: activeJadwal })}>
                  Kirim pengingat WA ke petugas
                </button>
                <button disabled={sibuk || !activeJadwal} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "kirim_ringkasan", jadwal_id: activeJadwal })}>
                  Kirim ringkasan ke ketua regu
                </button>
                <button disabled={sibuk} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "terapkan_regu_mendatang" })}>
                  Isi regu harian jadwal mendatang
                </button>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6, margin: "12px 0 0" }}>
                Pengingat WA hanya ke petugas terjadwal malam itu, bukan semua warga. Pengingat tugas otomatis pagi hari-H, susulan belum hadir pukul 21.30, ringkasan pagi ke ketua regu.
              </p>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Petugas malam ini</h3>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                Hanya nama di daftar ini yang bisa tap e-KTP. Berhalangan bisa dicatat izin, sakit, tukar jadwal dengan pengganti, atau kontribusi uang yang masuk Transparansi.
              </p>
              {petugasAktif.length === 0 ? (
                <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                  Belum ada petugas untuk jadwal ini. Isi regu di tab Regu, lalu terapkan regu harinya, atau tambah petugas manual di bawah.
                </p>
              ) : petugasAktif.map((p) => {
                const f = formStatus(p);
                const terbuka = bukaStatus === p.id;
                return (
                  <div key={p.id} style={{ borderTop: "1px solid var(--warna-garis)", padding: "12px 0" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 160 }}>
                        <div style={{ fontWeight: 800, fontSize: 15.5 }}>{p.nama}</div>
                        <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", lineHeight: 1.5 }}>
                          {p.regu_nama ?? ""}
                          {p.status === "tukar" && p.pengganti_nama ? ` · diganti ${p.pengganti_nama}` : ""}
                          {p.status === "kontribusi" && p.kontribusi_rp ? ` · ${fmtRp(p.kontribusi_rp)}` : ""}
                          {p.catatan ? ` · ${p.catatan}` : ""}
                        </div>
                      </div>
                      <ChipStatus status={p.status} />
                      <button style={BTN_LEMBUT} onClick={() => setBukaStatus(terbuka ? null : p.id)}>
                        {terbuka ? "Tutup" : "Ubah status"}
                      </button>
                    </div>
                    {terbuka && (
                      <div style={{ marginTop: 12, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(220px,100%),1fr))", gap: 12 }}>
                        <div>
                          <label style={LS}>Status</label>
                          <select value={f.status} style={IS}
                            onChange={(e) => setStatusForm({ ...statusForm, [p.id]: { ...f, status: e.target.value } })}>
                            <option value="terjadwal">Terjadwal (belum absen)</option>
                            <option value="hadir">Hadir</option>
                            <option value="izin">Izin</option>
                            <option value="sakit">Sakit</option>
                            <option value="tukar">Tukar jadwal</option>
                            <option value="kontribusi">Kontribusi uang</option>
                            <option value="alpa">Alpa</option>
                          </select>
                        </div>
                        {f.status === "tukar" && (
                          <div>
                            <label style={LS}>Pengganti (bisa tap malam itu)</label>
                            <select value={f.pengganti} style={IS}
                              onChange={(e) => setStatusForm({ ...statusForm, [p.id]: { ...f, pengganti: e.target.value } })}>
                              <option value="">— Pilih pengganti —</option>
                              {wargaLayak.filter((a) => a.id !== p.anggota_id).slice(0, 300).map((a) => (
                                <option key={a.id} value={a.id}>{labelWarga(a)}</option>
                              ))}
                            </select>
                          </div>
                        )}
                        {f.status === "kontribusi" && (
                          <div>
                            <label style={LS}>Nominal kontribusi (Rp)</label>
                            <input type="number" min={1000} step={1000} value={f.kontribusi} style={IS}
                              placeholder="Contoh: 10000"
                              onChange={(e) => setStatusForm({ ...statusForm, [p.id]: { ...f, kontribusi: e.target.value } })} />
                            <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 6, lineHeight: 1.5 }}>
                              Tercatat masuk buku kas Transparansi sebagai Kontribusi Ronda.
                            </div>
                          </div>
                        )}
                        <div>
                          <label style={LS}>Catatan</label>
                          <input value={f.catatan} style={IS} placeholder="Boleh kosong"
                            onChange={(e) => setStatusForm({ ...statusForm, [p.id]: { ...f, catatan: e.target.value } })} />
                        </div>
                        <div style={{ display: "flex", gap: 8, alignItems: "end", flexWrap: "wrap" }}>
                          <button disabled={sibuk} style={BTN} onClick={() => simpanStatus(p)}>Simpan status</button>
                          <button disabled={sibuk} style={BTN_BAHAYA}
                            onClick={() => { if (confirm(`Lepas ${p.nama} dari petugas malam itu?`)) aksiRonda({ aksi: "hapus_petugas", id: p.id }); }}>
                            Lepas petugas
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              <div style={{ borderTop: "1px solid var(--warna-garis)", paddingTop: 16, marginTop: 8 }}>
                <h4 style={{ margin: "0 0 10px", fontSize: 15.5 }}>Tambah petugas manual</h4>
                {pilihWargaEl}
                <button disabled={sibuk || !pilihWarga || !activeJadwal} style={{ ...BTN, marginTop: 12 }}
                  onClick={async () => {
                    if (await aksiRonda({ aksi: "tambah_petugas", jadwal_id: activeJadwal, anggota_id: pilihWarga })) setPilihWarga("");
                  }}>
                  Jadikan petugas malam itu
                </button>
              </div>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Sudah absen ({absensiAktif.length})</h3>
              {absensiAktif.length === 0 ? (
                <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada yang absen untuk jadwal ini.</p>
              ) : absensiAktif.map((a) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 160 }}>
                    <div style={{ fontWeight: 800 }}>{a.nama}</div>
                    <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)" }}>
                      {a.metode === "nfc" ? "e-KTP" : "Manual admin"} · {new Date(a.waktu_tap).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" })} WIB{a.telat ? " · telat" : ""}
                    </div>
                  </div>
                  <button disabled={sibuk} style={BTN_BAHAYA} onClick={() => hapusAbsensi(a.id, a.nama)}>Hapus absen</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── REGU ── */}
        {tab === "regu" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Regu Senin–Minggu</h3>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                Tujuh regu mengikuti hari: Senin malam Regu Senin, Selasa malam Regu Selasa, dan seterusnya sampai Minggu. Isinya hanya kepala KK dan anak laki-laki di atas 20 tahun, kakek-kakek di atas 60 tahun tidak dimasukkan ({wargaLayak.length} warga layak dari data warga). Generate otomatis menyusun ulang semuanya ke tujuh regu, tidak ada yang kelewat, jumlah tiap regu seimbang dan tiap regu campuran anak muda dan orang tua. Atau buat regunya saja lalu isi manual per regu di bawah. Ketua regu menerima ringkasan pagi lewat WA pribadi.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button disabled={sibuk} style={BTN}
                  onClick={() => aksiRonda({ aksi: "generate_regu_harian", isi_otomatis: true })}>
                  Generate regu Senin–Minggu + isi otomatis
                </button>
                <button disabled={sibuk} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "generate_regu_harian", isi_otomatis: false })}>
                  Buat regu Senin–Minggu, isi manual
                </button>
                <button disabled={sibuk} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "terapkan_regu_mendatang" })}>
                  Terapkan ke jadwal mendatang
                </button>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6, margin: "12px 0 0" }}>
                Generate juga mengeluarkan anggota regu lama yang tidak layak (istri, anak 20 tahun ke bawah, dan sebagainya) atau dobel di dua regu. Petugas malam yang sudah terjadwal tidak berubah.
              </p>
              {wargaLayak.length < 14 && (
                <p style={{ fontSize: 13.5, color: "var(--warna-peringatan)", lineHeight: 1.6, margin: "10px 0 0", fontWeight: 700 }}>
                  Baru {wargaLayak.length} warga layak ronda di data warga, jadi generate membaginya rata ke tujuh regu
                  ({HARI_REGU.map((_, i) => Math.floor(wargaLayak.length / 7) + (i < wargaLayak.length % 7 ? 1 : 0)).join("-")} orang per regu Senin–Minggu).
                  Lengkapi data warga (kepala KK dan anak laki-laki di atas 20 tahun beserta tanggal lahirnya) di admin Warga, lalu generate lagi supaya tiap regu lebih ramai.
                </p>
              )}
            </div>

            {regu.length === 0 && (
              <div style={KARTU}><p style={{ margin: 0, fontSize: 14.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>Belum ada regu. Tekan Generate regu Senin–Minggu di atas, isi otomatis atau manual.</p></div>
            )}
            {[...regu].sort((a, b) => {
              const ia = HARI_REGU.findIndex((h) => a.nama.toLowerCase().includes(h.toLowerCase()));
              const ib = HARI_REGU.findIndex((h) => b.nama.toLowerCase().includes(h.toLowerCase()));
              return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.urutan - b.urutan;
            }).map((r) => {
              const anggota = anggotaRegu.filter((a) => a.regu_id === r.id);
              return (
                <div key={r.id} style={KARTU}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
                    <h3 style={{ margin: 0, fontSize: 17.5, flex: 1 }}>{r.nama} <span style={{ color: "var(--warna-teks-lembut)", fontSize: 13.5, fontWeight: 600 }}>({anggota.length} orang)</span></h3>
                    <button disabled={sibuk} style={BTN_LEMBUT}
                      onClick={() => aksiRonda({ aksi: "ubah_regu", id: r.id, aktif: !r.aktif })}>
                      {r.aktif ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button disabled={sibuk} style={BTN_BAHAYA}
                      onClick={() => { if (confirm(`Hapus ${r.nama}? Petugas malam yang sudah terjadwal tidak berubah.`)) aksiRonda({ aksi: "hapus_regu", id: r.id }); }}>
                      Hapus regu
                    </button>
                  </div>
                  {!r.aktif && <p style={{ fontSize: 13.5, color: "var(--warna-peringatan)", margin: "0 0 10px" }}>Regu nonaktif, tidak ikut giliran jadwal baru.</p>}
                  {anggota.length === 0 ? (
                    <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada anggota.</p>
                  ) : anggota.map((a) => (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: 160, fontWeight: 700 }}>
                        {a.nama}{a.ketua && <span style={{ color: "var(--warna-aksi)", fontSize: 13, fontWeight: 800 }}> · Ketua regu</span>}
                      </div>
                      {!a.ketua && (
                        <button disabled={sibuk} style={BTN_LEMBUT}
                          onClick={() => aksiRonda({ aksi: "jadikan_ketua", id: a.id })}>
                          Jadikan ketua
                        </button>
                      )}
                      <button disabled={sibuk} style={BTN_BAHAYA}
                        onClick={() => aksiRonda({ aksi: "hapus_anggota_regu", id: a.id })}>
                        Keluarkan
                      </button>
                    </div>
                  ))}
                  <div style={{ borderTop: "1px solid var(--warna-garis)", paddingTop: 14, marginTop: 6 }}>
                    {pilihWargaReguEl(r)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── JADWAL ── */}
        {tab === "jadwal" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ margin: "0 0 14px", fontSize: 18.5 }}>Buat jadwal ronda</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(200px,100%),1fr))", gap: 12 }}>
                <div>
                  <label style={LS}>Tanggal</label>
                  <input type="date" value={formJadwal.tanggal} style={IS}
                    onChange={(e) => setFormJadwal({ ...formJadwal, tanggal: e.target.value })} />
                </div>
                <div>
                  <label style={LS}>Jam mulai</label>
                  <input type="time" value={formJadwal.jam_mulai} style={IS}
                    onChange={(e) => setFormJadwal({ ...formJadwal, jam_mulai: e.target.value })} />
                </div>
                <div>
                  <label style={LS}>Jam selesai</label>
                  <input type="time" value={formJadwal.jam_selesai} style={IS}
                    onChange={(e) => setFormJadwal({ ...formJadwal, jam_selesai: e.target.value })} />
                </div>
                <div>
                  <label style={LS}>Regu (kosong = regu hari itu)</label>
                  <select value={formJadwal.regu_id} style={IS}
                    onChange={(e) => setFormJadwal({ ...formJadwal, regu_id: e.target.value })}>
                    <option value="">Regu hari itu (Senin–Minggu)</option>
                    {regu.filter((r) => r.aktif).map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
                <button disabled={sibuk} style={BTN}
                  onClick={() => aksiRonda({ aksi: "buat_jadwal", ...formJadwal, regu_id: formJadwal.regu_id || undefined })}>
                  Buat 1 jadwal
                </button>
                <button disabled={sibuk} style={BTN_LEMBUT} onClick={() => generateJadwal(7)}>Generate 1 minggu</button>
                <button disabled={sibuk} style={BTN_LEMBUT} onClick={() => generateJadwal(30)}>Generate 1 bulan</button>
                <button disabled={sibuk} style={BTN_LEMBUT}
                  onClick={() => aksiRonda({ aksi: "terapkan_regu_mendatang" })}>
                  Isi petugas jadwal mendatang
                </button>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6, margin: "12px 0 0" }}>
                Absensi dibuka 30 menit sebelum jam mulai dan ditutup 1 jam sesudah jam selesai, jadi tap lewat tengah malam tetap masuk jadwal malam itu.
              </p>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Daftar jadwal</h3>
              {[...jadwal].sort((a, b) => b.tanggal.localeCompare(a.tanggal)).slice(0, 60).map((j) => {
                const pt = petugas.filter((p) => p.jadwal_id === j.id);
                const hadir = pt.filter((p) => p.status === "hadir").length;
                return (
                  <div key={j.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "11px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 200 }}>
                      <div style={{ fontWeight: 800 }}>{fmtTgl(j.tanggal)}{j.regu_nama ? ` · ${j.regu_nama}` : ""}</div>
                      <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)" }}>
                        {String(j.jam_mulai).slice(0, 5)}–{String(j.jam_selesai).slice(0, 5)} WIB · {pt.length} petugas · {hadir} hadir
                        {pt.length === 0 && " · belum ada petugas"}
                      </div>
                    </div>
                    <select defaultValue="" style={{ ...IS, width: "auto", minWidth: 170 }} aria-label="Terapkan regu"
                      onChange={(e) => { if (e.target.value) aksiRonda({ aksi: "terapkan_regu", jadwal_id: j.id, regu_id: e.target.value }); e.target.value = ""; }}>
                      <option value="">Terapkan regu…</option>
                      {regu.filter((r) => r.aktif).map((r) => <option key={r.id} value={r.id}>{r.nama}</option>)}
                    </select>
                    <button style={BTN_LEMBUT} onClick={() => { setActiveJadwal(j.id); setTab("malam"); }}>Lihat petugas</button>
                    <button disabled={sibuk} style={BTN_BAHAYA}
                      onClick={() => { if (confirm(`Hapus jadwal ${fmtTgl(j.tanggal)}?`)) aksiRonda({ aksi: "hapus_jadwal", id: j.id }); }}>
                      Hapus
                    </button>
                  </div>
                );
              })}
              {jadwal.length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada jadwal ronda.</p>}
            </div>
          </div>
        )}

        {/* ── PINDAI & MANUAL ── */}
        {tab === "pindai" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(320px,100%),1fr))", gap: 16 }}>
            <div style={{ ...KARTU, textAlign: "center" }}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Pindai e-KTP petugas</h3>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                Hanya petugas terjadwal malam itu yang diterima. Yang tidak terjadwal ditolak otomatis.
              </p>
              <div style={{ textAlign: "left", marginBottom: 16 }}>{pilihJadwalEl}</div>
              <AnimasiTempelKartu scanning={scanning} berhasil={!!lastScan} label="Ronda" />
              <div style={{ fontSize: 13.5, fontWeight: 600, color: scanning ? "var(--warna-aksi)" : "var(--warna-teks-samar)", margin: "14px 0", textAlign: "center" }}>
                {scanning ? "Tempelkan e-KTP ke belakang HP…" : "Pemindai NFC belum aktif"}
              </div>
              {lastScan && (
                <div style={{ background: "var(--warna-sukses-latar)", borderRadius: 14, padding: "12px 16px", marginBottom: 14, fontWeight: 800 }}>
                  {lastScan.nama} tercatat hadir · {lastScan.waktu} WIB
                </div>
              )}
              <button onClick={scanning ? stopNFC : startNFC}
                style={{ ...BTN, width: "100%", minHeight: 52, background: scanning ? "var(--warna-bahaya-latar)" : "var(--warna-aksi)", color: scanning ? "var(--warna-bahaya)" : "white" }}>
                {scanning ? "Berhenti memindai" : "Aktifkan pemindai kartu"}
              </button>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Catat manual (lupa e-KTP)</h3>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                Untuk petugas yang lupa membawa e-KTP atau pengganti tukar jadwal. Statusnya langsung tercatat hadir malam itu, termasuk jadwal semalam lewat tengah malam.
              </p>
              <div style={{ marginBottom: 14 }}>{pilihJadwalEl}</div>
              {pilihWargaEl}
              <button disabled={sibuk || !pilihWarga || !activeJadwal} style={{ ...BTN, width: "100%", minHeight: 52, marginTop: 14 }}
                onClick={async () => { await catatManual(pilihWarga); setPilihWarga(""); }}>
                Catat hadir manual
              </button>
              <h4 style={{ margin: "22px 0 10px", fontSize: 15.5 }}>Sudah absen jadwal ini ({absensiAktif.length})</h4>
              {absensiAktif.map((a) => (
                <div key={a.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                  <div style={{ flex: 1, minWidth: 140, fontWeight: 700 }}>
                    {a.nama}
                    <span style={{ fontWeight: 600, color: "var(--warna-teks-lembut)", fontSize: 13 }}>
                      {" "}· {a.metode === "nfc" ? "e-KTP" : "Manual"}{a.telat ? " · telat" : ""}
                    </span>
                  </div>
                  <button disabled={sibuk} style={BTN_BAHAYA} onClick={() => hapusAbsensi(a.id, a.nama)}>Hapus</button>
                </div>
              ))}
              {absensiAktif.length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada yang absen.</p>}
            </div>
          </div>
        )}

        {/* ── LAPORAN KEJADIAN ── */}
        {tab === "laporan" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ margin: "0 0 14px", fontSize: 18.5 }}>Catat laporan kejadian</h3>
              <div style={{ marginBottom: 14 }}>{pilihJadwalEl}</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(220px,100%),1fr))", gap: 12 }}>
                <div>
                  <label style={LS}>Jenis kejadian</label>
                  <select value={formLaporan.jenis} style={IS}
                    onChange={(e) => setFormLaporan({ ...formLaporan, jenis: e.target.value })}>
                    {Object.entries(LABEL_JENIS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </div>
                <div>
                  <label style={LS}>Lokasi</label>
                  <input value={formLaporan.lokasi} style={IS} placeholder="Boleh kosong"
                    onChange={(e) => setFormLaporan({ ...formLaporan, lokasi: e.target.value })} />
                </div>
              </div>
              <div style={{ marginTop: 12 }}>
                <label style={LS}>Kejadiannya apa</label>
                <textarea value={formLaporan.isi} style={{ ...IS, minHeight: 80, resize: "vertical" }}
                  placeholder="Contoh: lampu gang RT 02 mati sejak magrib"
                  onChange={(e) => setFormLaporan({ ...formLaporan, isi: e.target.value })} />
              </div>
              <button disabled={sibuk || !activeJadwal} style={{ ...BTN, marginTop: 14 }}
                onClick={async () => {
                  if (await aksiRonda({ aksi: "tambah_laporan", jadwal_id: activeJadwal, ...formLaporan })) {
                    setFormLaporan({ jenis: "keamanan", isi: "", lokasi: "" });
                  }
                }}>
                Simpan laporan
              </button>
              <p style={{ fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6, margin: "12px 0 0" }}>
                Petugas juga bisa melapor sendiri dari halaman Ronda sesudah absen e-KTP. Laporan malam itu ikut ringkasan pagi ke ketua regu.
              </p>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Laporan masuk ({laporan.length})</h3>
              {laporan.length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada laporan kejadian.</p>}
              {laporan.slice(0, 60).map((l) => {
                const j = jadwal.find((x) => x.id === l.jadwal_id);
                return (
                  <div key={l.id} style={{ padding: "12px 0", borderTop: "1px solid var(--warna-garis)" }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                      <strong style={{ flex: 1, minWidth: 180 }}>{LABEL_JENIS[l.jenis] ?? l.jenis}</strong>
                      <span style={{ fontSize: 12.5, fontWeight: 800, color: l.status === "selesai" ? "var(--warna-sukses)" : l.status === "baru" ? "var(--warna-bahaya)" : "var(--warna-peringatan)" }}>
                        {l.status === "baru" ? "Baru" : l.status === "ditindaklanjuti" ? "Ditindaklanjuti" : "Selesai"}
                      </span>
                    </div>
                    <div style={{ fontSize: 14.5, lineHeight: 1.6, marginTop: 4 }}>{l.isi}</div>
                    <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 4 }}>
                      {j ? fmtTgl(j.tanggal) : ""}{l.lokasi ? ` · ${l.lokasi}` : ""}{l.nama ? ` · dilaporkan ${l.nama}` : ""}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                      {l.status !== "ditindaklanjuti" && (
                        <button disabled={sibuk} style={BTN_LEMBUT}
                          onClick={() => aksiRonda({ aksi: "ubah_status_laporan", id: l.id, status: "ditindaklanjuti" })}>
                          Ditindaklanjuti
                        </button>
                      )}
                      {l.status !== "selesai" && (
                        <button disabled={sibuk} style={BTN_LEMBUT}
                          onClick={() => aksiRonda({ aksi: "ubah_status_laporan", id: l.id, status: "selesai" })}>
                          Selesai
                        </button>
                      )}
                      <button disabled={sibuk} style={BTN_BAHAYA}
                        onClick={() => { if (confirm("Hapus laporan ini?")) aksiRonda({ aksi: "hapus_laporan", id: l.id }); }}>
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── SIARAN KEAMANAN ── */}
        {tab === "keamanan" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Siaran keamanan menjelang malam</h3>
              <p style={{ margin: "0 0 16px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.65 }}>
                Pengingat keamanan rumah sendiri untuk semua warga, terkirim WA pukul 18.30 WIB pada hari pilihan admin. Ini terpisah dari WA pribadi petugas terjadwal dan dari tombol darurat. Matikan atau kurangi harinya kapan pun agar warga tidak terganggu tiap hari.
              </p>
              <label style={{ display: "flex", alignItems: "center", gap: 12, fontWeight: 800, fontSize: 15.5, marginBottom: 16, cursor: "pointer" }}>
                <input type="checkbox" checked={keamanan.aktif} style={{ width: 22, height: 22 }}
                  onChange={(e) => setKeamanan({ ...keamanan, aktif: e.target.checked })} />
                Siaran keamanan terjadwal aktif
              </label>
              <label style={LS}>Hari kirim</label>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
                {NAMA_HARI.map((nama, i) => {
                  const dipilih = keamanan.hari.includes(i);
                  return (
                    <button key={nama} type="button"
                      style={{ ...BTN_LEMBUT, background: dipilih ? "var(--warna-aksi)" : "var(--warna-permukaan)", color: dipilih ? "white" : "var(--warna-utama)", borderColor: dipilih ? "var(--warna-aksi)" : "var(--warna-garis)" }}
                      onClick={() => setKeamanan({
                        ...keamanan,
                        hari: dipilih ? keamanan.hari.filter((h) => h !== i) : [...keamanan.hari, i].sort(),
                      })}>
                      {nama}
                    </button>
                  );
                })}
              </div>
              <label style={LS}>Isi pesan (tulis {"{tips}"} untuk tips keamanan bergilir tiap hari)</label>
              <textarea value={keamanan.pesan} style={{ ...IS, minHeight: 150, resize: "vertical", lineHeight: 1.6 }}
                onChange={(e) => setKeamanan({ ...keamanan, pesan: e.target.value })} />
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
                <button disabled={sibuk} style={BTN}
                  onClick={() => aksiRonda({ aksi: "simpan_pengaturan_keamanan", aktif: keamanan.aktif, hari: keamanan.hari, pesan: keamanan.pesan })}>
                  Simpan pengaturan
                </button>
                <button disabled={sibuk} style={BTN_LEMBUT}
                  onClick={() => setKeamanan({ ...keamanan, pesan: PESAN_KEAMANAN_BAWAAN })}>
                  Pakai pesan bawaan
                </button>
              </div>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 6px", fontSize: 18.5 }}>Kirim siaran keamanan sekarang</h3>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.65 }}>
                Tombol siaran manual ke semua nomor WA warga dengan isi pesan di atas. Pakai seperlunya saja, misalnya menjelang libur panjang. Ketik KIRIM KEAMANAN untuk memastikan.
              </p>
              <input value={konfirmasiKeamanan} onChange={(e) => setKonfirmasiKeamanan(e.target.value)}
                placeholder="Ketik KIRIM KEAMANAN" style={{ ...IS, marginBottom: 12 }} />
              <button disabled={sibuk || konfirmasiKeamanan.trim() !== "KIRIM KEAMANAN"} style={{ ...BTN, minHeight: 52, width: "100%", opacity: konfirmasiKeamanan.trim() === "KIRIM KEAMANAN" ? 1 : 0.55 }}
                onClick={async () => {
                  // Simpan dulu agar yang terkirim sama dengan yang terlihat.
                  const tersimpan = await aksiRonda(
                    { aksi: "simpan_pengaturan_keamanan", aktif: keamanan.aktif, hari: keamanan.hari, pesan: keamanan.pesan }, false);
                  if (!tersimpan) return;
                  if (await aksiRonda({ aksi: "kirim_siaran_keamanan", konfirmasi: "KIRIM KEAMANAN" })) {
                    setKonfirmasiKeamanan("");
                  }
                }}>
                Kirim siaran keamanan ke semua warga
              </button>
            </div>

            <div style={KARTU}>
              <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Riwayat siaran keamanan</h3>
              {logKeamanan.length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum pernah terkirim.</p>}
              {logKeamanan.map((l) => (
                <div key={l.id} style={{ padding: "10px 0", borderTop: "1px solid var(--warna-garis)", fontSize: 14, lineHeight: 1.6 }}>
                  <strong>{fmtTgl(l.tanggal)}</strong> · {l.sumber === "jadwal" ? "Terjadwal 18.30" : "Manual admin"} · terkirim {l.jumlah_terkirim}/{l.jumlah_tujuan} nomor
                  {l.jumlah_gagal > 0 && ` · ${l.jumlah_gagal} gagal`}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── REKAP BULANAN ── */}
        {tab === "rekap" && (() => {
          const jadwalBulan = jadwal.filter((j) => j.tanggal.startsWith(bulanRekap));
          const idsBulan = new Set(jadwalBulan.map((j) => j.id));
          const petugasBulan = petugas.filter((p) => idsBulan.has(p.jadwal_id));
          const absensiBulan = absensi.filter((a) => idsBulan.has(a.jadwal_id));
          const laporanBulan = laporan.filter((l) => idsBulan.has(l.jadwal_id));
          const hariIni = hariWib();
          const alpa = petugasBulan.filter((p) => {
            const j = jadwalBulan.find((x) => x.id === p.jadwal_id);
            return p.status === "alpa" || (p.status === "terjadwal" && j && j.tanggal < hariIni);
          });
          const kontribusiBulan = petugasBulan.filter((p) => p.status === "kontribusi");
          const perOrang = new Map<string, { nama: string; terjadwal: number; hadir: number; izinSakit: number; tukar: number; kontribusi: number; alpa: number }>();
          for (const p of petugasBulan) {
            const kunci = p.anggota_id ?? p.nama;
            const r = perOrang.get(kunci) ?? { nama: p.nama, terjadwal: 0, hadir: 0, izinSakit: 0, tukar: 0, kontribusi: 0, alpa: 0 };
            r.terjadwal++;
            if (p.status === "hadir") r.hadir++;
            if (p.status === "izin" || p.status === "sakit") r.izinSakit++;
            if (p.status === "tukar") r.tukar++;
            if (p.status === "kontribusi") r.kontribusi += p.kontribusi_rp ?? 0;
            perOrang.set(kunci, r);
          }
          for (const p of alpa) {
            const r = perOrang.get(p.anggota_id ?? p.nama);
            if (r) r.alpa++;
          }
          const orangUrut = [...perOrang.values()].sort((a, b) => b.hadir - a.hadir || a.nama.localeCompare(b.nama));
          const perRegu = new Map<string, { malam: number; petugas: number; hadir: number }>();
          for (const j of jadwalBulan) {
            const nama = j.regu_nama ?? "Tanpa regu";
            const r = perRegu.get(nama) ?? { malam: 0, petugas: 0, hadir: 0 };
            r.malam++;
            perRegu.set(nama, r);
          }
          for (const p of petugasBulan) {
            const j = jadwalBulan.find((x) => x.id === p.jadwal_id);
            const r = perRegu.get(j?.regu_nama ?? p.regu_nama ?? "Tanpa regu");
            if (r) { r.petugas++; if (p.status === "hadir") r.hadir++; }
          }
          const malamTanpaPetugas = jadwalBulan.filter(
            (j) => !petugasBulan.some((p) => p.jadwal_id === j.id)).length;
          const kartuAngka: [string, string][] = [
            ["Malam ronda", String(jadwalBulan.length)],
            ["Petugas terjadwal", String(petugasBulan.length)],
            ["Hadir", String(petugasBulan.filter((p) => p.status === "hadir").length)],
            ["Telat", String(absensiBulan.filter((a) => a.telat).length)],
            ["Izin / sakit", String(petugasBulan.filter((p) => p.status === "izin" || p.status === "sakit").length)],
            ["Tukar jadwal", String(petugasBulan.filter((p) => p.status === "tukar").length)],
            ["Alpa", String(alpa.length)],
            ["Kontribusi uang", fmtRp(kontribusiBulan.reduce((t, p) => t + (p.kontribusi_rp ?? 0), 0))],
            ["Laporan kejadian", String(laporanBulan.length)],
            ["Malam tanpa petugas", String(malamTanpaPetugas)],
          ];
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={KARTU}>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "end" }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <label style={LS}>Bulan rekap</label>
                    <input type="month" value={bulanRekap} style={IS}
                      onChange={(e) => setBulanRekap(e.target.value)} />
                  </div>
                  <button style={BTN_LEMBUT}
                    onClick={() => unduhCsv(`rekap-ronda-${bulanRekap}.csv`, [
                      ["Nama", "Terjadwal", "Hadir", "Izin/Sakit", "Tukar", "Kontribusi (Rp)", "Alpa"],
                      ...orangUrut.map((r) => [r.nama, r.terjadwal, r.hadir, r.izinSakit, r.tukar, r.kontribusi, r.alpa]),
                    ])}>
                    Unduh CSV per orang
                  </button>
                  <button style={BTN_LEMBUT}
                    onClick={() => unduhCsv(`petugas-ronda-${bulanRekap}.csv`, [
                      ["Tanggal", "Regu", "Nama", "Status", "Pengganti", "Kontribusi (Rp)", "Catatan"],
                      ...petugasBulan
                        .sort((a, b) => a.nama.localeCompare(b.nama))
                        .map((p) => {
                          const j = jadwalBulan.find((x) => x.id === p.jadwal_id);
                          return [j?.tanggal ?? "", j?.regu_nama ?? p.regu_nama ?? "", p.nama,
                            LABEL_STATUS[p.status] ?? p.status, p.pengganti_nama ?? "",
                            p.kontribusi_rp ?? "", p.catatan ?? ""];
                        }),
                    ])}>
                    Unduh CSV petugas
                  </button>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(150px,100%),1fr))", gap: 12, marginTop: 18 }}>
                  {kartuAngka.map(([label, nilai]) => (
                    <div key={label} style={{ background: "var(--warna-permukaan-lembut)", borderRadius: 14, padding: "14px 16px" }}>
                      <div style={{ fontSize: 22.5, fontWeight: 900, color: "var(--warna-utama)" }}>{nilai}</div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "var(--warna-teks-lembut)", marginTop: 2 }}>{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div style={KARTU}>
                <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Per regu</h3>
                {[...perRegu.entries()].length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada jadwal bulan ini.</p>}
                {[...perRegu.entries()].map(([nama, r]) => (
                  <div key={nama} style={{ display: "flex", gap: 10, padding: "10px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                    <strong style={{ flex: 1, minWidth: 140 }}>{nama}</strong>
                    <span style={{ fontSize: 14, color: "var(--warna-teks-lembut)" }}>
                      {r.malam} malam · {r.hadir}/{r.petugas} petugas hadir
                    </span>
                  </div>
                ))}
              </div>

              <div style={KARTU}>
                <h3 style={{ margin: "0 0 12px", fontSize: 18.5 }}>Per orang, paling rajin dulu</h3>
                {orangUrut.length === 0 && <p style={{ fontSize: 14.5, color: "var(--warna-teks-lembut)" }}>Belum ada petugas bulan ini.</p>}
                {orangUrut.map((r) => (
                  <div key={r.nama} style={{ display: "flex", gap: 10, padding: "10px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                    <strong style={{ flex: 1, minWidth: 140 }}>{r.nama}</strong>
                    <span style={{ fontSize: 14, color: "var(--warna-teks-lembut)" }}>
                      hadir {r.hadir}/{r.terjadwal}
                      {r.izinSakit > 0 && ` · izin/sakit ${r.izinSakit}`}
                      {r.tukar > 0 && ` · tukar ${r.tukar}`}
                      {r.kontribusi > 0 && ` · kontribusi ${fmtRp(r.kontribusi)}`}
                      {r.alpa > 0 && ` · alpa ${r.alpa}`}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
}
