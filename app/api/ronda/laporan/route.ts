// POST /api/ronda/laporan { absensi_id, jenis, isi, lokasi }
// Laporan kejadian patroli dari kiosk sesudah petugas absen: absensi_id
// (uuid hasil tap) menjadi bukti ia memang petugas hadir malam itu,
// jadi form publik tidak bisa diisi sembarang orang. Admin mencatat
// laporan lewat /api/ronda/admin.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, notFound, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { JENIS_LAPORAN_RONDA, tabelRondaBelumAda } from "@/lib/ronda-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "ronda-laporan", 10)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  const body = await readJson(req);
  const absensiId = parseUuid(body?.absensi_id);
  const jenis = typeof body?.jenis === "string" ? body.jenis : "";
  const isi = typeof body?.isi === "string" ? body.isi.trim().slice(0, 500) : "";
  const lokasi = typeof body?.lokasi === "string" ? body.lokasi.trim().slice(0, 160) : "";
  if (!absensiId) return badRequest("Absen dulu dengan e-KTP sebelum membuat laporan.");
  if (!(JENIS_LAPORAN_RONDA as readonly string[]).includes(jenis)) {
    return badRequest("Jenis laporan tidak valid.");
  }
  if (isi.length < 5) return badRequest("Isi laporan terlalu singkat.");

  try {
    const db = getSupabaseAdmin();
    let q = await db
      .from("absensi_ronda")
      .select("id, jadwal_id, kk_id, nama, anggota_id, waktu_tap")
      .eq("id", absensiId).maybeSingle();
    if (q.error && /anggota_id/.test(q.error.message ?? "")) {
      q = await db
        .from("absensi_ronda")
        .select("id, jadwal_id, kk_id, nama, waktu_tap")
        .eq("id", absensiId).maybeSingle() as typeof q;
    }
    const absensi: any = q.data;
    if (!absensi) return notFound("Absensi tidak ditemukan. Tempel e-KTP dulu.");
    // Laporan hanya untuk ronda yang sedang/baru berjalan (24 jam).
    if (Date.now() - new Date(absensi.waktu_tap).getTime() > 24 * 3600_000) {
      return NextResponse.json(
        { ok: false, error: "Laporan hanya bisa dibuat pada malam ronda yang sama." },
        { status: 403 }
      );
    }

    const { data, error } = await db.from("laporan_ronda").insert({
      jadwal_id: absensi.jadwal_id,
      anggota_id: absensi.anggota_id ?? null,
      kk_id: absensi.kk_id,
      nama: absensi.nama,
      jenis, isi, lokasi: lokasi || null,
      status: "baru",
      dicatat_oleh: absensi.nama,
    }).select("id").maybeSingle();
    if (error) {
      if (tabelRondaBelumAda(error)) {
        return serverError("Fitur laporan ronda belum aktif. Hubungi admin.");
      }
      return serverError("Gagal menyimpan laporan. Coba lagi.");
    }
    return NextResponse.json({ ok: true, id: data?.id, msg: "Laporan kejadian tercatat. Terima kasih." });
  } catch {
    return serverError();
  }
}
