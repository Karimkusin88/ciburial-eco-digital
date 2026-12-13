// POST /api/ronda/absensi { nfc_id, jadwal_id }
// Verifikasi kartu + catat kehadiran + poin ronda, semua di server.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, tambahPoinHarian } from "@/lib/warga-server";

const POIN_RONDA = 30;

export async function POST(req: NextRequest) {
  if (rateLimited(req, "ronda-absensi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const jadwalId = parseUuid(body?.jadwal_id);
  if (!nfcId || !jadwalId) return badRequest("Kartu atau jadwal tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const { data: jadwal } = await db
      .from("jadwal_ronda").select("id").eq("id", jadwalId).maybeSingle();
    if (!jadwal) return notFound("Jadwal ronda tidak ditemukan.");

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");

    const { data: cek } = await db
      .from("absensi_ronda").select("id")
      .eq("jadwal_id", jadwalId).eq("kk_id", warga.kk_id).limit(1);
    if (cek && cek.length > 0) {
      return NextResponse.json(
        { ok: false, error: `${warga.nama} sudah tercatat hadir.`, nama: warga.nama },
        { status: 409 }
      );
    }

    const { error } = await db.from("absensi_ronda").insert({
      jadwal_id: jadwalId,
      kk_id: warga.kk_id,
      nama: warga.nama,
      metode: "nfc",
      status: "hadir",
    });
    if (error) return serverError("Gagal mencatat kehadiran. Coba lagi.");

    let poin = 0;
    if (warga.sumber === "anggota") {
      const diberi = await tambahPoinHarian(db, {
        anggotaId: warga.id,
        kkId: warga.kk_id,
        jumlah: POIN_RONDA,
        sumber: "ronda",
        keterangan: `Ronda malam — ${new Date().toLocaleDateString("id-ID")}`,
      });
      poin = diberi ? POIN_RONDA : 0;
    }

    return NextResponse.json({ ok: true, nama: warga.nama, poin });
  } catch {
    return serverError();
  }
}
