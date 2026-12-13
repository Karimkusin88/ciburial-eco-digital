// POST /api/posyandu/timbangan { nfc_id, anak_id, bb_kg, tb_cm?, lila_cm?, lk_cm? }
// Server memverifikasi ulang kartu + kepemilikan anak sebelum mencatat
// tumbuh kembang dan memberi poin timbangan (sekali per hari).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, tambahPoinHarian } from "@/lib/warga-server";

const POIN_POSYANDU = 15;

function umurBulan(tglLahir: string | null): number {
  if (!tglLahir) return 0;
  const lahir = new Date(tglLahir);
  if (Number.isNaN(lahir.getTime())) return 0;
  return Math.max(0, Math.floor((Date.now() - lahir.getTime()) / (1000 * 60 * 60 * 24 * 30)));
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

    const gz = statusGizi(bb, umurBulan(anak.tgl_lahir));
    const { error } = await db.from("tumbuh_kembang").insert({
      anak_id: anak.id,
      tanggal: new Date().toISOString().split("T")[0],
      bb_kg: bb,
      tb_cm: tb,
      lila_cm: lila,
      lk_cm: lk,
      status_gizi: gz.status,
    });
    if (error) return serverError("Gagal menyimpan timbangan. Coba lagi.");

    let poinDiberi = false;
    if (ibu.sumber === "anggota") {
      poinDiberi = await tambahPoinHarian(db, {
        anggotaId: ibu.id,
        kkId: ibu.kk_id,
        jumlah: POIN_POSYANDU,
        sumber: "posyandu_timbangan",
        keterangan: `Timbangan Si Kecil — ${anak.nama}`,
      });
    }

    return NextResponse.json({ ok: true, status_gizi: gz, poin: poinDiberi ? POIN_POSYANDU : 0 });
  } catch {
    return serverError();
  }
}
