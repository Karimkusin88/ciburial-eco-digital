// /api/admin/darurat — tombol darurat admin.
// GET  : jumlah nomor WA warga unik + riwayat siaran terakhir.
// POST : { kejadian, lokasi?, pesan_tambahan?, konfirmasi }
//        konfirmasi wajib persis "KIRIM DARURAT" (anti kepencet).
//        Siaran WA Fonnte ke semua nomor data warga, tercatat
//        siapa mengirim dan kapan di siaran_darurat_log.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { catatAuditAdmin } from "@/lib/admin-audit";
import { readJson } from "@/lib/api-guard";
import { semuaPenerimaWa, siaranDaruratWa, waSiap } from "@/lib/wa-warga-server";

async function konteks(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  const balas = (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  return { sesi, balas };
}

export async function GET(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["utama"]))
    return balas({ ok: false, error: "Darurat khusus Admin Utama." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const db = getSupabaseAdmin();
  const penerima = await semuaPenerimaWa(db);
  const { data: riwayat, error } = await db
    .from("siaran_darurat_log")
    .select("id, kejadian, lokasi, dikirim_oleh, jumlah_tujuan, jumlah_terkirim, jumlah_gagal, created_at")
    .order("created_at", { ascending: false })
    .limit(20);
  return balas({
    ok: true,
    jumlah_nomor: penerima.length,
    fonnte_siap: waSiap(),
    log_siap: !error,
    riwayat: error ? [] : riwayat ?? [],
  });
}

export async function POST(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["utama"]))
    return balas({ ok: false, error: "Darurat khusus Admin Utama." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  if (!waSiap()) {
    return balas({ ok: false, error: "Fonnte belum terpasang (FONNTE_API_KEY kosong), siaran tidak bisa dikirim." }, 503);
  }
  const body = await readJson(req);
  const kejadian = typeof body?.kejadian === "string" ? body.kejadian.trim().slice(0, 200) : "";
  const lokasi = typeof body?.lokasi === "string" ? body.lokasi.trim().slice(0, 200) : "";
  const tambahan = typeof body?.pesan_tambahan === "string" ? body.pesan_tambahan.trim().slice(0, 500) : "";
  if (!kejadian) return balas({ ok: false, error: "Kejadian wajib diisi, mis. kebakaran di RT 02." }, 400);
  if (body?.konfirmasi !== "KIRIM DARURAT") {
    return balas({ ok: false, error: "Konfirmasi belum benar. Ketik KIRIM DARURAT untuk mengirim siaran." }, 400);
  }

  const waktu = new Date().toLocaleString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
    hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta",
  });
  const pesan = [
    "🚨 *DARURAT — Ciburial* 🚨",
    "",
    `*${kejadian}*${lokasi ? `\nLokasi: ${lokasi}` : ""}`,
    "",
    "Warga diminta segera berkumpul dan membantu. Utamakan keselamatan: jauhkan anak dan lansia dari titik bahaya, jangan masuk area berbahaya sendirian.",
    ...(tambahan ? ["", tambahan] : []),
    "",
    `Disiarkan admin Ciburial, ${waktu} WIB.`,
  ].join("\n");

  catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: "darurat:kirim", target: lokasi || "Ciburial" });
  const hasil = await siaranDaruratWa(getSupabaseAdmin(), {
    kejadian, lokasi, pesan, dikirimOleh: sesi.email,
  });
  return balas({
    ok: true,
    ...hasil,
    msg: `Siaran darurat terkirim ke ${hasil.terkirim} dari ${hasil.tujuan} nomor warga${hasil.gagal ? `, ${hasil.gagal} gagal` : ""}.${hasil.logTersimpan ? "" : " Catatan log belum tersimpan; hubungi Admin Utama."}`,
  });
}
