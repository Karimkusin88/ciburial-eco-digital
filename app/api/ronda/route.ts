// GET /api/ronda — jadwal ronda malam ini (jendela lewat tengah malam:
// jam 01.00 dini hari jadwalnya tetap malam sebelumnya) + mendatang,
// lengkap nama regu dan daftar petugas terjadwal malam itu.
// GET /api/ronda?jadwal_id=... — daftar hadir + petugas jadwal itu
// (nama + status, memang ditampilkan di layar kiosk pos ronda).
// Tidak ada nomor WA/NIK yang keluar dari sini.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { parseUuid, serverError } from "@/lib/api-guard";
import { hariWib } from "@/lib/warga-server";
import { jendelaAbsensi, petugasJadwal } from "@/lib/ronda-server";

function kolomBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /regu_id|regu_nama|telat|petugas_id/.test(error.message ?? "");
}

async function ambilJadwal(db: ReturnType<typeof getSupabaseAdmin>, dariTanggal: string) {
  let q = await db
    .from("jadwal_ronda")
    .select("id, tanggal, rt, jam_mulai, jam_selesai, regu_id, regu_nama")
    .gte("tanggal", dariTanggal)
    .order("tanggal", { ascending: true })
    .limit(8);
  if (q.error && kolomBelumAda(q.error)) {
    q = await db
      .from("jadwal_ronda")
      .select("id, tanggal, rt, jam_mulai, jam_selesai")
      .gte("tanggal", dariTanggal)
      .order("tanggal", { ascending: true })
      .limit(8) as typeof q;
  }
  return (q.data ?? []) as any[];
}

export async function GET(req: NextRequest) {
  try {
    const db = getSupabaseAdmin();
    const jadwalId = parseUuid(req.nextUrl.searchParams.get("jadwal_id"));

    if (jadwalId) {
      let q = await db
        .from("absensi_ronda")
        .select("id, nama, metode, waktu_tap, telat")
        .eq("jadwal_id", jadwalId)
        .order("waktu_tap", { ascending: false });
      if (q.error && kolomBelumAda(q.error)) {
        q = await db
          .from("absensi_ronda")
          .select("id, nama, metode, waktu_tap")
          .eq("jadwal_id", jadwalId)
          .order("waktu_tap", { ascending: false }) as typeof q;
      }
      const { petugas, belumAda } = await petugasJadwal(db, jadwalId);
      return NextResponse.json({
        ok: true,
        // id absensi adalah bukti untuk laporan patroli — hanya
        // diterima petugas yang tap sendiri, tidak disiarkan publik.
        hadir: (q.data ?? []).map((h: any) => ({
          nama: h.nama, metode: h.metode, waktu_tap: h.waktu_tap, telat: h.telat,
        })),
        petugas: petugas.map((p) => ({
          nama: p.nama, status: p.status,
          regu_nama: p.regu_nama, pengganti_nama: p.pengganti_nama,
        })),
        tabel_petugas_belum_ada: belumAda,
      });
    }

    // Mulai dari kemarin: ronda semalam yang masih berjalan lewat
    // tengah malam tetap jadwal aktif sampai jendelanya tutup.
    const kemarin = hariWib(new Date(Date.now() - 24 * 3600_000));
    const semua = await ambilJadwal(db, kemarin);
    const sekarang = new Date();
    const jadwal = semua
      .map((j) => {
        const jendela = jendelaAbsensi(j, sekarang);
        return {
          ...j,
          fase: jendela.fase,
          absensi_dibuka: jendela.buka.toISOString(),
          absensi_ditutup: jendela.tutup.toISOString(),
        };
      })
      .filter((j) => j.fase !== "selesai")
      .slice(0, 5);

    // Petugas jadwal aktif/terdekat ikut dikirim agar kiosk langsung
    // menampilkan siapa saja yang bertugas malam ini.
    let petugasAktif: unknown[] = [];
    let tabelPetugasBelumAda = false;
    if (jadwal.length > 0) {
      const hasil = await petugasJadwal(db, jadwal[0].id);
      tabelPetugasBelumAda = hasil.belumAda;
      petugasAktif = hasil.petugas.map((p) => ({
        nama: p.nama, status: p.status,
        regu_nama: p.regu_nama, pengganti_nama: p.pengganti_nama,
      }));
    }

    return NextResponse.json({
      ok: true, jadwal, petugas: petugasAktif,
      tabel_petugas_belum_ada: tabelPetugasBelumAda,
    });
  } catch {
    return serverError();
  }
}
