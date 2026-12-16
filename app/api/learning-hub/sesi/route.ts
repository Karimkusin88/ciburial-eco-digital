// POST /api/learning-hub/sesi { nfc_id, aktivitas }
// Catat sesi belajar yang DISELESAIKAN warga + poinnya, diverifikasi
// ulang dari kartu di server. Pagar di server (browser tidak dipercaya):
//  - aktivitas hanya dari allowlist resmi (lib/ecoReward),
//  - satu kali poin per aktivitas per hari WIB,
//  - plafon poin learning per warga per hari WIB.
// Sesi tetap dicatat walau plafon hari itu sudah habis (poin 0),
// supaya riwayat belajarnya jujur.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import { cariWargaByNfc, ubahSaldoAnggota, poinDipause } from "@/lib/warga-server";
import {
  AKTIVITAS_LEARNING,
  PLAFON_POIN_LEARNING_HARIAN,
  POIN_LEARNING_PER_SESI,
  type AktivitasLearning,
} from "@/lib/ecoReward";

/** Tanggal hari ini menurut WIB (Asia/Jakarta), format YYYY-MM-DD. */
function tanggalWib(offsetHari = 0): string {
  const d = new Date(Date.now() + offsetHari * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "learning-sesi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const aktivitasMentah = typeof body?.aktivitas === "string" ? body.aktivitas.trim() : "";
  if (!nfcId) return badRequest("Data sesi tidak valid.");
  if (!(aktivitasMentah in AKTIVITAS_LEARNING)) {
    return badRequest("Aktivitas tidak dikenal. Poin hanya untuk sesi layanan Ruang Belajar yang resmi.");
  }
  const aktivitas = aktivitasMentah as AktivitasLearning;
  const label = AKTIVITAS_LEARNING[aktivitas];
  if (!isServiceRoleReady()) return serverError();

  try {
    const db = getSupabaseAdmin();
    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga || warga.sumber !== "anggota") return notFound("Kartu tidak terdaftar.");

    const hariIni = tanggalWib();
    const { data: cek, error: errCek } = await db
      .from("sesi_learning").select("id")
      .eq("anggota_id", warga.id).eq("tanggal", hariIni).eq("aktivitas", aktivitas).limit(1);
    if (errCek) return serverError("Gagal memeriksa sesi hari ini.");
    if (cek && cek.length > 0) {
      return NextResponse.json({
        ok: true, poin: 0, sudah_dicatat: true,
        pesan: `Sesi ${label} hari ini sudah dicatat. Poin aktivitas ini bisa didapat lagi besok.`,
      });
    }

    // Plafon harian: jumlah poin learning yang sudah masuk hari WIB ini.
    const { data: riwayat, error: errRiwayat } = await db
      .from("riwayat_poin").select("jumlah")
      .eq("anggota_id", warga.id).eq("sumber", "learning_hub")
      .gte("created_at", `${hariIni}T00:00:00+07:00`)
      .lt("created_at", `${tanggalWib(1)}T00:00:00+07:00`);
    if (errRiwayat) return serverError("Gagal memeriksa poin hari ini.");
    const sudahDapat = (riwayat ?? []).reduce(
      (a: number, r: { jumlah: number }) => a + Math.max(0, Number(r.jumlah) || 0), 0
    );
    const dipause = poinDipause("learning_hub");
    const poin = dipause ? 0 : Math.max(0, Math.min(POIN_LEARNING_PER_SESI, PLAFON_POIN_LEARNING_HARIAN - sudahDapat));

    const { data: sesi, error: errInsert } = await db.from("sesi_learning").insert({
      anggota_id: warga.id,
      kk_id: warga.kk_id,
      aktivitas,
      tanggal: hariIni,
    }).select("id").single();
    if (errInsert || !sesi) return serverError("Gagal mencatat sesi.");

    if (poin === 0) {
      return NextResponse.json({
        ok: true, poin: 0, plafon_habis: !dipause, poin_dipause: dipause,
        pesan: dipause
          ? `Sesi ${label} tercatat. Poin Ruang Belajar sedang dipause, poin saat ini khusus Bank Sampah. Saldo poin lamamu tetap aman.`
          : `Sesi ${label} tercatat. Plafon poin Ruang Belajar hari ini (${PLAFON_POIN_LEARNING_HARIAN} poin) sudah tercapai, jadi sesi ini tanpa poin.`,
      });
    }

    const hasil = await ubahSaldoAnggota(db, {
      anggotaId: warga.id,
      kkId: warga.kk_id,
      jumlah: poin,
      sumber: "learning_hub",
      keterangan: `Sesi selesai: ${label}`,
    });
    if (!hasil.ok) {
      // Batalkan catatan sesi agar warga bisa mencoba lagi; tanpa ini
      // dedupe harian mengunci poin yang sebenarnya belum diberikan.
      await db.from("sesi_learning").delete().eq("id", sesi.id);
      return serverError("Sesi belum tercatat, poin belum ditambahkan. Coba lagi sebentar.");
    }

    return NextResponse.json({
      ok: true, poin, saldo_poin: hasil.saldoBaru,
      pesan: `+${poin} poin untuk sesi ${label}.`,
    });
  } catch {
    return serverError();
  }
}
