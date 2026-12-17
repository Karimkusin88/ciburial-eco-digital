// Pengingat WA terjadwal: GET dipanggil Vercel Cron (Bearer
// CRON_SECRET), POST dipanggil admin yang sudah masuk. Tanpa
// CRON_SECRET terpasang, jalur cron menolak — tidak terbuka publik.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { adminSessionFromRequest, sesiBoleh } from "@/lib/admin-auth";
import { jalankanPengingatWa } from "@/lib/pengingat-wa-server";
import { waSiap } from "@/lib/wa-warga-server";

async function jalan(oleh: string) {
  if (!isServiceRoleReady()) {
    return NextResponse.json({ ok: false, error: "Layanan tidak tersedia." }, { status: 503 });
  }
  if (!waSiap()) {
    return NextResponse.json({ ok: false, error: "Fonnte belum terpasang (FONNTE_API_KEY kosong)." }, { status: 503 });
  }
  const ringkasan = await jalankanPengingatWa(getSupabaseAdmin(), oleh);
  return NextResponse.json({ ok: true, ringkasan });
}

export async function GET(req: NextRequest) {
  const rahasia = process.env.CRON_SECRET;
  if (!rahasia || req.headers.get("authorization") !== `Bearer ${rahasia}`) {
    return NextResponse.json({ ok: false, error: "Tidak berwenang." }, { status: 401 });
  }
  return jalan("cron");
}

export async function POST(req: NextRequest) {
  const sesi = await adminSessionFromRequest(req);
  if (!sesi) return NextResponse.json({ ok: false, error: "Sesi admin tidak valid." }, { status: 401 });
  if (!sesiBoleh(sesi, ["layanan"]))
    return NextResponse.json({ ok: false, error: "Pengingat WA adalah tugas Layanan Warga." }, { status: 403 });
  return jalan(sesi.email);
}
