// lib/posyandu-laporan-wa-server.ts — HANYA server. Laporan WA
// PRIBADI sesudah Posyandu: begitu anak ditimbang atau dilayani
// (imunisasi, vitamin A, PMT, rujukan, dll), ibunya menerima pesan
// berisi data anaknya sendiri — berat, tinggi, status gizi WHO,
// imunisasi/layanan hari itu, dan jadwal berikutnya. Bukan siaran
// massal: satu pesan per ibu, nomor dari data warga (no_wa_ibu anak
// lebih dulu, lalu nomor WA KK), tidak pernah dikirim ke browser.
//
// Anti kirim dobel: kunci dedupe per peristiwa (id baris timbangan /
// imunisasi / layanan / rujukan) lewat wa_pengingat_log yang sama
// dengan pengingat terjadwal — klik dua kali atau percobaan ulang
// tidak mengirim pesan kedua. Hanya peristiwa HARI INI (WIB) yang
// dikabari; catatan susulan tanggal lampau tidak mengganggu ibu.
// Kegagalan kirim tidak pernah menggagalkan pencatatan layanan.

import type { SupabaseClient } from "@supabase/supabase-js";
import { hariWib } from "@/lib/warga-server";
import { kirimPengingatWa, nomorWaKk, waKanonis, type PenerimaWa } from "@/lib/wa-warga-server";
import { jadwalPosyanduTerdekat, labelImunisasi } from "@/lib/posyandu-server";
import { labelLayananPosyandu } from "@/lib/posyandu";
import { nilaiGiziWho, deteksiDuaT } from "@/lib/posyandu-gizi";

if (typeof window !== "undefined") throw new Error("posyandu-laporan-wa-server hanya server.");

export interface HasilLaporanWa {
  terkirim: boolean;
  sudahPernah: boolean;
  tanpaNomor: boolean;
  /** Peristiwa bukan hari ini — sengaja tidak dikabari. */
  dilewati: boolean;
}

const TIDAK: HasilLaporanWa = { terkirim: false, sudahPernah: false, tanpaNomor: false, dilewati: false };

function fmtTanggal(hari: string): string {
  return new Date(hari + "T00:00:00+07:00").toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  });
}

function fmtAngka(n: number): string {
  return String(n).replace(".", ",");
}

function labelUmur(bulan: number): string {
  if (!Number.isFinite(bulan) || bulan < 0) return "";
  const b = Math.floor(bulan);
  return b < 24 ? `${b} bulan` : `${Math.floor(b / 12)} tahun ${b % 12} bulan`;
}

/**
 * Susun + kirim laporan sesudah layanan untuk satu anak (atau satu KK
 * untuk layanan ibu hamil/nifas/KB tanpa anak). `kunciPeristiwa`
 * harus unik per peristiwa nyata, mis. "timbangan:<id>",
 * "imunisasi:<id>:2026-12-16", "layanan:<id>", "rujukan:<id>".
 */
export async function kirimLaporanPosyanduWa(
  db: SupabaseClient,
  opts: {
    anakId?: string | null;
    kkId?: string | null;
    kunciPeristiwa: string;
    tanggal: string;
    dikirimOleh: string;
  }
): Promise<HasilLaporanWa> {
  try {
    const tanggal = String(opts.tanggal).slice(0, 10);
    if (tanggal !== hariWib()) return { ...TIDAK, dilewati: true };

    let anak: any = null;
    if (opts.anakId) {
      const { data } = await db.from("anak_posyandu")
        .select("id, kk_id, nama, tgl_lahir, jenis_kelamin, nama_ibu, no_wa_ibu")
        .eq("id", opts.anakId).maybeSingle();
      anak = data;
      if (!anak) return TIDAK;
    }
    const kkId: string | null = anak?.kk_id ?? opts.kkId ?? null;
    if (!kkId) return TIDAK;

    // Penerima: nomor ibu yang tercatat di data anak lebih dulu,
    // lalu satu sumber nomor WA data warga (istri/kepala KK).
    let penerima: PenerimaWa | null = null;
    const nomorIbu = waKanonis(anak?.no_wa_ibu ?? "");
    if (nomorIbu) {
      penerima = { nomor: nomorIbu, nama: anak.nama_ibu ?? "", anggotaId: null, kkId, rt: "" };
    } else {
      penerima = await nomorWaKk(db, kkId, { hubungan: "istri" });
    }
    if (!penerima) return { ...TIDAK, tanpaNomor: true };

    const baris: string[] = ["*Karang Taruna Ciburial — Laporan Posyandu*", ""];
    const namaIbu = anak?.nama_ibu || penerima.nama;
    baris.push(
      `Assalamu'alaikum Bunda${namaIbu ? ` ${namaIbu}` : ""}, terima kasih sudah datang ke Posyandu Ciburial hari ini (${fmtTanggal(tanggal)}).` +
      (anak ? ` Ini laporan ${anak.nama} ya:` : " Ini laporan layanan Bunda hari ini:")
    );

    if (anak) {
      const [tk, imunHariIni, layananHariIni, rujukanAktif, imunBerikut] = await Promise.all([
        db.from("tumbuh_kembang")
          .select("tanggal, bb_kg, tb_cm, lila_cm, lk_cm")
          .eq("anak_id", anak.id).order("tanggal", { ascending: false }).limit(24),
        db.from("imunisasi")
          .select("jenis")
          .eq("anak_id", anak.id).eq("status", "sudah").eq("tanggal_realisasi", tanggal),
        db.from("layanan_posyandu")
          .select("jenis, catatan")
          .eq("anak_id", anak.id).eq("tanggal", tanggal),
        db.from("rujukan_posyandu")
          .select("alasan, tujuan, status, tanggal")
          .eq("anak_id", anak.id).neq("status", "selesai")
          .order("tanggal", { ascending: false }).limit(1),
        db.from("imunisasi")
          .select("jenis, tanggal_jadwal")
          .eq("anak_id", anak.id).eq("status", "belum")
          .order("tanggal_jadwal", { ascending: true }).limit(1),
      ]);

      const riwayat = (tk.data ?? []) as any[];
      const terakhir = riwayat[0];
      if (terakhir) {
        const nilai = nilaiGiziWho({
          jenisKelamin: anak.jenis_kelamin,
          tglLahir: anak.tgl_lahir,
          tanggal: String(terakhir.tanggal).slice(0, 10),
          bbKg: Number(terakhir.bb_kg),
          tbCm: terakhir.tb_cm ? Number(terakhir.tb_cm) : null,
        });
        const umur = labelUmur(nilai.umurBulan);
        baris.push("", `*${anak.nama}*${umur ? ` (${umur})` : ""}`);
        baris.push(`• Berat badan: ${fmtAngka(Number(terakhir.bb_kg))} kg`);
        if (terakhir.tb_cm) baris.push(`• Tinggi badan: ${fmtAngka(Number(terakhir.tb_cm))} cm`);
        if (terakhir.lila_cm) baris.push(`• Lingkar lengan: ${fmtAngka(Number(terakhir.lila_cm))} cm`);
        if (terakhir.lk_cm) baris.push(`• Lingkar kepala: ${fmtAngka(Number(terakhir.lk_cm))} cm`);
        baris.push(`• Status gizi (WHO): ${nilai.label}`);
        baris.push(`  ${nilai.ringkasan}`);
        const duaT = deteksiDuaT(riwayat.map((r) => ({
          tanggal: String(r.tanggal).slice(0, 10), bb_kg: Number(r.bb_kg),
        })));
        if (duaT.duaT) baris.push(`• Perhatian: ${duaT.keterangan}`);
        if (nilai.perluRujukan) {
          baris.push("• Kader menyarankan pemeriksaan lanjutan ke bidan/puskesmas ya, Bunda.");
        }
      } else {
        baris.push("", `*${anak.nama}* — belum ada catatan timbangan.`);
      }

      const imun = (imunHariIni.data ?? []) as any[];
      if (imun.length) {
        baris.push("", "Imunisasi hari ini:");
        for (const i of imun) baris.push(`• ${labelImunisasi(i.jenis)}`);
      }
      const layanan = (layananHariIni.error ? [] : layananHariIni.data ?? []) as any[];
      if (layanan.length) {
        baris.push("", "Layanan hari ini:");
        for (const l of layanan) {
          baris.push(`• ${labelLayananPosyandu(l.jenis)}${l.catatan ? ` — ${l.catatan}` : ""}`);
        }
      }
      const rujukan = (rujukanAktif.error ? [] : rujukanAktif.data ?? [])[0] as any;
      if (rujukan && String(rujukan.tanggal).slice(0, 10) === tanggal) {
        baris.push("", `Rujukan: ${rujukan.alasan} → ${rujukan.tujuan}. Mohon ditindaklanjuti ya, Bunda.`);
      }

      const berikut = (imunBerikut.data ?? [])[0] as any;
      if (berikut?.tanggal_jadwal) {
        baris.push("", `Imunisasi berikutnya: ${labelImunisasi(berikut.jenis)}, jadwal ${fmtTanggal(String(berikut.tanggal_jadwal).slice(0, 10))}.`);
      }
    } else {
      const { data: layanan } = await db.from("layanan_posyandu")
        .select("jenis, catatan")
        .eq("kk_id", kkId).is("anak_id", null).eq("tanggal", tanggal);
      const daftar = (layanan ?? []) as any[];
      if (daftar.length) {
        baris.push("", "Layanan hari ini:");
        for (const l of daftar) {
          baris.push(`• ${labelLayananPosyandu(l.jenis)}${l.catatan ? ` — ${l.catatan}` : ""}`);
        }
      }
    }

    const jadwalBerikut = (await jadwalPosyanduTerdekat(db, 5))
      .find((j) => j.tanggal > tanggal);
    if (jadwalBerikut) {
      baris.push(
        "",
        `Posyandu berikutnya: ${fmtTanggal(jadwalBerikut.tanggal)}` +
        `${jadwalBerikut.jam_mulai ? ` pukul ${String(jadwalBerikut.jam_mulai).slice(0, 5)} WIB` : ""}` +
        `${jadwalBerikut.lokasi ? ` di ${jadwalBerikut.lokasi}` : ""}. Jangan lupa bawa e-KTP dan Buku KIA ya.`
      );
    }
    baris.push("", "Sehat selalu untuk Bunda dan si kecil. — Kader Posyandu Ciburial");

    const hasil = await kirimPengingatWa(db, {
      kunci: `posyandu:laporan:${opts.kunciPeristiwa}`,
      layanan: "posyandu",
      penerima,
      pesan: baris.join("\n"),
      dikirimOleh: opts.dikirimOleh,
    });
    return { terkirim: hasil.terkirim, sudahPernah: hasil.sudahPernah, tanpaNomor: false, dilewati: false };
  } catch (e) {
    console.error("Laporan WA Posyandu gagal:", e instanceof Error ? e.message : e);
    return TIDAK;
  }
}
