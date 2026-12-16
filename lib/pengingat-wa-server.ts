// lib/pengingat-wa-server.ts — HANYA server. Pengingat terjadwal
// dari satu sumber nomor WA data warga (lib/wa-warga-server):
// Posyandu (jadwal + imunisasi), Ronda (jadwal RT), Zakat (agenda
// zakat di kalender), E-Voting (agenda mulai/tutup). Tukar poin
// dikabari saat status penukaran berubah (app/api/admin/poin).
// Semua kiriman lewat kunci dedupe wa_pengingat_log: satu pengingat
// yang sama tidak terkirim dua kali.

import type { SupabaseClient } from "@supabase/supabase-js";
import { hariWib, umurOrNull } from "@/lib/warga-server";
import {
  kirimPengingatWa, nomorWaKk, type PenerimaWa,
} from "@/lib/wa-warga-server";
import { jadwalPosyanduTerdekat, labelImunisasi } from "@/lib/posyandu-server";
import {
  jendelaAbsensi, jalankanSiaranKeamananTerjadwal, kirimRingkasanRonda,
  pengingatPetugasRonda, type JadwalRonda,
} from "@/lib/ronda-server";
import { metaAgenda, rentangJadwal } from "@/lib/voting-meta";

if (typeof window !== "undefined") throw new Error("pengingat-wa-server hanya server.");

export interface RingkasanPengingat {
  layanan: string;
  calon: number;
  terkirim: number;
  sudahPernah: number;
  tanpaNomor: number;
  logBelumAda: boolean;
}

function geserHari(hari: string, tambah: number): string {
  const d = new Date(hari + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + tambah);
  return d.toISOString().slice(0, 10);
}

function fmtTanggal(hari: string): string {
  return new Date(hari + "T00:00:00+07:00").toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  });
}

async function kirimBanyak(
  db: SupabaseClient,
  layanan: "posyandu" | "ronda" | "zakat" | "evoting",
  daftar: { kunci: string; penerima: PenerimaWa | null; pesan: string }[],
  dikirimOleh: string
): Promise<RingkasanPengingat> {
  const hasil: RingkasanPengingat = {
    layanan, calon: daftar.length, terkirim: 0, sudahPernah: 0, tanpaNomor: 0, logBelumAda: false,
  };
  const perNomor = new Map<string, (typeof daftar)[number]>();
  for (const item of daftar) {
    if (!item.penerima) { hasil.tanpaNomor++; continue; }
    if (!perNomor.has(item.penerima.nomor)) perNomor.set(item.penerima.nomor, item);
  }
  for (const item of perNomor.values()) {
    const r = await kirimPengingatWa(db, {
      kunci: item.kunci, layanan, penerima: item.penerima!, pesan: item.pesan, dikirimOleh,
    });
    if (r.terkirim) hasil.terkirim++;
    if (r.sudahPernah) hasil.sudahPernah++;
    if (r.logBelumAda) hasil.logBelumAda = true;
  }
  return hasil;
}

/** Ibu balita (≤60 bulan): jadwal Posyandu H-1 saja (keputusan Ubay
 * 16 Des 2026, hari-H tidak diingatkan) + imunisasi jatuh tempo. */
async function pengingatPosyandu(db: SupabaseClient, oleh: string): Promise<RingkasanPengingat[]> {
  const hariIni = hariWib();
  const besok = geserHari(hariIni, 1);
  const { data: anakRows } = await db
    .from("anak_posyandu")
    .select("id, kk_id, nama, tgl_lahir, nama_ibu")
    .limit(2000);
  const anak = (anakRows ?? []).filter((a: any) => {
    const hari = (Date.parse(hariIni) - Date.parse(String(a.tgl_lahir).slice(0, 10))) / 86400000;
    return hari >= 0 && hari <= 60 * 30.4375;
  });

  const penerimaPerKk = new Map<string, PenerimaWa | null>();
  async function penerima(kkId: string) {
    if (!penerimaPerKk.has(kkId)) {
      penerimaPerKk.set(kkId, await nomorWaKk(db, kkId, { hubungan: "istri" }));
    }
    return penerimaPerKk.get(kkId) ?? null;
  }

  const hasil: RingkasanPengingat[] = [];
  const jadwal = (await jadwalPosyanduTerdekat(db, 5))
    .filter((j) => j.tanggal === besok);
  for (const j of jadwal) {
    const kapan = "besok";
    const daftar = [];
    const kkSudah = new Set<string>();
    for (const a of anak as any[]) {
      if (kkSudah.has(a.kk_id)) continue;
      kkSudah.add(a.kk_id);
      daftar.push({
        kunci: `posyandu:jadwal:${j.id}:${a.kk_id}:${j.tanggal}`,
        penerima: await penerima(a.kk_id),
        pesan: [
          "*Ciburial Eco Digital — Posyandu*",
          "",
          `Assalamu'alaikum Bunda, Posyandu Ciburial ${kapan}, ${fmtTanggal(j.tanggal)}${j.jam_mulai ? ` pukul ${String(j.jam_mulai).slice(0, 5)} WIB` : ""}${j.lokasi ? ` di ${j.lokasi}` : ""}.`,
          "Jangan lupa bawa e-KTP dan Buku KIA si kecil ya.",
        ].join("\n"),
      });
    }
    hasil.push(await kirimBanyak(db, "posyandu", daftar, oleh));
  }

  // Imunisasi jatuh tempo dalam 3 hari atau terlambat ≤30 hari,
  // diingatkan sekali per jadwal per pekan berjalan.
  const { data: imunRows } = await db
    .from("imunisasi")
    .select("id, anak_id, jenis, tanggal_jadwal, status")
    .eq("status", "belum")
    .gte("tanggal_jadwal", geserHari(hariIni, -30))
    .lte("tanggal_jadwal", geserHari(hariIni, 3))
    .limit(1000);
  const anakPerId = new Map((anak as any[]).map((a) => [a.id, a]));
  const pekan = geserHari(hariIni, -((new Date(hariIni + "T00:00:00Z").getUTCDay() + 6) % 7));
  const daftarImun = [];
  for (const im of (imunRows ?? []) as any[]) {
    const a = anakPerId.get(im.anak_id);
    if (!a) continue;
    const terlambat = String(im.tanggal_jadwal).slice(0, 10) < hariIni;
    daftarImun.push({
      kunci: `posyandu:imunisasi:${im.id}:${pekan}`,
      penerima: await penerima(a.kk_id),
      pesan: [
        "*Ciburial Eco Digital — Imunisasi*",
        "",
        `Assalamu'alaikum Bunda, imunisasi ${labelImunisasi(im.jenis)} untuk ${a.nama} ${terlambat ? "sudah lewat jadwal" : "segera jatuh tempo"} (${fmtTanggal(String(im.tanggal_jadwal).slice(0, 10))}).`,
        "Silakan datang ke Posyandu/Puskesmas terdekat, bawa Buku KIA ya.",
      ].join("\n"),
    });
  }
  if (daftarImun.length) hasil.push(await kirimBanyak(db, "posyandu", daftarImun, oleh));
  return hasil;
}

/**
 * Ronda: WA PRIBADI hanya ke petugas terjadwal (bukan semua warga).
 * Cron pagi (08.00 WIB): pengingat tugas malam ini + ringkasan pagi
 * ronda semalam ke ketua regu. Cron malam (21.30 WIB): susulan pribadi
 * untuk petugas yang belum absen. Dedupe per kunci menjaga tidak dobel
 * walau cron jalan dua kali sehari.
 */
async function pengingatRonda(db: SupabaseClient, oleh: string): Promise<RingkasanPengingat[]> {
  const hariIni = hariWib();
  const kemarin = geserHari(hariIni, -1);
  let q = await db
    .from("jadwal_ronda")
    .select("id, tanggal, rt, jam_mulai, jam_selesai, regu_id, regu_nama")
    .in("tanggal", [kemarin, hariIni]);
  if (q.error) {
    q = await db
      .from("jadwal_ronda")
      .select("id, tanggal, rt, jam_mulai, jam_selesai")
      .in("tanggal", [kemarin, hariIni]) as typeof q;
  }
  const hasil: RingkasanPengingat[] = [];
  const sekarang = new Date();
  for (const j of (q.data ?? []) as JadwalRonda[]) {
    const tanggal = String(j.tanggal).slice(0, 10);
    const jendela = jendelaAbsensi(j, sekarang);
    if (tanggal === hariIni && jendela.fase === "belum") {
      // Pagi hari-H: ingatkan petugas malam ini secara pribadi.
      const r = await pengingatPetugasRonda(db, j, oleh, "jadwal");
      hasil.push({
        layanan: "ronda", calon: r.calon, terkirim: r.terkirim,
        sudahPernah: r.sudahPernah, tanpaNomor: r.tanpaNomor, logBelumAda: false,
      });
    }
    if (jendela.fase === "buka" && sekarang > jendela.mulai) {
      // Ronda sudah mulai: susulan pribadi yang belum absen.
      const r = await pengingatPetugasRonda(db, j, oleh, "belum_hadir");
      hasil.push({
        layanan: "ronda", calon: r.calon, terkirim: r.terkirim,
        sudahPernah: r.sudahPernah, tanpaNomor: r.tanpaNomor, logBelumAda: false,
      });
    }
    if (tanggal === kemarin && jendela.fase === "selesai") {
      // Pagi sesudah ronda: ringkasan ke ketua regu.
      const r = await kirimRingkasanRonda(db, j, oleh);
      hasil.push({
        layanan: "ronda", calon: 1, terkirim: r.terkirim ? 1 : 0,
        sudahPernah: r.sudahPernah ? 1 : 0,
        tanpaNomor: r.terkirim || r.sudahPernah ? 0 : 1, logBelumAda: false,
      });
    }
  }
  return hasil;
}

/** Agenda zakat di kalender besok/hari ini → KK muzakki yang belum tercatat membayar tahun ini. */
async function pengingatZakat(db: SupabaseClient, oleh: string): Promise<RingkasanPengingat[]> {
  const hariIni = hariWib();
  const { data: kegiatan } = await db
    .from("kegiatan")
    .select("id, judul, tanggal, jam_mulai, lokasi")
    .in("tanggal", [hariIni, geserHari(hariIni, 1)])
    .limit(50);
  const agenda = (kegiatan ?? []).filter((k: any) => /zakat/i.test(String(k.judul ?? "")));
  const hasil: RingkasanPengingat[] = [];
  const tahun = Number(hariIni.slice(0, 4));
  for (const k of agenda as any[]) {
    const [{ data: kkRows }, { data: sudahBayar }] = await Promise.all([
      db.from("keluarga").select("id, rt, golongan_zakat").eq("golongan_zakat", "muzakki").limit(2000),
      db.from("zakat_fitrah").select("kk_id").eq("tahun", tahun).limit(5000),
    ]);
    const sudah = new Set((sudahBayar ?? []).map((z: any) => z.kk_id));
    const daftar = [];
    for (const kk of (kkRows ?? []) as any[]) {
      if (sudah.has(kk.id)) continue;
      daftar.push({
        kunci: `zakat:${k.id}:${kk.id}`,
        penerima: await nomorWaKk(db, kk.id, { hubungan: "kepala" }),
        pesan: [
          "*Ciburial Eco Digital — Zakat*",
          "",
          `Assalamu'alaikum, ${k.judul} ${String(k.tanggal).slice(0, 10) === hariIni ? "hari ini" : "besok"}, ${fmtTanggal(String(k.tanggal).slice(0, 10))}${k.jam_mulai ? ` pukul ${String(k.jam_mulai).slice(0, 5)} WIB` : ""}${k.lokasi ? ` di ${k.lokasi}` : ""}.`,
          "Zakat fitrah 2,0 kg beras per jiwa. Bawa e-KTP agar tercatat rapi.",
        ].join("\n"),
      });
    }
    hasil.push(await kirimBanyak(db, "zakat", daftar, oleh));
  }
  return hasil;
}

/** Agenda E-Voting yang mulai besok/hari ini atau tutup hari ini → warga 18+. */
async function pengingatEvoting(db: SupabaseClient, oleh: string): Promise<RingkasanPengingat[]> {
  const hariIni = hariWib();
  const { data: votings } = await db
    .from("voting")
    .select("id, judul, deskripsi, status, tgl_mulai, tgl_selesai")
    .eq("status", "aktif")
    .limit(20);
  const hasil: RingkasanPengingat[] = [];
  for (const v of (votings ?? []) as any[]) {
    if (metaAgenda(v).terhapus) continue;
    const { mulai, selesai } = rentangJadwal(v);
    const tglMulai = mulai ? hariWib(new Date(mulai)) : String(v.tgl_mulai ?? "").slice(0, 10);
    const tglSelesai = selesai ? hariWib(new Date(selesai)) : String(v.tgl_selesai ?? "").slice(0, 10);
    const fase = tglMulai === hariIni || tglMulai === geserHari(hariIni, 1)
      ? "mulai" : tglSelesai === hariIni ? "tutup" : null;
    if (!fase) continue;
    const { data: anggota } = await db
      .from("anggota_kk")
      .select("id, kk_id, nama, tgl_lahir, no_wa")
      .limit(5000);
    const daftar = [];
    for (const a of (anggota ?? []) as any[]) {
      const umur = umurOrNull(a.tgl_lahir);
      if (umur === null || umur < 18) continue;
      daftar.push({
        kunci: `evoting:${v.id}:${fase}:${a.id}:${hariIni}`,
        penerima: await nomorWaKk(db, a.kk_id, {
          anggotaId: a.id, nama: a.nama, nomorSendiri: a.no_wa,
        }),
        pesan: [
          "*Ciburial Eco Digital — E-Voting*",
          "",
          fase === "mulai"
            ? `Assalamu'alaikum, pemilihan "${v.judul}" ${tglMulai === hariIni ? "dibuka hari ini" : "dibuka besok"} (${fmtTanggal(tglMulai)}).`
            : `Assalamu'alaikum, pemilihan "${v.judul}" ditutup hari ini (${fmtTanggal(tglSelesai)}).`,
          "Satu orang satu suara, cukup tempel e-KTP di bilik suara. Pilihanmu rahasia.",
        ].join("\n"),
      });
    }
    hasil.push(await kirimBanyak(db, "evoting", daftar, oleh));
  }
  return hasil;
}

/** Jalankan semua pengingat hari ini. Aman diulang: dedupe per kunci. */
export async function jalankanPengingatWa(
  db: SupabaseClient,
  dikirimOleh: string
): Promise<RingkasanPengingat[]> {
  const hasil: RingkasanPengingat[] = [];
  // Siaran keamanan menjelang malam: hanya jalan pada cron 18.30 WIB
  // dan hanya bila admin mengaktifkannya (hari + isi diatur admin).
  try {
    const keamanan = await jalankanSiaranKeamananTerjadwal(db, dikirimOleh);
    if (keamanan.jalan || keamanan.terkirim > 0) {
      hasil.push({
        layanan: "keamanan", calon: keamanan.tujuan, terkirim: keamanan.terkirim,
        sudahPernah: 0, tanpaNomor: 0, logBelumAda: false,
      });
    }
  } catch (e) {
    console.error("Siaran keamanan gagal:", e instanceof Error ? e.message : e);
  }
  for (const fn of [pengingatPosyandu, pengingatRonda, pengingatZakat, pengingatEvoting]) {
    try {
      hasil.push(...(await fn(db, dikirimOleh)));
    } catch (e) {
      console.error("Pengingat WA gagal sebagian:", e instanceof Error ? e.message : e);
    }
  }
  return hasil;
}
