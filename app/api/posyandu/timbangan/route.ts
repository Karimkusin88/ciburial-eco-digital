// POST /api/posyandu/timbangan { nfc_id, anak_id, bb_kg, tb_cm?, lila_cm?, lk_cm? }
// Server memverifikasi ulang kartu + kepemilikan anak sebelum mencatat
// tumbuh kembang. Poin posyandu kanonis (15, sekali per orang per hari
// WIB — sama dengan kunjungan/scan admin, tidak dobel). Penerima poin
// (anggota_id) + jumlahnya disimpan di baris timbangan bila kolomnya ada
// (supabase/poin-posyandu-ronda.sql) agar penghapusan bisa menarik poin
// dari orang yang benar.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import {
  cariWargaByNfc, hariWib, penerimaPoin, tambahPoinHarianDetail, SUMBER_POIN_POSYANDU,
} from "@/lib/warga-server";
import { nilaiGiziWho, deteksiDuaT } from "@/lib/posyandu-gizi";
import { kirimLaporanPosyanduWa } from "@/lib/posyandu-laporan-wa-server";

const POIN_POSYANDU = 15;



function angkaPositif(v: unknown, maks: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 && n <= maks ? n : null;
}

function kolomPenerimaBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /anggota_id|poin_diberi/.test(error.message ?? "");
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "posyandu-timbangan")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const anakId = parseUuid(body?.anak_id);
  const bb = angkaPositif(body?.bb_kg, 60);
  if (!nfcId || !anakId || bb === null) return badRequest("Data timbangan tidak valid.");
  const tb = body?.tb_cm == null ? null : angkaPositif(body.tb_cm, 200);
  const lila = body?.lila_cm == null ? null : angkaPositif(body.lila_cm, 60);
  const lk = body?.lk_cm == null ? null : angkaPositif(body.lk_cm, 80);
  if ((body?.tb_cm != null && tb === null) || (body?.lila_cm != null && lila === null) ||
      (body?.lk_cm != null && lk === null)) {
    return badRequest("Ukuran tambahan tidak valid.");
  }

  try {
    const db = getSupabaseAdmin();
    const ibu = await cariWargaByNfc(db, nfcId);
    if (!ibu) return notFound("Kartu Bunda belum terdaftar.");

    const { data: anak } = await db
      .from("anak_posyandu")
      .select("id, kk_id, nama, tgl_lahir, jenis_kelamin")
      .eq("id", anakId)
      .maybeSingle();
    if (!anak || anak.kk_id !== ibu.kk_id) return notFound("Data anak tidak ditemukan untuk kartu ini.");

    // Satu timbangan per anak per hari dari kiosk: cegah insert
    // palsu berulang yang mencemari status gizi dan men-spam WA ibu.
    // Koreksi data hari yang sama lewat admin kader.
    const { data: sudahHariIni } = await db
      .from("tumbuh_kembang")
      .select("id")
      .eq("anak_id", anak.id)
      .eq("tanggal", hariWib())
      .limit(1);
    if (sudahHariIni && sudahHariIni.length > 0) {
      return NextResponse.json(
        { ok: false, error: "Anak ini sudah ditimbang hari ini. Koreksi lewat kader/admin Posyandu." },
        { status: 409 }
      );
    }

    const penerimaId = await penerimaPoin(db, { anggotaId: ibu.id, kkId: ibu.kk_id });
    const nilai = nilaiGiziWho({ jenisKelamin: anak.jenis_kelamin, tglLahir: anak.tgl_lahir, tanggal: hariWib(), bbKg: bb, tbCm: tb });
    const gz = { status: nilai.status, label: nilai.label, color: nilai.warna };
    const baris = {
      anak_id: anak.id,
      tanggal: hariWib(),
      bb_kg: bb,
      tb_cm: tb,
      lila_cm: lila,
      lk_cm: lk,
      status_gizi: gz.status,
    };
    let simpan = await db.from("tumbuh_kembang")
      .insert({ ...baris, anggota_id: penerimaId, poin_diberi: 0 })
      .select("id").maybeSingle();
    if (simpan.error && kolomPenerimaBelumAda(simpan.error)) {
      simpan = await db.from("tumbuh_kembang").insert(baris).select("id").maybeSingle();
    }
    if (simpan.error || !simpan.data) return serverError("Gagal menyimpan timbangan. Coba lagi.");

    const hasilPoin = await tambahPoinHarianDetail(db, {
      anggotaId: ibu.id,
      kkId: ibu.kk_id,
      jumlah: POIN_POSYANDU,
      sumber: "posyandu",
      kelompokSumber: SUMBER_POIN_POSYANDU,
      keterangan: `Timbangan Posyandu — ${anak.nama} — ${hariWib()}`,
    });
    if (hasilPoin.diberi) {
      // Catat jumlah sebenarnya di baris asal (best-effort bila kolom ada).
      await db.from("tumbuh_kembang")
        .update({ anggota_id: hasilPoin.anggotaId, poin_diberi: POIN_POSYANDU })
        .eq("id", simpan.data.id);
    }

    const { data: riwayatBb } = await db.from("tumbuh_kembang")
      .select("tanggal, bb_kg").eq("anak_id", anak.id).order("tanggal");
    const duaT = deteksiDuaT((riwayatBb ?? []).map((r: any) => ({
      tanggal: String(r.tanggal).slice(0, 10), bb_kg: Number(r.bb_kg),
    })));

    // Laporan WA pribadi ke ibu (data anaknya sendiri, anti dobel
    // per baris timbangan). Gagal kirim tidak menggagalkan timbangan.
    const laporanWa = await kirimLaporanPosyanduWa(db, {
      anakId: anak.id,
      kunciPeristiwa: `timbangan:${simpan.data.id}`,
      tanggal: hariWib(),
      dikirimOleh: "kiosk-posyandu",
    });

    return NextResponse.json({
      ok: true,
      status_gizi: gz,
      penilaian: nilai,
      dua_t: duaT,
      poin: hasilPoin.diberi ? POIN_POSYANDU : 0,
      poin_sudah_hari_ini: hasilPoin.sudahHariIni,
      poin_dipause: !!hasilPoin.dipause,
      laporan_wa_terkirim: laporanWa.terkirim,
    });
  } catch {
    return serverError();
  }
}
