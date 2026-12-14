// POST /api/zakat/ambil { nfc_id, tipe: "zakat_beras" | "santunan_uang" }
// Jumlah jatah dihitung server dari data keluarga; browser tidak
// menentukan jumlah dan tidak menyentuh tabel pengambilan_zakat.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { statusZakatByNfc, tahunIniWib } from "@/lib/zakat-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "zakat-ambil")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const tipe = body?.tipe;
  if (!nfcId || (tipe !== "zakat_beras" && tipe !== "santunan_uang")) {
    return badRequest("Data pengambilan tidak valid.");
  }
  // Penyerahan hanya dicatat setelah amil menegaskan di layar kiosk.
  if (body?.konfirmasi_amil !== true) {
    return badRequest("Konfirmasi amil wajib ditegaskan sebelum penyerahan dicatat.");
  }

  try {
    const db = getSupabaseAdmin();
    const status = await statusZakatByNfc(db, nfcId);
    if (!status) return notFound("Kartu tidak terdata.");

    let jumlah: number;
    if (tipe === "zakat_beras") {
      if (!status.isMustahiq) {
        return NextResponse.json({ ok: false, error: "Keluarga ini tidak terdaftar sebagai penerima zakat beras." }, { status: 403 });
      }
      if (status.sudahAmbilBeras) {
        return NextResponse.json({ ok: false, error: "Jatah beras sudah diambil." }, { status: 409 });
      }
      jumlah = status.totalJatahBeras;
    } else {
      if (status.yatimCount === 0) {
        return NextResponse.json({ ok: false, error: "Tidak ada santunan yatim untuk keluarga ini." }, { status: 403 });
      }
      if (status.sudahAmbilUang) {
        return NextResponse.json({ ok: false, error: "Santunan sudah diambil." }, { status: 409 });
      }
      jumlah = status.totalSantunanUang;
    }

    const { error } = await db.from("pengambilan_zakat").insert({
      kk_id: status.kk_id,
      tahun: tahunIniWib(),
      tipe,
      jumlah,
    });
    if (error) return serverError("Gagal mencatat penyerahan. Coba lagi.");

    return NextResponse.json({ ok: true, jumlah });
  } catch {
    return serverError();
  }
}
