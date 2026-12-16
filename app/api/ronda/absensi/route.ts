// POST /api/ronda/absensi { nfc_id, jadwal_id }
// Tap kehadiran kiosk/admin. Aturan Ubay 16 Des 2026:
// - Hanya petugas terjadwal malam itu yang bisa tap; orang lain ditolak.
//   (Bila admin belum mengisi petugas untuk jadwal itu, tap masih diterima
//   dengan penanda belum_ada_petugas agar ronda malam ini tidak lumpuh
//   sebelum regu diisi — sesudah petugas ada, aturan menegak penuh.)
// - Jendela absensi mengikuti jam ronda lewat tengah malam
//   (20.30–05.00 untuk 21.00–04.00), status telat dicatat.
// - Poin Ronda dipause; kehadiran tetap tercatat rapi.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { badRequest, notFound, parseNfcId, parseUuid, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import {
  cariWargaByNfc, hariWib, penerimaPoin, tambahPoinHarianDetail, SUMBER_POIN_RONDA,
} from "@/lib/warga-server";
import {
  jendelaAbsensi, pesanJendela, petugasJadwal, LABEL_STATUS_PETUGAS,
} from "@/lib/ronda-server";

const POIN_RONDA = 30;

function kolomBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /anggota_id|poin_diberi|petugas_id|telat|catatan|regu_id|regu_nama/.test(error.message ?? "");
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "ronda-absensi")) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const jadwalId = parseUuid(body?.jadwal_id);
  if (!nfcId || !jadwalId) return badRequest("Kartu atau jadwal tidak valid.");

  try {
    const db = getSupabaseAdmin();
    let qJadwal = await db
      .from("jadwal_ronda")
      .select("id, tanggal, rt, jam_mulai, jam_selesai, regu_id, regu_nama")
      .eq("id", jadwalId).maybeSingle();
    if (qJadwal.error && kolomBelumAda(qJadwal.error)) {
      qJadwal = await db
        .from("jadwal_ronda")
        .select("id, tanggal, rt, jam_mulai, jam_selesai")
        .eq("id", jadwalId).maybeSingle() as typeof qJadwal;
    }
    const jadwal: any = qJadwal.data;
    if (!jadwal) return notFound("Jadwal ronda tidak ditemukan.");

    const jendela = jendelaAbsensi(jadwal);
    if (jendela.fase !== "buka") {
      return NextResponse.json(
        { ok: false, error: pesanJendela(jadwal, jendela) },
        { status: 403 }
      );
    }

    const warga = await cariWargaByNfc(db, nfcId);
    if (!warga) return notFound("Kartu tidak terdaftar.");
    const penerimaId = await penerimaPoin(db, { anggotaId: warga.id, kkId: warga.kk_id });

    // Hanya petugas terjadwal malam itu yang bisa tap.
    const { petugas, belumAda: tabelPetugasBelumAda } = await petugasJadwal(db, jadwalId);
    let petugasSaya = null as (typeof petugas)[number] | null;
    if (petugas.length > 0) {
      petugasSaya = petugas.find((p) =>
        (p.anggota_id && penerimaId && p.anggota_id === penerimaId) ||
        (p.kk_id === warga.kk_id && p.nama === warga.nama)
      ) ?? null;
      if (!petugasSaya) {
        return NextResponse.json(
          {
            ok: false,
            error: `${warga.nama} tidak terjadwal ronda malam ini${jadwal.regu_nama ? ` (${jadwal.regu_nama})` : ""}. Hanya petugas terjadwal yang bisa absen; hubungi admin bila ada tukar jadwal.`,
            nama: warga.nama,
            bukan_petugas: true,
          },
          { status: 403 }
        );
      }
      if (["izin", "sakit", "tukar", "kontribusi"].includes(petugasSaya.status)) {
        return NextResponse.json(
          {
            ok: false,
            error: `${warga.nama} tercatat ${LABEL_STATUS_PETUGAS[petugasSaya.status] ?? petugasSaya.status} malam ini. Hubungi admin bila statusnya berubah.`,
            nama: warga.nama,
          },
          { status: 409 }
        );
      }
    }

    // Sudah hadir? Per orang: cocokkan penerima; baris lama tanpa
    // anggota_id dicocokkan lewat KK + nama.
    let cek = await db.from("absensi_ronda")
      .select("id, kk_id, nama, anggota_id").eq("jadwal_id", jadwalId);
    if (cek.error && kolomBelumAda(cek.error)) {
      cek = await db.from("absensi_ronda")
        .select("id, kk_id, nama").eq("jadwal_id", jadwalId) as typeof cek;
    }
    const sudah = (cek.data ?? []).some((a: any) =>
      (penerimaId && a.anggota_id === penerimaId) ||
      (!a.anggota_id && a.kk_id === warga.kk_id && a.nama === warga.nama)
    );
    if (sudah) {
      return NextResponse.json(
        { ok: false, error: `${warga.nama} sudah tercatat hadir.`, nama: warga.nama },
        { status: 409 }
      );
    }

    const baris = {
      jadwal_id: jadwalId,
      kk_id: warga.kk_id,
      nama: warga.nama,
      metode: "nfc",
      status: "hadir",
    };
    let simpan = await db.from("absensi_ronda")
      .insert({
        ...baris, anggota_id: penerimaId, poin_diberi: 0,
        petugas_id: petugasSaya?.id ?? null, telat: jendela.telat,
      })
      .select("id").maybeSingle();
    if (simpan.error && kolomBelumAda(simpan.error)) {
      simpan = await db.from("absensi_ronda")
        .insert({ ...baris, anggota_id: penerimaId, poin_diberi: 0 })
        .select("id").maybeSingle();
    }
    if (simpan.error && kolomBelumAda(simpan.error)) {
      simpan = await db.from("absensi_ronda").insert(baris).select("id").maybeSingle();
    }
    if (simpan.error || !simpan.data) return serverError("Gagal mencatat kehadiran. Coba lagi.");

    if (petugasSaya) {
      await db.from("petugas_ronda")
        .update({ status: "hadir", updated_at: new Date().toISOString() })
        .eq("id", petugasSaya.id);
    }

    const hasilPoin = await tambahPoinHarianDetail(db, {
      anggotaId: warga.id,
      kkId: warga.kk_id,
      jumlah: POIN_RONDA,
      sumber: "ronda",
      kelompokSumber: SUMBER_POIN_RONDA,
      keterangan: `Ronda malam — ${hariWib()}`,
    });
    if (hasilPoin.diberi) {
      await db.from("absensi_ronda")
        .update({ anggota_id: hasilPoin.anggotaId, poin_diberi: POIN_RONDA })
        .eq("id", simpan.data.id);
    }

    return NextResponse.json({
      ok: true,
      absensi_id: simpan.data.id,
      nama: warga.nama,
      telat: jendela.telat,
      regu_nama: jadwal.regu_nama ?? petugasSaya?.regu_nama ?? null,
      belum_ada_petugas: petugas.length === 0,
      tabel_petugas_belum_ada: tabelPetugasBelumAda,
      poin: hasilPoin.diberi ? POIN_RONDA : 0,
      poin_sudah_hari_ini: hasilPoin.sudahHariIni,
      poin_dipause: !!hasilPoin.dipause,
    });
  } catch {
    return serverError();
  }
}
