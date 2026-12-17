// POST   /api/ronda/absensi-admin { jadwal_id, kk_id | anggota_id }
// DELETE /api/ronda/absensi-admin { id }                (hapus absensi)
// Sesi admin wajib. Jalur admin untuk lupa bawa e-KTP, pengganti tukar
// jadwal, dan koreksi: admin boleh mencatat petugas yang tidak bisa tap
// (termasuk jadwal semalam yang lewat tengah malam, maksimal 7 hari ke
// belakang, tidak untuk jadwal mendatang). Status petugas ikut jadi
// hadir; bila belum ada baris petugas, dibuatkan dengan catatan admin.
// Poin Ronda dipause. Hapus menarik poin dari penerima asli SEBELUM
// baris dihapus; gagal tarik = batal hapus, gagal hapus = penarikan
// dibatalkan.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import {
  cariKepalaKk, cariPenerimaPoinAsal, hariWib, tambahPoinHarianDetail,
  ubahSaldoAnggota, SUMBER_POIN_RONDA,
} from "@/lib/warga-server";
import { layakRonda, PESAN_TIDAK_LAYAK_RONDA, petugasJadwal } from "@/lib/ronda-server";

const POIN_RONDA = 30;

function kolomPenerimaBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /anggota_id|poin_diberi|petugas_id/.test(error.message ?? "");
}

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

export async function POST(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const jadwalId = parseUuid(body?.jadwal_id);
  const kkIdInput = parseUuid(body?.kk_id);
  const anggotaIdInput = parseUuid(body?.anggota_id);
  if (!jadwalId || (!kkIdInput && !anggotaIdInput)) {
    return balas({ ok: false, error: "Jadwal atau warga tidak valid." }, 400);
  }

  try {
    const db = getSupabaseAdmin();
    const { data: jadwal } = await db
      .from("jadwal_ronda").select("id, tanggal, regu_nama").eq("id", jadwalId).maybeSingle()
      .then(async (q: any) => q.error
        ? db.from("jadwal_ronda").select("id, tanggal").eq("id", jadwalId).maybeSingle()
        : q);
    if (!jadwal) return balas({ ok: false, error: "Jadwal ronda tidak ditemukan." }, 404);
    const tanggalJadwal = String(jadwal.tanggal).slice(0, 10);
    const batasAwal = hariWib(new Date(Date.now() - 7 * 24 * 3600_000));
    if (tanggalJadwal > hariWib() || tanggalJadwal < batasAwal) {
      return balas({
        ok: false,
        error: "Absensi manual hanya untuk jadwal malam ini sampai 7 hari ke belakang (termasuk semalam lewat tengah malam), bukan jadwal mendatang.",
      }, 403);
    }

    // Warga: per anggota bila dipilih, selain itu kepala KK.
    let anggota: { id: string; kk_id: string; nama: string } | null = null;
    let kkId = kkIdInput;
    let namaKk = "";
    if (anggotaIdInput) {
      const { data } = await db.from("anggota_kk")
        .select("id, kk_id, nama, hubungan, jenis_kelamin, tgl_lahir")
        .eq("id", anggotaIdInput).maybeSingle();
      if (!data) return balas({ ok: false, error: "Warga tidak ditemukan." }, 404);
      if (!layakRonda(data)) {
        return balas({ ok: false, error: `${data.nama} tidak bisa dicatat ronda. ${PESAN_TIDAK_LAYAK_RONDA}` }, 400);
      }
      anggota = data;
      kkId = data.kk_id;
    } else if (kkId) {
      const { data: kk } = await db.from("keluarga")
        .select("id, kepala_keluarga").eq("id", kkId).maybeSingle();
      if (!kk) return balas({ ok: false, error: "KK tidak ditemukan." }, 404);
      namaKk = kk.kepala_keluarga;
      const kepala = await cariKepalaKk(db, kkId);
      if (kepala) anggota = { id: kepala.id, kk_id: kkId, nama: kepala.nama };
    }
    if (!kkId) return balas({ ok: false, error: "KK tidak valid." }, 400);
    const nama = anggota?.nama || namaKk;

    let cek = await db.from("absensi_ronda")
      .select("id, kk_id, nama, anggota_id").eq("jadwal_id", jadwalId);
    if (cek.error && kolomPenerimaBelumAda(cek.error)) {
      cek = await db.from("absensi_ronda")
        .select("id, kk_id, nama").eq("jadwal_id", jadwalId) as typeof cek;
    }
    const sudah = (cek.data ?? []).some((a: any) =>
      (anggota && a.anggota_id === anggota.id) ||
      (!a.anggota_id && a.kk_id === kkId && a.nama === nama)
    );
    if (sudah) return balas({ ok: false, error: `${nama} sudah tercatat hadir.` }, 409);

    // Baris petugas malam itu (bila tabelnya sudah ada): status ikut
    // hadir; belum ada baris = dibuatkan, ini jalur lupa KTP/pengganti.
    const { petugas, belumAda: tabelPetugasBelumAda } = await petugasJadwal(db, jadwalId);
    let petugasSaya = petugas.find((p) =>
      (anggota && p.anggota_id === anggota.id) ||
      (p.kk_id === kkId && p.nama === nama)
    ) ?? null;
    if (!tabelPetugasBelumAda && !petugasSaya && anggota) {
      const { data: baru } = await db.from("petugas_ronda").insert({
        jadwal_id: jadwalId, anggota_id: anggota.id, kk_id: kkId, nama,
        regu_nama: (jadwal as any).regu_nama ?? null, status: "terjadwal",
        catatan: "Dicatat manual oleh admin (lupa e-KTP / pengganti)",
        dicatat_oleh: sesi.email,
      }).select("id, jadwal_id, anggota_id, kk_id, nama, regu_nama, status, catatan, pengganti_anggota_id, pengganti_nama, kontribusi_rp, dicatat_oleh").maybeSingle();
      petugasSaya = (baru as any) ?? null;
    }

    const baris = { jadwal_id: jadwalId, kk_id: kkId, nama, metode: "manual", status: "hadir" };
    let simpan = await db.from("absensi_ronda")
      .insert({ ...baris, anggota_id: anggota?.id ?? null, poin_diberi: 0, petugas_id: petugasSaya?.id ?? null })
      .select("id").maybeSingle();
    if (simpan.error && kolomPenerimaBelumAda(simpan.error)) {
      simpan = await db.from("absensi_ronda")
        .insert({ ...baris, anggota_id: anggota?.id ?? null, poin_diberi: 0 })
        .select("id").maybeSingle();
    }
    if (simpan.error && kolomPenerimaBelumAda(simpan.error)) {
      simpan = await db.from("absensi_ronda").insert(baris).select("id").maybeSingle();
    }
    if (simpan.error || !simpan.data) {
      return balas({ ok: false, error: "Gagal mencatat absensi. Coba lagi." }, 503);
    }
    if (petugasSaya) {
      await db.from("petugas_ronda")
        .update({ status: "hadir", updated_at: new Date().toISOString() })
        .eq("id", petugasSaya.id);
    }

    let poin = 0;
    let catatanPoin = "";
    if (!anggota) {
      catatanPoin = " KK ini belum punya anggota, poin belum bisa diberikan — lengkapi di menu Warga.";
    } else {
      const hasil = await tambahPoinHarianDetail(db, {
        anggotaId: anggota.id, kkId, jumlah: POIN_RONDA,
        sumber: "ronda", kelompokSumber: SUMBER_POIN_RONDA,
        keterangan: `Ronda malam — ${tanggalJadwal} [Admin: ${sesi.email}]`,
      });
      if (hasil.diberi) {
        poin = POIN_RONDA;
        await db.from("absensi_ronda")
          .update({ anggota_id: hasil.anggotaId, poin_diberi: poin })
          .eq("id", simpan.data.id);
        catatanPoin = ` +${poin} poin.`;
      } else if (hasil.dipause) {
        catatanPoin = " Poin Ronda sedang dipause (poin khusus Bank Sampah), saldo lama tetap aman.";
      } else if (hasil.sudahHariIni) {
        catatanPoin = " Poin ronda hari ini sudah diterima.";
      } else {
        catatanPoin = " Poin gagal ditambah, periksa saldo warga.";
      }
    }
    return balas({ ok: true, id: simpan.data.id, nama, poin, msg: `${nama} tercatat hadir.${catatanPoin}` });
  } catch {
    return balas({ ok: false, error: "Gagal mencatat absensi. Coba lagi." }, 503);
  }
}

export async function DELETE(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const id = parseUuid(body?.id);
  if (!id) return balas({ ok: false, error: "Absensi tidak valid." }, 400);

  try {
    const db = getSupabaseAdmin();
    let q = await db.from("absensi_ronda")
      .select("id, jadwal_id, kk_id, nama, waktu_tap, anggota_id, poin_diberi")
      .eq("id", id).maybeSingle();
    if (q.error && kolomPenerimaBelumAda(q.error)) {
      q = await db.from("absensi_ronda")
        .select("id, jadwal_id, kk_id, nama, waktu_tap")
        .eq("id", id).maybeSingle() as typeof q;
    }
    const absen: any = q.data;
    if (!absen) return balas({ ok: false, error: "Absensi tidak ditemukan." }, 404);

    let penerima: { anggotaId: string; jumlah: number } | null = null;
    if (absen.anggota_id && Number(absen.poin_diberi) > 0) {
      penerima = { anggotaId: absen.anggota_id, jumlah: Number(absen.poin_diberi) };
    } else if (absen.anggota_id == null && absen.poin_diberi == null) {
      const { data: jadwal } = await db.from("jadwal_ronda")
        .select("tanggal").eq("id", absen.jadwal_id).maybeSingle();
      const tanggal = jadwal?.tanggal
        ? String(jadwal.tanggal).slice(0, 10)
        : hariWib(new Date(absen.waktu_tap));
      penerima = await cariPenerimaPoinAsal(db, {
        kkId: absen.kk_id, kelompokSumber: SUMBER_POIN_RONDA, tanggalWib: tanggal,
      });
    }

    let ditarik = 0;
    if (penerima) {
      const hasil = await ubahSaldoAnggota(db, {
        anggotaId: penerima.anggotaId, kkId: absen.kk_id, jumlah: -penerima.jumlah,
        sumber: "ronda_hapus",
        keterangan: `Penghapusan absen ronda — ${absen.nama} [Admin: ${sesi.email}]`,
      });
      if (!hasil.ok) {
        return balas({
          ok: false,
          error: `Absensi belum dihapus: poin penerima asli gagal ditarik (${hasil.error || "coba lagi"}). Selesaikan saldo warga dulu.`,
        }, 409);
      }
      ditarik = penerima.jumlah;
    }

    const { error: errHapus } = await db.from("absensi_ronda").delete().eq("id", id);
    if (!errHapus) {
      // Status petugas kembali terjadwal agar rekap tidak mengklaim
      // hadir untuk absensi yang sudah dihapus.
      await db.from("petugas_ronda")
        .update({ status: "terjadwal", updated_at: new Date().toISOString() })
        .eq("jadwal_id", absen.jadwal_id)
        .eq("status", "hadir")
        .eq("nama", absen.nama);
    }
    if (errHapus) {
      if (ditarik > 0 && penerima) {
        await ubahSaldoAnggota(db, {
          anggotaId: penerima.anggotaId, kkId: absen.kk_id, jumlah: ditarik,
          sumber: "ronda",
          keterangan: `Pembatalan hapus absen ronda — ${absen.nama} [Admin: ${sesi.email}]`,
        });
      }
      return balas({ ok: false, error: "Gagal menghapus absensi. Poin tidak berubah." }, 503);
    }
    return balas({
      ok: true, poin_ditarik: ditarik,
      msg: ditarik > 0
        ? `Absensi ${absen.nama} dihapus, ${ditarik} poin ditarik dari penerima aslinya.`
        : `Absensi ${absen.nama} dihapus (baris ini tidak memberi poin).`,
    });
  } catch {
    return balas({ ok: false, error: "Gagal menghapus absensi. Coba lagi." }, 503);
  }
}
