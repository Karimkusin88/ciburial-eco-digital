// lib/posyandu-server.ts — HANYA server. Jadwal Posyandu dari tabel
// kegiatan (kategori kesehatan, judul memuat "Posyandu") dan ringkasan
// anak untuk tampilan ibu (baca saja) serta pengingat WA.

import type { SupabaseClient } from "@supabase/supabase-js";
import { hariWib } from "@/lib/warga-server";
import { nilaiGiziWho, deteksiDuaT } from "@/lib/posyandu-gizi";
import { JADWAL_IMUNISASI, labelLayananPosyandu } from "@/lib/posyandu";

if (typeof window !== "undefined") throw new Error("posyandu-server hanya server.");

export interface JadwalPosyandu {
  id: string;
  judul: string;
  tanggal: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  lokasi: string | null;
  deskripsi: string | null;
}

/** Jadwal Posyandu terdekat (hari ini ke depan), dari kalender kegiatan. */
export async function jadwalPosyanduTerdekat(
  db: SupabaseClient,
  batas = 3
): Promise<JadwalPosyandu[]> {
  const { data, error } = await db
    .from("kegiatan")
    .select("id, judul, tanggal, jam_mulai, jam_selesai, lokasi, deskripsi, kategori")
    .gte("tanggal", hariWib())
    .order("tanggal", { ascending: true })
    .limit(50);
  if (error || !data) return [];
  return (data as any[])
    .filter((k) => /posyandu/i.test(String(k.judul ?? "")))
    .slice(0, batas)
    .map((k) => ({
      id: k.id,
      judul: k.judul,
      tanggal: String(k.tanggal).slice(0, 10),
      jam_mulai: k.jam_mulai ?? null,
      jam_selesai: k.jam_selesai ?? null,
      lokasi: k.lokasi ?? null,
      deskripsi: k.deskripsi ?? null,
    }));
}

export function labelImunisasi(jenis: string): string {
  return JADWAL_IMUNISASI.find((j) => j.jenis === jenis)?.label ?? jenis;
}

/**
 * Riwayat satu anak untuk ibunya sendiri: timbangan + penilaian WHO,
 * imunisasi, layanan, rujukan. Baca saja — tidak ada jalur ubah dari
 * kiosk ibu. Tabel layanan/rujukan yang belum dibuat dilewati kosong.
 */
export async function riwayatAnakUntukIbu(
  db: SupabaseClient,
  anak: { id: string; nama: string; jenis_kelamin: string; tgl_lahir: string }
) {
  const [tk, imun, layanan, rujukan] = await Promise.all([
    db.from("tumbuh_kembang")
      .select("id, tanggal, bb_kg, tb_cm, lila_cm, lk_cm, catatan")
      .eq("anak_id", anak.id)
      .order("tanggal", { ascending: true })
      .limit(120),
    db.from("imunisasi")
      .select("id, jenis, tanggal_jadwal, tanggal_realisasi, status")
      .eq("anak_id", anak.id)
      .order("tanggal_jadwal", { ascending: true }),
    db.from("layanan_posyandu")
      .select("id, tanggal, jenis, catatan")
      .eq("anak_id", anak.id)
      .order("tanggal", { ascending: false })
      .limit(30),
    db.from("rujukan_posyandu")
      .select("id, tanggal, alasan, tujuan, status, tindak_lanjut")
      .eq("anak_id", anak.id)
      .order("tanggal", { ascending: false })
      .limit(10),
  ]);

  const timbangan = (tk.data ?? []).map((t: any) => {
    const nilai = nilaiGiziWho({
      jenisKelamin: anak.jenis_kelamin,
      tglLahir: anak.tgl_lahir,
      tanggal: t.tanggal,
      bbKg: Number(t.bb_kg),
      tbCm: t.tb_cm ? Number(t.tb_cm) : null,
    });
    return {
      id: t.id,
      tanggal: String(t.tanggal).slice(0, 10),
      bb_kg: Number(t.bb_kg),
      tb_cm: t.tb_cm ? Number(t.tb_cm) : null,
      lila_cm: t.lila_cm ? Number(t.lila_cm) : null,
      lk_cm: t.lk_cm ? Number(t.lk_cm) : null,
      catatan: t.catatan ?? null,
      umur_bulan: nilai.umurBulan,
      status: nilai.status,
      label: nilai.label,
      warna: nilai.warna,
      stunting: nilai.stunting,
      z_bb_u: nilai.bbU.z,
      z_tb_u: nilai.tbU?.z ?? null,
      z_bb_tb: nilai.bbTb?.z ?? null,
      ringkasan: nilai.ringkasan,
    };
  });

  return {
    timbangan,
    dua_t: deteksiDuaT(timbangan),
    imunisasi: (imun.data ?? []).map((i: any) => ({
      id: i.id,
      jenis: i.jenis,
      label: labelImunisasi(i.jenis),
      usia_bulan: JADWAL_IMUNISASI.find((j) => j.jenis === i.jenis)?.usia_bulan ?? null,
      tanggal_jadwal: i.tanggal_jadwal ? String(i.tanggal_jadwal).slice(0, 10) : null,
      tanggal_realisasi: i.tanggal_realisasi ? String(i.tanggal_realisasi).slice(0, 10) : null,
      status: i.status,
    })),
    layanan: layanan.error ? [] : (layanan.data ?? []).map((l: any) => ({
      id: l.id,
      tanggal: String(l.tanggal).slice(0, 10),
      jenis: l.jenis,
      label: labelLayananPosyandu(l.jenis),
      catatan: l.catatan ?? null,
    })),
    rujukan: rujukan.error ? [] : (rujukan.data ?? []).map((r: any) => ({
      id: r.id,
      tanggal: String(r.tanggal).slice(0, 10),
      alasan: r.alasan,
      tujuan: r.tujuan,
      status: r.status,
      tindak_lanjut: r.tindak_lanjut ?? null,
    })),
  };
}
