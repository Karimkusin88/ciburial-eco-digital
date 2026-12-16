// lib/wa-warga-server.ts — HANYA server. Satu sumber nomor WhatsApp
// warga, dengan pemisahan tegas (keputusan Ubay 16 Des 2026):
//   - PRIBADI per warga: pengingat (Posyandu H-1, Ronda, Zakat,
//     E-Voting), laporan sesudah Posyandu, kabar tukar poin. Satu
//     pesan per orang/KK lewat kirimPengingatWa + kunci dedupe.
//   - SIARAN MASSAL: hanya dua jalur terkendali admin — darurat
//     (kebakaran dll) lewat siaranDaruratWa wajib ketik KIRIM DARURAT,
//     dan pengingat keamanan menjelang malam lewat siaranKeamananWa
//     yang aktif/hari/isi pesannya diatur admin, maksimal sekali
//     sehari untuk yang terjadwal. semuaPenerimaWa hanya untuk dua itu.
//
// Sumber nomor (urut prioritas):
//   1. anggota_kk.no_wa orangnya sendiri
//   2. anggota_kk.no_wa pasangan/kepala dalam KK yang sama
//   3. keluarga.no_wa
// Nomor tidak pernah dikirim ke browser; pemanggil hanya menerima
// hitungan terkirim/gagal dan empat digit terakhir untuk log.

import type { SupabaseClient } from "@supabase/supabase-js";
import { kirimWa, waSiap } from "@/lib/wa-server";
import { waKanonis } from "@/lib/pembeli-server";

if (typeof window !== "undefined") throw new Error("wa-warga-server hanya server.");

export { waKanonis, waSiap };

export type LayananWa =
  | "posyandu" | "ronda" | "zakat" | "tukar_poin" | "evoting" | "darurat"
  | "keamanan";

export interface PenerimaWa {
  /** Nomor kanonis 62… — hanya untuk server, jangan teruskan ke klien. */
  nomor: string;
  nama: string;
  anggotaId: string | null;
  kkId: string | null;
  rt: string;
}

const akhir4 = (nomor: string) => nomor.slice(-4);

/** Nomor WA satu anggota; fallback pasangan/kepala KK lalu keluarga. */
export async function nomorWaAnggota(
  db: SupabaseClient,
  anggotaId: string
): Promise<PenerimaWa | null> {
  const { data: anggota } = await db
    .from("anggota_kk")
    .select("id, kk_id, nama, no_wa, hubungan")
    .eq("id", anggotaId)
    .maybeSingle();
  if (!anggota) return null;
  return nomorWaKk(db, anggota.kk_id, {
    anggotaId: anggota.id,
    nama: anggota.nama,
    nomorSendiri: anggota.no_wa,
  });
}

/** Nomor WA untuk satu KK, utamakan hubungan tertentu bila diminta. */
export async function nomorWaKk(
  db: SupabaseClient,
  kkId: string,
  opts?: { anggotaId?: string | null; nama?: string; nomorSendiri?: string | null; hubungan?: string }
): Promise<PenerimaWa | null> {
  const sendiri = waKanonis(opts?.nomorSendiri ?? "");
  const [{ data: keluarga }, { data: anggota }] = await Promise.all([
    db.from("keluarga").select("id, kepala_keluarga, rt, no_wa").eq("id", kkId).maybeSingle(),
    db.from("anggota_kk").select("id, nama, no_wa, hubungan").eq("kk_id", kkId).order("nama"),
  ]);
  const rt = String(keluarga?.rt ?? "");
  if (sendiri) {
    return { nomor: sendiri, nama: opts?.nama ?? "", anggotaId: opts?.anggotaId ?? null, kkId, rt };
  }
  const rows = (anggota ?? []) as any[];
  const urutHubungan = opts?.hubungan
    ? [opts.hubungan, "istri", "kepala", "suami"]
    : ["istri", "kepala", "suami"];
  for (const hub of urutHubungan) {
    const cocok = rows.find((r) => r.hubungan === hub && waKanonis(r.no_wa ?? ""));
    if (cocok) {
      return { nomor: waKanonis(cocok.no_wa), nama: cocok.nama, anggotaId: cocok.id, kkId, rt };
    }
  }
  const lain = rows.find((r) => waKanonis(r.no_wa ?? ""));
  if (lain) return { nomor: waKanonis(lain.no_wa), nama: lain.nama, anggotaId: lain.id, kkId, rt };
  const nomorKk = waKanonis(keluarga?.no_wa ?? "");
  if (nomorKk) {
    return { nomor: nomorKk, nama: keluarga?.kepala_keluarga ?? "", anggotaId: null, kkId, rt };
  }
  return null;
}

/**
 * Semua penerima unik dari data warga (anggota + keluarga), satu pesan
 * per nomor. KHUSUS siaran darurat — pengingat/laporan wajib pribadi
 * per warga dan tidak boleh memakai daftar ini. Nomor ganda
 * antaranggota/KK hanya dikirim sekali.
 */
export async function semuaPenerimaWa(db: SupabaseClient): Promise<PenerimaWa[]> {
  const [{ data: anggota }, { data: keluarga }] = await Promise.all([
    db.from("anggota_kk").select("id, kk_id, nama, no_wa").limit(5000),
    db.from("keluarga").select("id, kepala_keluarga, rt, no_wa").limit(5000),
  ]);
  const rtPerKk = new Map<string, string>(
    (keluarga ?? []).map((k: any) => [k.id, String(k.rt ?? "")])
  );
  const perNomor = new Map<string, PenerimaWa>();
  for (const a of (anggota ?? []) as any[]) {
    const nomor = waKanonis(a.no_wa ?? "");
    if (nomor && !perNomor.has(nomor)) {
      perNomor.set(nomor, {
        nomor, nama: a.nama, anggotaId: a.id, kkId: a.kk_id, rt: rtPerKk.get(a.kk_id) ?? "",
      });
    }
  }
  for (const k of (keluarga ?? []) as any[]) {
    const nomor = waKanonis(k.no_wa ?? "");
    if (nomor && !perNomor.has(nomor)) {
      perNomor.set(nomor, {
        nomor, nama: k.kepala_keluarga, anggotaId: null, kkId: k.id, rt: String(k.rt ?? ""),
      });
    }
  }
  return [...perNomor.values()];
}

export interface HasilKirimWa {
  terkirim: boolean;
  /** true bila kunci dedupe sudah pernah tercatat (tidak dikirim lagi). */
  sudahPernah: boolean;
  /** true bila tabel log belum dibuat (supabase/posyandu-wa.sql). */
  logBelumAda: boolean;
}

function tabelBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42P01" || error.code === "PGRST205" ||
    /wa_pengingat_log|siaran_darurat_log|layanan_posyandu|rujukan_posyandu/.test(error.message ?? "");
}

/**
 * Kirim pengingat sekali per kunci dedupe (mis.
 * "posyandu:jadwal:<id>:<anggota>:H-1"). Kunci dicatat SEBELUM kirim
 * supaya dua proses bersamaan tidak dobel; bila Fonnte menolak,
 * catatan ditandai gagal agar bisa dicoba lagi manual oleh admin.
 * Bila tabel log belum ada, pengingat terjadwal TIDAK dikirim
 * (anti-spam); kirim manual admin boleh memaksa dengan paksa=true.
 */
export async function kirimPengingatWa(
  db: SupabaseClient,
  opts: {
    kunci: string;
    layanan: LayananWa;
    penerima: PenerimaWa;
    pesan: string;
    dikirimOleh: string;
    paksa?: boolean;
  }
): Promise<HasilKirimWa> {
  const catat = await db.from("wa_pengingat_log").insert({
    kunci: opts.kunci,
    layanan: opts.layanan,
    anggota_id: opts.penerima.anggotaId,
    kk_id: opts.penerima.kkId,
    tujuan_akhir4: akhir4(opts.penerima.nomor),
    status: "mengirim",
    pesan_ringkas: opts.pesan.slice(0, 300),
    dikirim_oleh: opts.dikirimOleh,
  }).select("id").maybeSingle();

  if (catat.error) {
    if (tabelBelumAda(catat.error)) {
      if (!opts.paksa) return { terkirim: false, sudahPernah: false, logBelumAda: true };
    } else if (catat.error.code === "23505") {
      return { terkirim: false, sudahPernah: true, logBelumAda: false };
    } else if (!opts.paksa) {
      return { terkirim: false, sudahPernah: false, logBelumAda: false };
    }
  }

  const terkirim = await kirimWa(opts.penerima.nomor, opts.pesan);
  if (catat.data?.id) {
    await db.from("wa_pengingat_log")
      .update({ status: terkirim ? "terkirim" : "gagal" })
      .eq("id", catat.data.id);
    if (!terkirim) {
      // Lepas kunci agar percobaan berikutnya (manual/cron besok)
      // tidak terhalang catatan gagal.
      await db.from("wa_pengingat_log").delete().eq("id", catat.data.id);
    }
  }
  return { terkirim, sudahPernah: false, logBelumAda: !!catat.error && tabelBelumAda(catat.error) };
}

export interface HasilSiaran {
  tujuan: number;
  terkirim: number;
  gagal: number;
  logTersimpan: boolean;
}

/**
 * Siaran darurat ke semua nomor WA warga unik. Dicatat di
 * siaran_darurat_log (siapa, kapan, isi, hitungan). Pengiriman
 * dibatasi paralel kecil agar Fonnte tidak kewalahan.
 */
export async function siaranDaruratWa(
  db: SupabaseClient,
  opts: { kejadian: string; lokasi?: string; pesan: string; dikirimOleh: string }
): Promise<HasilSiaran> {
  const penerima = await semuaPenerimaWa(db);
  let terkirim = 0;
  const antre = [...penerima];
  async function pekerja() {
    for (;;) {
      const p = antre.shift();
      if (!p) return;
      if (await kirimWa(p.nomor, opts.pesan)) terkirim++;
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, penerima.length || 1) }, pekerja));
  const hasil: HasilSiaran = {
    tujuan: penerima.length,
    terkirim,
    gagal: penerima.length - terkirim,
    logTersimpan: false,
  };
  const { error } = await db.from("siaran_darurat_log").insert({
    kejadian: opts.kejadian.slice(0, 200),
    lokasi: (opts.lokasi ?? "").slice(0, 200) || null,
    pesan: opts.pesan.slice(0, 1000),
    dikirim_oleh: opts.dikirimOleh,
    jumlah_tujuan: hasil.tujuan,
    jumlah_terkirim: hasil.terkirim,
    jumlah_gagal: hasil.gagal,
  });
  hasil.logTersimpan = !error;
  if (error) console.error("Log siaran darurat gagal disimpan:", error.message);
  return hasil;
}

export interface HasilSiaranKeamanan extends HasilSiaran {
  sudahPernah: boolean;
  logBelumAda: boolean;
}

/**
 * Siaran pengingat keamanan rumah menjelang malam ke semua nomor WA
 * warga unik. Yang terjadwal diklaim dulu di siaran_keamanan_log
 * (unik per tanggal) supaya tidak pernah terkirim dua kali sehari;
 * bila tabel log belum ada, yang terjadwal TIDAK dikirim (anti-spam),
 * sedangkan kiriman manual admin yang disengaja tetap boleh jalan.
 */
export async function siaranKeamananWa(
  db: SupabaseClient,
  opts: { pesan: string; dikirimOleh: string; sumber: "jadwal" | "manual"; tanggal: string }
): Promise<HasilSiaranKeamanan> {
  let logId: string | null = null;
  let logBelumAda = false;
  const klaim = await db.from("siaran_keamanan_log").insert({
    tanggal: opts.tanggal,
    sumber: opts.sumber,
    pesan: opts.pesan.slice(0, 1000),
    dikirim_oleh: opts.dikirimOleh,
  }).select("id").maybeSingle();
  if (klaim.error) {
    if (klaim.error.code === "23505") {
      return { tujuan: 0, terkirim: 0, gagal: 0, logTersimpan: true, sudahPernah: true, logBelumAda: false };
    }
    logBelumAda = klaim.error.code === "42P01" || klaim.error.code === "PGRST205" ||
      /siaran_keamanan_log/.test(klaim.error.message ?? "");
    if (opts.sumber === "jadwal") {
      return { tujuan: 0, terkirim: 0, gagal: 0, logTersimpan: false, sudahPernah: false, logBelumAda };
    }
  } else {
    logId = klaim.data?.id ?? null;
  }

  const penerima = await semuaPenerimaWa(db);
  let terkirim = 0;
  const antre = [...penerima];
  async function pekerja() {
    for (;;) {
      const p = antre.shift();
      if (!p) return;
      if (await kirimWa(p.nomor, opts.pesan)) terkirim++;
    }
  }
  await Promise.all(Array.from({ length: Math.min(5, penerima.length || 1) }, pekerja));
  const hasil: HasilSiaranKeamanan = {
    tujuan: penerima.length,
    terkirim,
    gagal: penerima.length - terkirim,
    logTersimpan: !!logId,
    sudahPernah: false,
    logBelumAda,
  };
  if (logId) {
    const { error } = await db.from("siaran_keamanan_log").update({
      jumlah_tujuan: hasil.tujuan,
      jumlah_terkirim: hasil.terkirim,
      jumlah_gagal: hasil.gagal,
    }).eq("id", logId);
    hasil.logTersimpan = !error;
  }
  return hasil;
}
