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

// Perkiraan status gizi yang sama dengan kiosk lama.
function statusGizi(bb: number, bulan: number): { status: string; label: string; color: string } {
  const ideal = bulan <= 12 ? bulan * 0.65 + 3 : 6 + (bulan - 12) * 0.22;
  const r = bb / ideal;
  if (r >= 1.1) return { status: "lebih", label: "Gizi Lebih", color: "#F59E0B" };
  if (r >= 0.9) return { status: "normal", label: "Gizi Baik", color: "#10B981" };
  if (r >= 0.75) return { status: "kurang", label: "Gizi Kurang", color: "#F97316" };
  return { status: "buruk", label: "Gizi Buruk", color: "#EF4444" };
}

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
      .select("id, kk_id, nama, tgl_lahir")
      .eq("id", anakId)
      .maybeSingle();
    if (!anak || anak.kk_id !== ibu.kk_id) return notFound("Data anak tidak ditemukan untuk kartu ini.");

    const penerimaId = await penerimaPoin(db, { anggotaId: ibu.id, kkId: ibu.kk_id });
    const gz = statusGizi(bb, umurBulan(anak.tgl_lahir));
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

    return NextResponse.json({
      ok: true,
      status_gizi: gz,
      poin: hasilPoin.diberi ? POIN_POSYANDU : 0,
      poin_sudah_hari_ini: hasilPoin.sudahHariIni,
    });
  } catch {
    return serverError();
  }
}
