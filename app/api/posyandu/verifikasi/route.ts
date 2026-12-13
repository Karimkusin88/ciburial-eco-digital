// POST /api/posyandu/verifikasi { nfc_id }
// Balas nama ibu + daftar anak milik KK-nya saja (nama, jenis kelamin,
// umur dalam bulan). Tanpa tanggal lahir, no WA, atau data KK lain.
// Kunjungan hari ini dicatat +5 poin (sekali per hari, pola lama).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, tambahPoinHarian } from "@/lib/warga-server";

function umurBulan(tglLahir: string | null): number {
  if (!tglLahir) return 0;
  const lahir = new Date(tglLahir);
  if (Number.isNaN(lahir.getTime())) return 0;
  const kini = new Date();
  let bulan = (kini.getFullYear() - lahir.getFullYear()) * 12 + (kini.getMonth() - lahir.getMonth());
  if (kini.getDate() < lahir.getDate()) bulan--;
  return Math.max(0, bulan);
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "posyandu-verifikasi")) return tooMany();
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

    if (ibu.sumber === "anggota") {
      await tambahPoinHarian(db, {
        anggotaId: ibu.id,
        kkId: ibu.kk_id,
        jumlah: 5,
        sumber: "posyandu_kunjungan",
        keterangan: `Kunjungan Kiosk Posyandu — ${new Date().toISOString().split("T")[0]}`,
      });
    }

    return NextResponse.json({
      ok: true,
      ibu: { nama: ibu.nama },
      anak: (anak ?? []).map((a) => ({
        id: a.id,
        nama: a.nama,
        jenis_kelamin: a.jenis_kelamin,
        umur_bulan: umurBulan(a.tgl_lahir),
      })),
    });
  } catch {
    return serverError();
  }
}
