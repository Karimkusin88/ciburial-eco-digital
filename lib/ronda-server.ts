// lib/ronda-server.ts — HANYA server. Inti Ronda lengkap (16 Des 2026):
// regu bergilir, petugas terjadwal per malam (hanya mereka yang bisa tap),
// jendela absensi lewat tengah malam, status izin/sakit/tukar/kontribusi,
// laporan kejadian, pengingat WA pribadi ke petugas, ringkasan pagi.
// Poin Ronda tetap dipause (lib/warga-server) — berkas ini tidak memberi poin.
//
// Tabel baru: supabase/ronda-lengkap.sql. Sebelum SQL dijalankan, fungsi
// di sini mengembalikan penanda belumAda dan pemanggil menampilkan
// pemberitahuan jujur, bukan error mentah.

import type { SupabaseClient } from "@supabase/supabase-js";
import { hariWib } from "@/lib/warga-server";
import { kirimPengingatWa, nomorWaAnggota, siaranKeamananWa } from "@/lib/wa-warga-server";
import { insertTransaksiIdempoten } from "@/lib/buku-kas-server";

if (typeof window !== "undefined") throw new Error("ronda-server hanya server.");

export const STATUS_PETUGAS = [
  "terjadwal", "hadir", "izin", "sakit", "tukar", "kontribusi", "alpa",
] as const;
export type StatusPetugas = (typeof STATUS_PETUGAS)[number];

export const LABEL_STATUS_PETUGAS: Record<string, string> = {
  terjadwal: "Terjadwal",
  hadir: "Hadir",
  izin: "Izin",
  sakit: "Sakit",
  tukar: "Tukar jadwal",
  kontribusi: "Kontribusi uang",
  alpa: "Alpa",
};

export const JENIS_LAPORAN_RONDA = [
  "keamanan", "lampu_mati", "jalan_rusak", "banjir", "hewan_liar",
  "kebersihan", "lainnya",
] as const;

export const LABEL_JENIS_LAPORAN: Record<string, string> = {
  keamanan: "Keamanan / orang mencurigakan",
  lampu_mati: "Lampu jalan mati",
  jalan_rusak: "Jalan / drainase rusak",
  banjir: "Banjir / genangan",
  hewan_liar: "Hewan liar",
  kebersihan: "Kebersihan",
  lainnya: "Lainnya",
};

export interface JadwalRonda {
  id: string;
  tanggal: string;
  rt?: string | null;
  jam_mulai?: string | null;
  jam_selesai?: string | null;
  regu_id?: string | null;
  regu_nama?: string | null;
}

export interface PetugasRonda {
  id: string;
  jadwal_id: string;
  anggota_id: string | null;
  kk_id: string | null;
  nama: string;
  regu_nama: string | null;
  status: string;
  catatan: string | null;
  pengganti_anggota_id: string | null;
  pengganti_nama: string | null;
  kontribusi_rp: number | null;
  dicatat_oleh: string | null;
  created_at?: string;
}

export function tabelRondaBelumAda(
  error: { code?: string; message?: string } | null | undefined
): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" ||
    error.code === "42703" || error.code === "PGRST204" ||
    /regu_ronda|anggota_regu_ronda|petugas_ronda|laporan_ronda|pengaturan_ronda|siaran_keamanan_log|regu_id|regu_nama|petugas_id|telat/.test(error.message ?? "");
}

export function fmtTanggalRonda(tanggal: string): string {
  return new Date(String(tanggal).slice(0, 10) + "T00:00:00+07:00")
    .toLocaleDateString("id-ID", {
      weekday: "long", day: "numeric", month: "long", year: "numeric",
      timeZone: "Asia/Jakarta",
    });
}

export function fmtRp(n: number): string {
  return "Rp" + Math.round(n).toLocaleString("id-ID");
}

function jamWib(tanggal: string, jam: string | null | undefined, bawaan: string): Date {
  const j = String(jam ?? bawaan).slice(0, 5);
  return new Date(`${String(tanggal).slice(0, 10)}T${j}:00+07:00`);
}

export interface JendelaAbsensi {
  /** Absensi dibuka 30 menit sebelum jam mulai. */
  buka: Date;
  mulai: Date;
  selesai: Date;
  /** Absensi ditutup 1 jam sesudah jam selesai (toleransi tap pulang). */
  tutup: Date;
  fase: "belum" | "buka" | "selesai";
  /** Tap sekarang dihitung telat (>30 menit sesudah jam mulai). */
  telat: boolean;
}

/**
 * Jendela absensi mengikuti jam ronda, bukan tanggal kalender: ronda
 * 21.00–04.00 tanggal D bisa ditap 20.30 D sampai 05.00 D+1, jadi tap
 * jam 01.00 dini hari tetap masuk jadwal malam sebelumnya.
 */
export function jendelaAbsensi(jadwal: JadwalRonda, sekarang = new Date()): JendelaAbsensi {
  const mulai = jamWib(jadwal.tanggal, jadwal.jam_mulai, "21:00");
  let selesai = jamWib(jadwal.tanggal, jadwal.jam_selesai, "04:00");
  if (selesai.getTime() <= mulai.getTime()) {
    selesai = new Date(selesai.getTime() + 24 * 3600_000);
  }
  const buka = new Date(mulai.getTime() - 30 * 60_000);
  const tutup = new Date(selesai.getTime() + 60 * 60_000);
  const fase = sekarang < buka ? "belum" : sekarang > tutup ? "selesai" : "buka";
  return {
    buka, mulai, selesai, tutup, fase,
    telat: sekarang.getTime() > mulai.getTime() + 30 * 60_000,
  };
}

const jamLabel = (d: Date) =>
  d.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" });

export function pesanJendela(jadwal: JadwalRonda, j: JendelaAbsensi): string {
  if (j.fase === "belum") {
    return `Absensi ronda ${fmtTanggalRonda(jadwal.tanggal)} dibuka pukul ${jamLabel(j.buka)} WIB.`;
  }
  return `Jendela absensi ronda ${fmtTanggalRonda(jadwal.tanggal)} sudah tutup pukul ${jamLabel(j.tutup)} WIB. Hubungi admin bila perlu koreksi.`;
}

/** Regu ronda per hari: Senin sampai Minggu (keputusan Ubay 17 Des 2026). */
export const HARI_REGU = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu", "Minggu"] as const;
export const namaReguHari = (hari: string) => `Regu ${hari}`;

/** Nama hari (Senin..Minggu) untuk tanggal kalender YYYY-MM-DD. */
export function hariDariTanggal(tanggal: string): string {
  const [y, m, d] = String(tanggal).slice(0, 10).split("-").map(Number);
  // getUTCDay: 0=Minggu .. 6=Sabtu; tanggalnya tanggal kalender WIB.
  return ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][
    new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  ];
}

export interface WargaRonda {
  id: string;
  kk_id: string;
  nama: string;
  hubungan?: string | null;
  jenis_kelamin?: string | null;
  tgl_lahir?: string | null;
}

/** Batas atas umur ronda: di atas 60 tahun (kakek-kakek) tidak dimasukkan. */
export const UMUR_MAKS_RONDA = 60;

/** Umur penuh (tahun) dari tanggal lahir; null bila belum ada di data warga. */
export function umurRonda(a: WargaRonda, hariIni = hariWib()): number | null {
  const lahir = String(a.tgl_lahir ?? "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(lahir)) return null;
  const [ly, lm, ld] = lahir.split("-").map(Number);
  const [y, m, d] = hariIni.split("-").map(Number);
  let umur = y - ly;
  if (m < lm || (m === lm && d < ld)) umur--;
  return umur;
}

/**
 * Yang boleh masuk regu ronda (keputusan Ubay 17 Des 2026): hanya
 * kepala KK dan anak laki-laki di atas 20 tahun, dan kakek-kakek di
 * atas 60 tahun tidak dimasukkan. Istri, anak perempuan, dan anak
 * 20 tahun ke bawah tidak tampil di pilihan. Anak tanpa tanggal
 * lahir/jenis kelamin belum bisa dipastikan umurnya, jadi tidak
 * layak sampai datanya dilengkapi; kepala KK tanpa tanggal lahir
 * tetap layak (umurnya belum diketahui).
 */
export function layakRonda(a: WargaRonda, hariIni = hariWib()): boolean {
  const umur = umurRonda(a, hariIni);
  if (umur !== null && umur > UMUR_MAKS_RONDA) return false;
  const hubungan = String(a.hubungan ?? "").trim().toLowerCase();
  if (hubungan === "kepala" || hubungan === "kepala_keluarga" || hubungan === "kepala keluarga") {
    return true;
  }
  if (hubungan !== "anak") return false;
  const jk = String(a.jenis_kelamin ?? "").trim().toLowerCase();
  if (jk !== "l" && jk !== "laki-laki" && jk !== "laki laki") return false;
  if (umur === null) return false;
  // Di atas 20 tahun: lahir sebelum tanggal yang sama 20 tahun lalu.
  const lahir = String(a.tgl_lahir).slice(0, 10);
  const [y, m, d] = hariIni.split("-").map(Number);
  const batas = new Date(Date.UTC(y - 20, m - 1, d)).toISOString().slice(0, 10);
  return lahir < batas;
}

export const PESAN_TIDAK_LAYAK_RONDA =
  "Yang boleh ronda hanya kepala KK dan anak laki-laki di atas 20 tahun, kakek-kakek di atas 60 tahun tidak dimasukkan. Periksa hubungan, jenis kelamin, dan tanggal lahirnya di data warga.";

/**
 * Regu untuk satu tanggal. Bila regu harian Senin–Minggu sudah dibuat,
 * tanggal itu memakai regu harinya sendiri (Senin malam = Regu Senin,
 * dst); regu hari itu yang masih kosong tidak digantikan regu hari
 * lain. Tanpa regu harian, urutan regu aktif berputar harian (lama).
 */
export function reguUntukTanggal<T extends { id: string; nama?: string }>(reguAktif: T[], tanggal: string): T | null {
  if (!reguAktif.length) return null;
  const hari = hariDariTanggal(tanggal).toLowerCase();
  const reguHarian = reguAktif.filter((r) =>
    HARI_REGU.some((h) => String(r.nama ?? "").toLowerCase().includes(h.toLowerCase()))
  );
  if (reguHarian.length) {
    return reguHarian.find((r) => String(r.nama ?? "").toLowerCase().includes(hari)) ?? null;
  }
  const [y, m, d] = String(tanggal).slice(0, 10).split("-").map(Number);
  const ordinal = Math.floor(Date.UTC(y, m - 1, d) / 86400_000);
  return reguAktif[((ordinal % reguAktif.length) + reguAktif.length) % reguAktif.length];
}

export interface ReguLengkap {
  id: string;
  nama: string;
  urutan: number;
  aktif: boolean;
  anggota: { id: string; anggota_id: string; kk_id: string | null; nama: string; ketua: boolean }[];
}

export async function ambilRegu(
  db: SupabaseClient
): Promise<{ regu: ReguLengkap[]; belumAda: boolean }> {
  const [{ data: reguRows, error: errRegu }, { data: anggotaRows, error: errAnggota }] =
    await Promise.all([
      db.from("regu_ronda").select("id, nama, urutan, aktif").order("urutan").order("nama"),
      db.from("anggota_regu_ronda").select("id, regu_id, anggota_id, kk_id, nama, ketua").order("nama"),
    ]);
  if (errRegu || errAnggota) {
    return { regu: [], belumAda: tabelRondaBelumAda(errRegu) || tabelRondaBelumAda(errAnggota) };
  }
  const perRegu = new Map<string, ReguLengkap["anggota"]>();
  for (const a of (anggotaRows ?? []) as any[]) {
    const list = perRegu.get(a.regu_id) ?? [];
    list.push(a);
    perRegu.set(a.regu_id, list);
  }
  return {
    belumAda: false,
    regu: ((reguRows ?? []) as any[]).map((r) => ({ ...r, anggota: perRegu.get(r.id) ?? [] })),
  };
}

export interface HasilGenerateRegu {
  ok: boolean;
  belumAda?: boolean;
  error?: string;
  reguDibuat: number;
  anggotaDitambah: number;
  anggotaDikeluarkan: number;
  layak: number;
  perRegu: { nama: string; jumlah: number }[];
}

/**
 * Buat regu Senin–Minggu (yang belum ada saja). Bila isiOtomatis,
 * SEMUA warga layak ronda disusun ulang ke tujuh regu harian, tidak
 * ada yang kelewat: diurutkan umur tertua ke termuda lalu dibagikan
 * snake draft (Senin→Minggu, lalu Minggu→Senin, dst) sehingga jumlah
 * tiap regu selisih paling banyak satu orang dan tiap regu campuran
 * orang tua dan anak muda. Kakek-kakek di atas 60 tahun tidak masuk
 * (layakRonda). Isi manual tetap bisa lewat tab Regu sesudahnya, dan
 * mode manual tidak menyusun ulang anggota yang sudah ada. Anggota
 * regu lama yang tidak layak/dobel dikeluarkan; petugas malam yang
 * sudah terjadwal tidak diubah.
 */
export async function generateReguHarian(
  db: SupabaseClient, isiOtomatis: boolean
): Promise<HasilGenerateRegu> {
  const kosong: HasilGenerateRegu = {
    ok: false, reguDibuat: 0, anggotaDitambah: 0, anggotaDikeluarkan: 0,
    layak: 0, perRegu: [],
  };
  const awal = await ambilRegu(db);
  if (awal.belumAda) return { ...kosong, belumAda: true };

  // 1) Pastikan tujuh regu harian ada, urutan Senin=0 .. Minggu=6.
  let reguDibuat = 0;
  for (let i = 0; i < HARI_REGU.length; i++) {
    const nama = namaReguHari(HARI_REGU[i]);
    const ada = awal.regu.find(
      (r) => r.nama.trim().toLowerCase() === nama.toLowerCase()
    );
    if (ada) {
      if (ada.urutan !== i || !ada.aktif) {
        await db.from("regu_ronda").update({ urutan: i, aktif: true }).eq("id", ada.id);
      }
      continue;
    }
    const { error } = await db.from("regu_ronda").insert({ nama, urutan: i, aktif: true });
    if (error) {
      return { ...kosong, belumAda: tabelRondaBelumAda(error), error: "Gagal membuat regu harian." };
    }
    reguDibuat++;
  }

  // 2) Warga layak ronda dari data warga (+ RT untuk pembagian merata).
  const [{ data: wargaRows, error: errWarga }, { data: kkRows }] = await Promise.all([
    db.from("anggota_kk")
      .select("id, kk_id, nama, hubungan, jenis_kelamin, tgl_lahir")
      .order("nama").limit(5000),
    db.from("keluarga").select("id, rt").limit(5000),
  ]);
  if (errWarga) return { ...kosong, reguDibuat, error: "Gagal membaca data warga." };
  const rtPerKk = new Map(((kkRows ?? []) as any[]).map((k) => [k.id, String(k.rt ?? "")]));
  const umurSortir = (a: WargaRonda) => umurRonda(a) ?? 40;
  const layak = ((wargaRows ?? []) as WargaRonda[])
    .filter((a) => layakRonda(a))
    .sort((a, b) =>
      umurSortir(b) - umurSortir(a) ||
      (rtPerKk.get(a.kk_id) ?? "").localeCompare(rtPerKk.get(b.kk_id) ?? "") ||
      a.nama.localeCompare(b.nama)
    );
  const layakIds = new Set(layak.map((a) => a.id));

  // 3) Bersihkan anggota regu lama.
  //    Otomatis: semua baris anggota dikosongkan, lalu SEMUA yang layak
  //    disusun ulang di langkah 4 (tidak ada yang kelewat, jumlah
  //    seimbang, campuran muda–tua). Manual: hanya yang tidak layak /
  //    dobel antar-regu yang dikeluarkan, susunan manual tidak diganggu.
  let anggotaDikeluarkan = 0;
  const { regu: reguKini } = await ambilRegu(db);
  const sudahDiRegu = new Set<string>();
  const harian = HARI_REGU
    .map((h) => reguKini.find((r) => r.nama.trim().toLowerCase() === namaReguHari(h).toLowerCase()))
    .filter(Boolean) as ReguLengkap[];
  if (isiOtomatis) {
    const semuaBaris = reguKini.flatMap((r) => r.anggota);
    for (const a of semuaBaris) {
      const { error } = await db.from("anggota_regu_ronda").delete().eq("id", a.id);
      if (!error && !layakIds.has(a.anggota_id)) anggotaDikeluarkan++;
    }
  } else {
    const urutRegu = [...harian, ...reguKini.filter((r) => !harian.includes(r))];
    for (const r of urutRegu) {
      for (const a of r.anggota) {
        if (!layakIds.has(a.anggota_id) || sudahDiRegu.has(a.anggota_id)) {
          const { error } = await db.from("anggota_regu_ronda").delete().eq("id", a.id);
          if (!error) anggotaDikeluarkan++;
          continue;
        }
        sudahDiRegu.add(a.anggota_id);
      }
    }
  }

  // 4) Isi otomatis snake draft umur tertua→termuda: putaran pertama
  //    Senin→Minggu, putaran berikutnya Minggu→Senin, dan seterusnya.
  //    Hasilnya tiap regu dapat jatah umur tua, tengah, dan muda, dan
  //    jumlah anggotanya selisih paling banyak satu orang.
  let anggotaDitambah = 0;
  if (isiOtomatis && harian.length === HARI_REGU.length) {
    const barisBaru = layak.map((a, i) => {
      const putaran = Math.floor(i / HARI_REGU.length);
      const posisi = i % HARI_REGU.length;
      const tujuan = harian[putaran % 2 === 0 ? posisi : HARI_REGU.length - 1 - posisi];
      return { regu_id: tujuan.id, anggota_id: a.id, kk_id: a.kk_id, nama: a.nama };
    });
    for (let i = 0; i < barisBaru.length; i += 200) {
      const { error } = await db.from("anggota_regu_ronda").insert(barisBaru.slice(i, i + 200));
      if (error) {
        return {
          ...kosong, reguDibuat, anggotaDikeluarkan, layak: layak.length,
          error: "Gagal mengisi anggota regu otomatis. Tekan generate lagi.",
        };
      }
      anggotaDitambah += Math.min(200, barisBaru.length - i);
    }
  }

  // 5) Ketua regu: regu harian yang belum punya ketua, anggota tertua
  //    di regu itu ditandai ketua penerima ringkasan pagi.
  const { regu: reguAkhir } = await ambilRegu(db);
  const perRegu: HasilGenerateRegu["perRegu"] = [];
  for (const h of HARI_REGU) {
    const r = reguAkhir.find(
      (x) => x.nama.trim().toLowerCase() === namaReguHari(h).toLowerCase()
    );
    if (!r) continue;
    if (r.anggota.length && !r.anggota.some((a) => a.ketua)) {
      const tertua = layak.find((a) => r.anggota.some((x) => x.anggota_id === a.id));
      const barisKetua = r.anggota.find((x) => x.anggota_id === tertua?.id) ?? r.anggota[0];
      await db.from("anggota_regu_ronda").update({ ketua: true }).eq("id", barisKetua.id);
    }
    perRegu.push({ nama: r.nama, jumlah: r.anggota.length });
  }

  return {
    ok: true, reguDibuat, anggotaDitambah, anggotaDikeluarkan,
    layak: layak.length, perRegu,
  };
}

export async function petugasJadwal(
  db: SupabaseClient, jadwalId: string
): Promise<{ petugas: PetugasRonda[]; belumAda: boolean }> {
  const { data, error } = await db
    .from("petugas_ronda")
    .select("id, jadwal_id, anggota_id, kk_id, nama, regu_nama, status, catatan, pengganti_anggota_id, pengganti_nama, kontribusi_rp, dicatat_oleh, created_at")
    .eq("jadwal_id", jadwalId)
    .order("nama");
  if (error) return { petugas: [], belumAda: tabelRondaBelumAda(error) };
  return { petugas: (data ?? []) as PetugasRonda[], belumAda: false };
}

/**
 * Terapkan satu regu ke satu jadwal: snapshot anggotanya jadi petugas
 * malam itu. Baris berstatus selain terjadwal (hadir/izin/dll) dan baris
 * pengganti/manual tidak dihapus; petugas terjadwal dari regu lain yang
 * tidak ikut regu baru dilepas.
 */
export async function terapkanReguKeJadwal(
  db: SupabaseClient,
  jadwal: JadwalRonda,
  regu: ReguLengkap,
  oleh: string
): Promise<{ ok: boolean; belumAda?: boolean; jumlah: number; error?: string }> {
  const { petugas: lama, belumAda } = await petugasJadwal(db, jadwal.id);
  if (belumAda) return { ok: false, belumAda: true, jumlah: 0 };
  const anggotaIds = new Set(regu.anggota.map((a) => a.anggota_id));
  const lamaPerAnggota = new Map(lama.filter((p) => p.anggota_id).map((p) => [p.anggota_id, p]));

  for (const a of regu.anggota) {
    if (lamaPerAnggota.has(a.anggota_id)) continue;
    const { error } = await db.from("petugas_ronda").insert({
      jadwal_id: jadwal.id, anggota_id: a.anggota_id, kk_id: a.kk_id,
      nama: a.nama, regu_nama: regu.nama, status: "terjadwal", dicatat_oleh: oleh,
    });
    if (error && error.code !== "23505") {
      return { ok: false, jumlah: 0, error: "Gagal mencatat petugas regu." };
    }
  }
  for (const p of lama) {
    if (p.status !== "terjadwal") continue;
    if (p.anggota_id && anggotaIds.has(p.anggota_id)) continue;
    if (/pengganti|manual/i.test(p.catatan ?? "")) continue;
    await db.from("petugas_ronda").delete().eq("id", p.id);
  }
  // Nama regu di jadwal hanya label tampilan; kolomnya mungkin belum ada.
  await db.from("jadwal_ronda")
    .update({ regu_id: regu.id, regu_nama: regu.nama }).eq("id", jadwal.id);
  const { petugas } = await petugasJadwal(db, jadwal.id);
  return { ok: true, jumlah: petugas.length };
}

/** Jadwal mendatang tanpa petugas: isi regu bergilir + snapshot petugasnya. */
export async function terapkanReguMendatang(
  db: SupabaseClient, oleh: string
): Promise<{ ok: boolean; belumAda?: boolean; jadwalDiisi: number; error?: string }> {
  const { regu, belumAda } = await ambilRegu(db);
  if (belumAda) return { ok: false, belumAda: true, jadwalDiisi: 0 };
  const aktif = regu.filter((r) => r.aktif && r.anggota.length > 0);
  if (!aktif.length) {
    return { ok: false, jadwalDiisi: 0, error: "Belum ada regu aktif berisi anggota. Isi regu dulu." };
  }
  const kemarin = new Date(Date.now() - 24 * 3600_000);
  const { data: jadwalRows, error } = await db
    .from("jadwal_ronda")
    .select("id, tanggal, rt, jam_mulai, jam_selesai")
    .gte("tanggal", hariWib(kemarin))
    .order("tanggal")
    .limit(90);
  if (error) return { ok: false, jadwalDiisi: 0, error: "Gagal membaca jadwal ronda." };

  let diisi = 0;
  for (const j of (jadwalRows ?? []) as JadwalRonda[]) {
    const { petugas } = await petugasJadwal(db, j.id);
    if (petugas.length > 0) continue;
    const reguMalam = reguUntukTanggal(aktif, j.tanggal);
    if (!reguMalam) continue;
    const hasil = await terapkanReguKeJadwal(db, j, reguMalam, oleh);
    if (hasil.ok) diisi++;
  }
  return { ok: true, jadwalDiisi: diisi };
}

const penandaKontribusi = (petugasId: string) => `RONDA-${petugasId}`;

async function keadaanKontribusi(
  db: SupabaseClient, petugasId: string
): Promise<{ neto: number; jumlahBaris: number }> {
  const { data } = await db
    .from("transaksi")
    .select("tipe, jumlah")
    .eq("kategori", "Kontribusi Ronda")
    .like("keterangan", `%${penandaKontribusi(petugasId)}%`)
    .limit(50);
  const baris = data ?? [];
  return {
    neto: baris.reduce(
      (t: number, r: any) => t + (r.tipe === "keluar" ? -Math.abs(Number(r.jumlah) || 0) : Math.abs(Number(r.jumlah) || 0)),
      0
    ),
    jumlahBaris: baris.length,
  };
}

/**
 * Kontribusi uang pengganti ronda masuk buku kas Transparansi sekali per
 * petugas (dedupe penanda di keterangan, pola sama dengan komisi
 * marketplace). Mengembalikan jumlah yang benar-benar tercatat.
 */
export async function catatKontribusiRonda(
  db: SupabaseClient,
  petugas: PetugasRonda,
  jadwal: JadwalRonda,
  jumlah: number
): Promise<number> {
  if (jumlah <= 0) return 0;
  const { neto, jumlahBaris } = await keadaanKontribusi(db, petugas.id);
  if (neto >= jumlah) return neto;
  const selisih = jumlah - Math.max(neto, 0);
  // Jumlah baris lama membedakan siklus kontribusi berikutnya
  // (kontribusi -> batal -> kontribusi lagi), sedangkan dua request
  // paralel pada keadaan yang sama menghasilkan kunci yang sama.
  await insertTransaksiIdempoten(db, {
    tanggal: hariWib(),
    keterangan: `Kontribusi ronda ${petugas.nama} — ${fmtTanggalRonda(jadwal.tanggal)} (ID: ${penandaKontribusi(petugas.id)})`,
    kategori: "Kontribusi Ronda",
    tipe: "masuk",
    jumlah: selisih,
  }, `ronda:kontribusi:${petugas.id}:masuk:${jumlahBaris}:${neto}->${jumlah}`);
  return jumlah;
}

/** Batalkan kontribusi yang sudah tercatat (status diubah admin). */
export async function balikKontribusiRonda(
  db: SupabaseClient, petugas: PetugasRonda, jadwal: JadwalRonda
): Promise<number> {
  const { neto, jumlahBaris } = await keadaanKontribusi(db, petugas.id);
  if (neto <= 0) return 0;
  const tercatat = await insertTransaksiIdempoten(db, {
    tanggal: hariWib(),
    keterangan: `Pembalikan kontribusi ronda ${petugas.nama} — ${fmtTanggalRonda(jadwal.tanggal)} (ID: ${penandaKontribusi(petugas.id)})`,
    kategori: "Kontribusi Ronda",
    tipe: "keluar",
    jumlah: neto,
  }, `ronda:kontribusi:${petugas.id}:keluar:${jumlahBaris}:${neto}->0`);
  return tercatat ? neto : 0;
}

export interface RingkasanRonda {
  jadwal: JadwalRonda;
  petugas: PetugasRonda[];
  hadir: PetugasRonda[];
  belumHadir: PetugasRonda[];
  izinSakit: PetugasRonda[];
  tukar: PetugasRonda[];
  kontribusi: PetugasRonda[];
  totalKontribusi: number;
  laporan: { jenis: string; isi: string; lokasi: string | null; nama: string | null; status: string }[];
  teks: string;
}

export async function ringkasanRonda(
  db: SupabaseClient, jadwal: JadwalRonda
): Promise<RingkasanRonda> {
  const { petugas } = await petugasJadwal(db, jadwal.id);
  const { data: absensi } = await db
    .from("absensi_ronda").select("nama, anggota_id, kk_id, waktu_tap")
    .eq("jadwal_id", jadwal.id).order("waktu_tap");
  const hadirIds = new Set((absensi ?? []).map((a: any) => a.anggota_id).filter(Boolean));
  const hadirNama = new Set((absensi ?? []).map((a: any) => a.nama));
  const sudahHadir = (p: PetugasRonda) =>
    p.status === "hadir" || (p.anggota_id ? hadirIds.has(p.anggota_id) : false) || hadirNama.has(p.nama);

  const hadir = petugas.filter(sudahHadir);
  const izinSakit = petugas.filter((p) => p.status === "izin" || p.status === "sakit");
  const tukar = petugas.filter((p) => p.status === "tukar");
  const kontribusi = petugas.filter((p) => p.status === "kontribusi");
  const belumHadir = petugas.filter(
    (p) => !sudahHadir(p) && !["izin", "sakit", "tukar", "kontribusi"].includes(p.status)
  );
  const totalKontribusi = kontribusi.reduce((t, p) => t + (Number(p.kontribusi_rp) || 0), 0);

  const { data: laporanRows } = await db
    .from("laporan_ronda")
    .select("jenis, isi, lokasi, nama, status")
    .eq("jadwal_id", jadwal.id)
    .order("created_at");
  const laporan = (laporanRows ?? []) as RingkasanRonda["laporan"];

  const namaList = (rows: PetugasRonda[]) => rows.map((p) => p.nama).join(", ") || "-";
  const baris = [
    `*Karang Taruna Ciburial — Ringkasan Ronda*`,
    "",
    `${fmtTanggalRonda(jadwal.tanggal)}${jadwal.regu_nama ? ` · ${jadwal.regu_nama}` : ""} pukul ${String(jadwal.jam_mulai ?? "21:00").slice(0, 5)}–${String(jadwal.jam_selesai ?? "04:00").slice(0, 5)} WIB`,
    `Hadir ${hadir.length}/${petugas.length}: ${namaList(hadir)}`,
  ];
  if (belumHadir.length) baris.push(`Belum hadir/alpa: ${namaList(belumHadir)}`);
  if (izinSakit.length) {
    baris.push(`Izin/sakit: ${izinSakit.map((p) => `${p.nama} (${LABEL_STATUS_PETUGAS[p.status]})`).join(", ")}`);
  }
  if (tukar.length) {
    baris.push(`Tukar jadwal: ${tukar.map((p) => `${p.nama}${p.pengganti_nama ? ` diganti ${p.pengganti_nama}` : ""}`).join(", ")}`);
  }
  if (kontribusi.length) {
    baris.push(`Kontribusi uang: ${kontribusi.map((p) => `${p.nama} ${fmtRp(Number(p.kontribusi_rp) || 0)}`).join(", ")} (total ${fmtRp(totalKontribusi)}, tercatat di Transparansi)`);
  }
  if (laporan.length) {
    baris.push("", "Laporan kejadian:");
    for (const l of laporan) {
      baris.push(`- ${LABEL_JENIS_LAPORAN[l.jenis] ?? l.jenis}: ${l.isi}${l.lokasi ? ` (${l.lokasi})` : ""}`);
    }
  } else {
    baris.push("", "Laporan kejadian: tidak ada, lingkungan aman terkendali.");
  }

  return {
    jadwal, petugas, hadir, belumHadir, izinSakit, tukar, kontribusi,
    totalKontribusi, laporan, teks: baris.join("\n"),
  };
}

/**
 * Ringkasan pagi WA pribadi ke ketua regu malam itu (atau petugas hadir
 * pertama bila ketua belum ditandai). Dedupe per jadwal+anggota.
 */
export async function kirimRingkasanRonda(
  db: SupabaseClient, jadwal: JadwalRonda, oleh: string
): Promise<{ terkirim: boolean; sudahPernah?: boolean; alasan?: string; ringkasan: RingkasanRonda }> {
  const ringkasan = await ringkasanRonda(db, jadwal);
  let ketuaAnggotaId: string | null = null;
  if (jadwal.regu_id) {
    const { data } = await db
      .from("anggota_regu_ronda").select("anggota_id")
      .eq("regu_id", jadwal.regu_id).eq("ketua", true).limit(1).maybeSingle();
    ketuaAnggotaId = data?.anggota_id ?? null;
  }
  const tujuanId = ketuaAnggotaId
    ?? ringkasan.hadir.find((p) => p.anggota_id)?.anggota_id
    ?? ringkasan.petugas.find((p) => p.anggota_id)?.anggota_id
    ?? null;
  if (!tujuanId) return { terkirim: false, alasan: "Belum ada petugas/ketua regu untuk menerima ringkasan.", ringkasan };
  const penerima = await nomorWaAnggota(db, tujuanId);
  if (!penerima) return { terkirim: false, alasan: "Nomor WA ketua regu belum ada di data warga.", ringkasan };
  const hasil = await kirimPengingatWa(db, {
    kunci: `ronda:ringkasan:${jadwal.id}:${tujuanId}`,
    layanan: "ronda", penerima, pesan: ringkasan.teks, dikirimOleh: oleh,
  });
  return { terkirim: hasil.terkirim, sudahPernah: hasil.sudahPernah, ringkasan };
}

export interface HasilPengingatPetugas {
  calon: number;
  terkirim: number;
  sudahPernah: number;
  tanpaNomor: number;
}

/**
 * Pengingat WA PRIBADI hanya ke petugas terjadwal malam itu — bukan
 * siaran ke semua warga. fase "jadwal" = pengingat tugas malam ini;
 * fase "belum_hadir" = susulan untuk yang belum absen sesudah jam mulai.
 */
export async function pengingatPetugasRonda(
  db: SupabaseClient,
  jadwal: JadwalRonda,
  oleh: string,
  fase: "jadwal" | "belum_hadir"
): Promise<HasilPengingatPetugas> {
  const hasil: HasilPengingatPetugas = { calon: 0, terkirim: 0, sudahPernah: 0, tanpaNomor: 0 };
  const { petugas, belumAda } = await petugasJadwal(db, jadwal.id);
  if (belumAda) return hasil;
  const { data: absensi } = await db
    .from("absensi_ronda").select("anggota_id, nama").eq("jadwal_id", jadwal.id);
  const hadirIds = new Set((absensi ?? []).map((a: any) => a.anggota_id).filter(Boolean));
  const hadirNama = new Set((absensi ?? []).map((a: any) => a.nama));

  const calon = petugas.filter((p) => {
    if (p.status !== "terjadwal") return false;
    if (fase === "belum_hadir" &&
      ((p.anggota_id && hadirIds.has(p.anggota_id)) || hadirNama.has(p.nama))) return false;
    return true;
  });
  hasil.calon = calon.length;
  const perNomor = new Set<string>();
  for (const p of calon) {
    if (!p.anggota_id) { hasil.tanpaNomor++; continue; }
    const penerima = await nomorWaAnggota(db, p.anggota_id);
    if (!penerima) { hasil.tanpaNomor++; continue; }
    if (perNomor.has(penerima.nomor)) continue;
    perNomor.add(penerima.nomor);
    const pesan = fase === "jadwal"
      ? [
          "*Karang Taruna Ciburial — Ronda*",
          "",
          `Assalamu'alaikum ${p.nama}, malam ini giliran ronda Anda${jadwal.regu_nama ? ` bersama ${jadwal.regu_nama}` : ""}, ${fmtTanggalRonda(jadwal.tanggal)} pukul ${String(jadwal.jam_mulai ?? "21:00").slice(0, 5)}–${String(jadwal.jam_selesai ?? "04:00").slice(0, 5)} WIB.`,
          "Siapkan senter dan jas hujan bila perlu. Absensi cukup tempel e-KTP di pos ronda. Bila berhalangan, kabari admin untuk izin/tukar jadwal/kontribusi.",
        ].join("\n")
      : [
          "*Karang Taruna Ciburial — Ronda*",
          "",
          `Assalamu'alaikum ${p.nama}, ronda malam ini sudah mulai dan Anda belum tercatat hadir. Ditunggu di pos ronda ya, absensi cukup tempel e-KTP.`,
          "Bila berhalangan, kabari admin untuk izin/tukar jadwal/kontribusi.",
        ].join("\n");
    const r = await kirimPengingatWa(db, {
      kunci: `ronda:${fase}:${jadwal.id}:${p.anggota_id}`,
      layanan: "ronda", penerima, pesan, dikirimOleh: oleh,
    });
    if (r.terkirim) hasil.terkirim++;
    if (r.sudahPernah) hasil.sudahPernah++;
  }
  return hasil;
}

/* ── Siaran keamanan menjelang malam ─────────────────────────────
 * Pengingat keamanan rumah sendiri untuk semua warga, terpisah dari
 * WA pribadi petugas. Dikendalikan admin: aktif/mati, hari kirim,
 * isi pesan. Terjadwal pukul 18.30 WIB (cron), maksimal sekali
 * sehari, dan bawaan MATI sampai admin mengaktifkannya — supaya
 * warga tidak diganggu tiap hari tanpa kendali. */

export const PESAN_KEAMANAN_BAWAAN = [
  "*Karang Taruna Ciburial — Pengingat Keamanan*",
  "",
  "Assalamu'alaikum, menjelang malam jangan lupa amankan rumah masing-masing ya.",
  "{tips}",
  "Petugas ronda malam ini juga berjaga keliling kampung. Bila melihat hal mencurigakan, kabari petugas ronda atau admin.",
].join("\n");

/** Tips keamanan rumah bergilir per hari agar pesan tidak membosankan. */
export const TIPS_KEAMANAN = [
  "Kunci pintu dan jendela, terutama pintu belakang dan dapur.",
  "Matikan kompor dan cabut peralatan listrik yang tidak dipakai sebelum tidur.",
  "Nyalakan lampu teras, rumah yang terang lebih aman dan membantu petugas ronda.",
  "Masukkan motor dan sepeda ke dalam pagar/garasi, kunci stang dan gembok tambahan.",
  "Jangan tinggalkan kunci cadangan di tempat yang mudah ditebak.",
  "Periksa keran air dan selang gas, pastikan tidak ada kebocoran sebelum tidur.",
  "Simpan barang berharga jauh dari jendela dan jangan pamerkan di luar rumah.",
];

export interface PengaturanKeamanan {
  aktif: boolean;
  /** Hari kirim format JS getDay: 0=Minggu ... 6=Sabtu. */
  hari: number[];
  pesan: string;
  belumAda: boolean;
}

export async function ambilPengaturanKeamanan(
  db: SupabaseClient
): Promise<PengaturanKeamanan> {
  const { data, error } = await db
    .from("pengaturan_ronda")
    .select("siaran_keamanan_aktif, siaran_keamanan_hari, siaran_keamanan_pesan")
    .eq("id", 1).maybeSingle();
  if (error || !data) {
    return {
      aktif: false, hari: [1, 2, 3, 4, 5, 6, 0],
      pesan: PESAN_KEAMANAN_BAWAAN, belumAda: tabelRondaBelumAda(error),
    };
  }
  const hari = String(data.siaran_keamanan_hari ?? "")
    .split(",").map((h) => Number(h.trim()))
    .filter((h) => Number.isInteger(h) && h >= 0 && h <= 6);
  return {
    aktif: !!data.siaran_keamanan_aktif,
    hari: hari.length ? hari : [1, 2, 3, 4, 5, 6, 0],
    pesan: String(data.siaran_keamanan_pesan ?? "").trim() || PESAN_KEAMANAN_BAWAAN,
    belumAda: false,
  };
}

/** Isi pesan malam ini: {tips} diganti tips bergilir hari itu. */
export function pesanKeamanan(pengaturan: PengaturanKeamanan, tanggal = hariWib()): string {
  const [y, m, d] = tanggal.split("-").map(Number);
  const ordinal = Math.floor(Date.UTC(y, m - 1, d) / 86400_000);
  const tips = TIPS_KEAMANAN[((ordinal % TIPS_KEAMANAN.length) + TIPS_KEAMANAN.length) % TIPS_KEAMANAN.length];
  return pengaturan.pesan.replaceAll("{tips}", tips);
}

function hariKeWib(sekarang = new Date()): number {
  const nama = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta", weekday: "short",
  }).format(sekarang);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(nama);
}

function jamWibSekarang(sekarang = new Date()): number {
  const bagian = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hour12: false,
  }).format(sekarang);
  const [j, m] = bagian.split(":").map(Number);
  return j + m / 60;
}

/**
 * Jalankan siaran keamanan terjadwal bila admin mengaktifkannya dan
 * hari ini termasuk hari kirim. Hanya pada jendela menjelang malam
 * (17.00–20.30 WIB) agar cron pagi/malam tidak ikut mengirim.
 */
export async function jalankanSiaranKeamananTerjadwal(
  db: SupabaseClient, oleh: string, sekarang = new Date()
): Promise<{ jalan: boolean; terkirim: number; tujuan: number; alasan?: string }> {
  const jam = jamWibSekarang(sekarang);
  if (jam < 17 || jam > 20.5) return { jalan: false, terkirim: 0, tujuan: 0, alasan: "di luar jam menjelang malam" };
  const pengaturan = await ambilPengaturanKeamanan(db);
  if (pengaturan.belumAda) return { jalan: false, terkirim: 0, tujuan: 0, alasan: "tabel pengaturan belum ada" };
  if (!pengaturan.aktif) return { jalan: false, terkirim: 0, tujuan: 0, alasan: "dimatikan admin" };
  if (!pengaturan.hari.includes(hariKeWib(sekarang))) {
    return { jalan: false, terkirim: 0, tujuan: 0, alasan: "hari ini bukan hari kirim pilihan admin" };
  }
  const tanggal = hariWib(sekarang);
  const hasil = await siaranKeamananWa(db, {
    pesan: pesanKeamanan(pengaturan, tanggal),
    dikirimOleh: oleh, sumber: "jadwal", tanggal,
  });
  return {
    jalan: !hasil.sudahPernah,
    terkirim: hasil.terkirim, tujuan: hasil.tujuan,
    alasan: hasil.sudahPernah ? "sudah terkirim hari ini" : undefined,
  };
}
