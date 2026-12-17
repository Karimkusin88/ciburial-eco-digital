// POST /api/ronda/generate { days } — buat jadwal ronda RW untuk `days`
// hari ke depan (1-62), melewati tanggal yang sudah punya jadwal.
// GET  /api/ronda/generate — cek jadwal hari ini (WIB).
// Keduanya WAJIB sesi admin dan berjalan dengan service role; dulu route
// ini terbuka untuk siapa pun dengan anon key (bisa spam jadwal).
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";
import {
  ambilRegu, reguUntukTanggal, terapkanReguKeJadwal, terapkanReguMendatang,
} from "@/lib/ronda-server";

const MAKS_HARI = 62;

/** Selesaikan sesi admin (termasuk refresh diam-diam) + pembuat balasan
 *  yang selalu menulis cookie token baru bila refresh terjadi. */
async function sesiAdmin(req: NextRequest) {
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

function tolak(balas: (b: Record<string, unknown>, s?: number) => NextResponse,
               pesan: string, status: number) {
  // message + error dua-duanya: pemanggil lama membaca data.message.
  return balas({ success: false, message: pesan, error: pesan }, status);
}

/** Tanggal hari ini di Asia/Jakarta sebagai {y, m, d}. */
function hariIniWib(): { y: number; m: number; d: number } {
  const bagian = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta", year: "numeric", month: "numeric", day: "numeric",
  }).formatToParts(new Date());
  const ambil = (t: string) => Number(bagian.find((b) => b.type === t)?.value);
  return { y: ambil("year"), m: ambil("month"), d: ambil("day") };
}

/** YYYY-MM-DD untuk hari ini (WIB) + `plus` hari. */
function tanggalWib(plus: number): string {
  const { y, m, d } = hariIniWib();
  return new Date(Date.UTC(y, m - 1, d + plus)).toISOString().split("T")[0];
}

export async function POST(req: NextRequest) {
  const { sesi, balas } = await sesiAdmin(req);
  if (!sesi) return tolak(balas, "Sesi admin tidak valid.", 401);
  if (!sesiBoleh(sesi, ["layanan"])) return tolak(balas, "Tugas ini di luar portal Anda.", 403);
  if (!isServiceRoleReady()) return tolak(balas, "Layanan sedang tidak tersedia. Coba lagi nanti.", 503);

  const body = await readJson(req);
  if (!body) return tolak(balas, "Permintaan tidak valid.", 400);
  // days boleh kosong (= 1 hari, pemanggil lama); bila diisi wajib
  // bilangan bulat 1-62. String/pecahan/negatif/raksasa ditolak.
  const days = body.days === undefined ? 1 : body.days;
  if (typeof days !== "number" || !Number.isInteger(days) || days < 1 || days > MAKS_HARI) {
    return tolak(balas, `Jumlah hari harus bilangan bulat 1-${MAKS_HARI}.`, 400);
  }

  try {
    const db = getSupabaseAdmin();
    const tanggalList = Array.from({ length: days }, (_, i) => tanggalWib(i));

    const { data: existing, error: cekError } = await db
      .from("jadwal_ronda").select("tanggal").in("tanggal", tanggalList);
    if (cekError) return tolak(balas, "Gagal memeriksa jadwal yang sudah ada.", 500);
    const sudahAda = new Set((existing ?? []).map((r) => r.tanggal as string));

    const jadwalBaru = tanggalList
      .filter((tanggal) => !sudahAda.has(tanggal))
      .map((tanggal) => ({ tanggal, rt: "RW", jam_mulai: "21:00", jam_selesai: "04:00" }));
    const skipped = days - jadwalBaru.length;

    if (jadwalBaru.length === 0) {
      // Jadwal sudah ada semua: tetap isi petugas regu bergilir untuk
      // jadwal mendatang yang belum punya petugas.
      const isi = await terapkanReguMendatang(db, sesi.email);
      return balas({
        success: true,
        message: isi.jadwalDiisi > 0
          ? `Semua jadwal ${days} hari sudah ada; ${isi.jadwalDiisi} jadwal diisi petugas regu bergilir.`
          : `Semua jadwal ${days} hari sudah ada dan sudah punya petugas.`,
        jadwal: [],
        count: 0,
      });
    }

    const { data: insertedJadwal, error: insertError } = await db
      .from("jadwal_ronda").insert(jadwalBaru)
      .select("id,tanggal,rt,jam_mulai,jam_selesai");
    if (insertError) return tolak(balas, "Gagal membuat jadwal ronda.", 500);

    // Regu bergilir + snapshot petugas untuk jadwal baru.
    const { regu, belumAda } = await ambilRegu(db);
    const aktif = regu.filter((r) => r.aktif && r.anggota.length > 0);
    let denganPetugas = 0;
    if (!belumAda && aktif.length) {
      for (const j of insertedJadwal ?? []) {
        const reguMalam = reguUntukTanggal(aktif, j.tanggal);
        if (!reguMalam) continue;
        const hasil = await terapkanReguKeJadwal(db, j, reguMalam, sesi.email);
        if (hasil.ok) denganPetugas++;
      }
    }

    return balas({
      success: true,
      message: `Jadwal ronda ${days} hari berhasil di-generate${skipped > 0 ? ` (${skipped} hari skip)` : ""}` +
        (denganPetugas > 0
          ? `, ${denganPetugas} malam langsung terisi petugas regu bergilir.`
          : belumAda
            ? ". Tabel regu belum dibuat, petugas belum terisi."
            : ". Belum ada regu berisi anggota, petugas belum terisi."),
      jadwal: insertedJadwal,
      count: insertedJadwal?.length || 0,
    }, 201);
  } catch {
    return tolak(balas, "Gagal membuat jadwal ronda.", 500);
  }
}

// GET untuk check status jadwal hari ini.
export async function GET(req: NextRequest) {
  const { sesi, balas } = await sesiAdmin(req);
  if (!sesi) return tolak(balas, "Sesi admin tidak valid.", 401);
  if (!sesiBoleh(sesi, ["layanan"])) return tolak(balas, "Tugas ini di luar portal Anda.", 403);
  if (!isServiceRoleReady()) return tolak(balas, "Layanan sedang tidak tersedia. Coba lagi nanti.", 503);

  try {
    const today = tanggalWib(0);
    const { data: jadwal, error } = await getSupabaseAdmin()
      .from("jadwal_ronda")
      .select("id,tanggal,rt,jam_mulai,jam_selesai")
      .eq("tanggal", today)
      .order("rt");
    if (error) return tolak(balas, "Gagal memeriksa jadwal ronda.", 500);

    if (jadwal && jadwal.length > 0) {
      return balas({
        success: true,
        message: `Jadwal untuk ${today} sudah ada`,
        jadwal,
        count: jadwal.length,
      });
    }
    return balas({
      success: false,
      message: `Belum ada jadwal untuk ${today}`,
      date: today,
    });
  } catch {
    return tolak(balas, "Gagal memeriksa jadwal ronda.", 500);
  }
}
