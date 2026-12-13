// POST /api/learning-hub/sesi { nfc_id, aktivitas }
// Catat sesi belajar + poin, diverifikasi ulang dari kartu di server.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, tambahPoinHarian } from "@/lib/warga-server";

const POIN_SESI = 25;

export async function POST(req: NextRequest) {
  if (rateLimited(req, "learning-sesi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const aktivitas = typeof body?.aktivitas === "string" ? body.aktivitas.trim().slice(0, 60) : "";
  if (!nfcId || !aktivitas) return badRequest("Data sesi tidak valid.");

  try {
    const db = getSupabaseAdmin();
    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga || warga.sumber !== "anggota") return notFound("Kartu tidak terdaftar.");

    const today = new Date().toISOString().split("T")[0];
    const { data: cek } = await db
      .from("sesi_learning").select("id")
      .eq("anggota_id", warga.id).eq("tanggal", today).eq("aktivitas", aktivitas).limit(1);
    if (cek && cek.length > 0) return NextResponse.json({ ok: true, poin: 0 });

    const { error } = await db.from("sesi_learning").insert({
      anggota_id: warga.id,
      kk_id: warga.kk_id,
      aktivitas,
      tanggal: today,
    });
    if (error) return serverError("Gagal mencatat sesi.");

    const diberi = await tambahPoinHarian(db, {
      anggotaId: warga.id,
      kkId: warga.kk_id,
      jumlah: POIN_SESI,
      sumber: "learning_hub",
      keterangan: `Sesi: ${aktivitas}`,
      sekaliPerHari: false, // dedupe per aktivitas di atas, pola lama
    });
    return NextResponse.json({ ok: true, poin: diberi ? POIN_SESI : 0 });
  } catch {
    return serverError();
  }
}
