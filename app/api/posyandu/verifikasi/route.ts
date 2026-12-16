// POST /api/posyandu/verifikasi { nfc_id }
// Balas nama ibu + daftar anak milik KK-nya saja (nama, jenis kelamin,
// umur dalam bulan). Tanpa tanggal lahir, no WA, atau data KK lain.
// Kehadiran hari ini memberi poin posyandu kanonis (15, sekali per orang
// per hari WIB, kelompok sumber yang sama dengan timbangan & admin).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimitedKartu, readJson, serverError, tooMany } from "@/lib/api-guard";
import {
  cariWargaByNfc, hariWib, tambahPoinHarianDetail, SUMBER_POIN_POSYANDU,
} from "@/lib/warga-server";
import { jadwalPosyanduTerdekat, riwayatAnakUntukIbu } from "@/lib/posyandu-server";

const POIN_POSYANDU = 15;

function umurBulan(tglLahir: string | null): number {
  if (!tglLahir) return 0;
  const lahir = new Date(tglLahir);
  if (Number.isNaN(lahir.getTime())) return 0;
  const [ky, km, kd] = hariWib().split("-").map(Number);
  let bulan = (ky - lahir.getUTCFullYear()) * 12 + (km - (lahir.getUTCMonth() + 1));
  if (kd < lahir.getUTCDate()) bulan--;
  return Math.max(0, bulan);
}

export async function POST(req: NextRequest) {
  if (await rateLimitedKartu(req, "posyandu-verifikasi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("Kartu tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const ibu = await cariWargaByNfc(db, nfcId);
    if (!ibu) return notFound("Kartu Bunda belum terdaftar.");

    const { data: anak } = await db
      .from("anak_posyandu")
      .select("id, nama, jenis_kelamin, tgl_lahir")
      .eq("kk_id", ibu.kk_id)
      .order("nama");

    const hasilPoin = await tambahPoinHarianDetail(db, {
      anggotaId: ibu.id,
      kkId: ibu.kk_id,
      jumlah: POIN_POSYANDU,
      sumber: "posyandu",
      kelompokSumber: SUMBER_POIN_POSYANDU,
      keterangan: `Kunjungan Posyandu — ${hariWib()}`,
    });

    // Riwayat anak sendiri (baca saja): grafik, timbangan, imunisasi,
    // layanan, rujukan. Ibu tidak punya jalur mengubah data ini.
    const anakLengkap = await Promise.all((anak ?? []).map(async (a) => ({
      id: a.id,
      nama: a.nama,
      jenis_kelamin: a.jenis_kelamin,
      umur_bulan: umurBulan(a.tgl_lahir),
      umur_hari: a.tgl_lahir ? Math.max(0, Math.floor((Date.parse(hariWib()) - Date.parse(String(a.tgl_lahir).slice(0, 10))) / 86400000)) : 0,
      riwayat: await riwayatAnakUntukIbu(db, a as never),
    })));

    return NextResponse.json({
      ok: true,
      ibu: { nama: ibu.nama },
      poin: hasilPoin.diberi ? POIN_POSYANDU : 0,
      poin_sudah_hari_ini: hasilPoin.sudahHariIni,
      poin_dipause: !!hasilPoin.dipause,
      jadwal: await jadwalPosyanduTerdekat(db),
      anak: anakLengkap,
    });
  } catch {
    return serverError();
  }
}
