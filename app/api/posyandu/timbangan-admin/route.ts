// POST   /api/posyandu/timbangan-admin { anak_id, tanggal, bb_kg, tb_cm?, lila_cm?, lk_cm?, catatan? }
// DELETE /api/posyandu/timbangan-admin { id }
// Jalur admin (sesi wajib) untuk input manual + hapus timbangan, supaya
// poin posyandu selalu lewat dedupe kanonis yang sama dengan kiosk:
// 15 poin, sekali per orang per hari WIB, hanya untuk timbangan hari ini
// (catatan susulan tanggal lampau tidak memberi poin). Penerima disimpan
// di baris timbangan (anggota_id + poin_diberi); hapus menarik poin dari
// penerima asli SEBELUM baris dihapus, dan membatalkan penarikan bila
// penghapusan gagal.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import {
  cariPenerimaPoinAsal, hariWib, tambahPoinHarianDetail, ubahSaldoAnggota,
  SUMBER_POIN_POSYANDU,
} from "@/lib/warga-server";
import { nilaiGiziWho, deteksiDuaT } from "@/lib/posyandu-gizi";
import { kirimLaporanPosyanduWa } from "@/lib/posyandu-laporan-wa-server";

const POIN_POSYANDU = 15;


function angkaPositif(v: unknown, maks: number): number | null {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isFinite(n) && n > 0 && n <= maks ? n : null;
}

function kolomPenerimaBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /anggota_id|poin_diberi/.test(error.message ?? "");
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
  const anakId = parseUuid(body?.anak_id);
  const tanggal = typeof body?.tanggal === "string" ? body.tanggal.slice(0, 10) : "";
  const bb = angkaPositif(body?.bb_kg, 60);
  if (!anakId || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || bb === null) {
    return balas({ ok: false, error: "Data timbangan tidak valid." }, 400);
  }
  const tb = body?.tb_cm == null || body.tb_cm === "" ? null : angkaPositif(body.tb_cm, 200);
  const lila = body?.lila_cm == null || body.lila_cm === "" ? null : angkaPositif(body.lila_cm, 60);
  const lk = body?.lk_cm == null || body.lk_cm === "" ? null : angkaPositif(body.lk_cm, 80);
  if ((body?.tb_cm && tb === null) || (body?.lila_cm && lila === null) || (body?.lk_cm && lk === null)) {
    return balas({ ok: false, error: "Ukuran tambahan tidak valid." }, 400);
  }
  const catatan = typeof body?.catatan === "string" ? body.catatan.trim().slice(0, 500) || null : null;
  const hariIni = hariWib();
  if (tanggal > hariIni) return balas({ ok: false, error: "Tanggal timbang tidak boleh di masa depan." }, 400);

  try {
    const db = getSupabaseAdmin();
    const { data: anak } = await db.from("anak_posyandu")
      .select("id, kk_id, nama, tgl_lahir, jenis_kelamin").eq("id", anakId).maybeSingle();
    if (!anak) return balas({ ok: false, error: "Data anak tidak ditemukan." }, 404);
    if (anak.tgl_lahir && tanggal < String(anak.tgl_lahir).slice(0, 10)) {
      return balas({ ok: false, error: "Tanggal timbang sebelum anak lahir." }, 400);
    }

    // Penerima poin manual = ibu (hubungan istri) KK anak, deterministik.
    const { data: ibuRows } = await db.from("anggota_kk")
      .select("id, nama").eq("kk_id", anak.kk_id).eq("hubungan", "istri")
      .order("nama").order("id").limit(1);
    const ibu = ibuRows?.[0] ?? null;

    const baris = {
      anak_id: anak.id, tanggal, bb_kg: bb, tb_cm: tb, lila_cm: lila, lk_cm: lk,
      catatan,
      status_gizi: nilaiGiziWho({ jenisKelamin: anak.jenis_kelamin, tglLahir: anak.tgl_lahir, tanggal, bbKg: bb, tbCm: tb }).status,
    };
    let simpan = await db.from("tumbuh_kembang")
      .insert({ ...baris, anggota_id: ibu?.id ?? null, poin_diberi: 0 })
      .select("id").maybeSingle();
    if (simpan.error && kolomPenerimaBelumAda(simpan.error)) {
      simpan = await db.from("tumbuh_kembang").insert(baris).select("id").maybeSingle();
    }
    if (simpan.error || !simpan.data) {
      return balas({ ok: false, error: "Gagal menyimpan timbangan. Coba lagi." }, 503);
    }

    let poin = 0;
    let catatanPoin = "";
    if (tanggal !== hariIni) {
      catatanPoin = " Catatan tanggal lampau tidak memberi poin.";
    } else if (!ibu) {
      // (poin Posyandu dipause; cabang ini hanya untuk kelengkapan data)
      catatanPoin = " KK ini belum punya anggota ibu, poin belum bisa diberikan.";
    } else {
      const hasil = await tambahPoinHarianDetail(db, {
        anggotaId: ibu.id, kkId: anak.kk_id, jumlah: POIN_POSYANDU,
        sumber: "posyandu", kelompokSumber: SUMBER_POIN_POSYANDU,
        keterangan: `Timbangan Posyandu — ${anak.nama} — ${tanggal} [Admin: ${sesi.email}]`,
      });
      if (hasil.diberi) {
        poin = POIN_POSYANDU;
        await db.from("tumbuh_kembang")
          .update({ anggota_id: hasil.anggotaId, poin_diberi: poin })
          .eq("id", simpan.data.id);
        catatanPoin = ` Ibu ${ibu.nama} +${poin} poin.`;
      } else if (hasil.dipause) {
        catatanPoin = " Poin Posyandu sedang dipause (poin khusus Bank Sampah), saldo lama ibu tetap aman.";
      } else if (hasil.sudahHariIni) {
        catatanPoin = ` Ibu ${ibu.nama} sudah dapat poin posyandu hari ini.`;
      } else {
        catatanPoin = " Poin ibu gagal ditambah, periksa saldo warga.";
      }
    }
    const penilaian = nilaiGiziWho({ jenisKelamin: anak.jenis_kelamin, tglLahir: anak.tgl_lahir, tanggal, bbKg: bb, tbCm: tb });
    const { data: riwayatBb } = await db.from("tumbuh_kembang")
      .select("tanggal, bb_kg").eq("anak_id", anak.id).order("tanggal");
    const duaT = deteksiDuaT((riwayatBb ?? []).map((r: any) => ({
      tanggal: String(r.tanggal).slice(0, 10), bb_kg: Number(r.bb_kg),
    })));
    const peringatan = penilaian.perluRujukan || duaT.duaT
      ? ` Perlu perhatian: ${penilaian.ringkasan}${duaT.duaT ? " " + duaT.keterangan : ""}`
      : "";
    // Laporan WA pribadi ke ibu; catatan tanggal lampau dilewati lib.
    const laporanWa = await kirimLaporanPosyanduWa(db, {
      anakId: anak.id,
      kunciPeristiwa: `timbangan:${simpan.data.id}`,
      tanggal,
      dikirimOleh: sesi.email,
    });
    const catatanWa = laporanWa.terkirim
      ? " Laporan WA terkirim ke ibu."
      : laporanWa.tanpaNomor
        ? " Ibu belum punya nomor WA tercatat, laporan WA tidak terkirim."
        : "";
    return balas({
      ok: true, id: simpan.data.id, poin, penilaian, dua_t: duaT,
      laporan_wa_terkirim: laporanWa.terkirim,
      msg: `Timbangan ${anak.nama} tersimpan.${catatanPoin}${catatanWa}${peringatan}`,
    });
  } catch {
    return balas({ ok: false, error: "Gagal menyimpan timbangan. Coba lagi." }, 503);
  }
}

export async function DELETE(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  // Bersih-bersih: hapus SEMUA data timbangan (arahan Ubay 16 Des 2026).
  if (body?.semua === true) {
    if (body?.konfirmasi !== "HAPUS SEMUA TIMBANGAN")
      return balas({ ok: false, error: "Konfirmasi hapus semua tidak cocok." }, 400);
    try {
      const db = getSupabaseAdmin();
      const { data: terhapus, error } = await db.from("tumbuh_kembang")
        .delete().not("id", "is", null).select("id");
      if (error) return balas({ ok: false, error: "Gagal menghapus semua timbangan." }, 503);
      return balas({ ok: true, jumlah: terhapus?.length ?? 0,
        msg: `Semua data timbangan dihapus (${terhapus?.length ?? 0} catatan). Data anak dan imunisasi tetap.` });
    } catch {
      return balas({ ok: false, error: "Gagal menghapus semua timbangan." }, 503);
    }
  }
  const id = parseUuid(body?.id);
  if (!id) return balas({ ok: false, error: "Catatan timbangan tidak valid." }, 400);

  try {
    const db = getSupabaseAdmin();
    let q = await db.from("tumbuh_kembang")
      .select("id, anak_id, tanggal, anggota_id, poin_diberi").eq("id", id).maybeSingle();
    if (q.error && kolomPenerimaBelumAda(q.error)) {
      q = await db.from("tumbuh_kembang")
        .select("id, anak_id, tanggal").eq("id", id).maybeSingle() as typeof q;
    }
    const tk: any = q.data;
    if (!tk) return balas({ ok: false, error: "Catatan timbangan tidak ditemukan." }, 404);

    const { data: anak } = await db.from("anak_posyandu")
      .select("id, kk_id, nama").eq("id", tk.anak_id).maybeSingle();

    // Tentukan penerima asli + jumlah yang benar-benar diberikan baris ini.
    let penerima: { anggotaId: string; jumlah: number } | null = null;
    if (tk.anggota_id && Number(tk.poin_diberi) > 0) {
      penerima = { anggotaId: tk.anggota_id, jumlah: Number(tk.poin_diberi) };
    } else if (anak && tk.anggota_id == null && tk.poin_diberi == null) {
      // Baris lama sebelum kolom penerima ada: cocokkan riwayat asal.
      penerima = await cariPenerimaPoinAsal(db, {
        kkId: anak.kk_id, kelompokSumber: SUMBER_POIN_POSYANDU,
        tanggalWib: String(tk.tanggal).slice(0, 10),
        keteranganMengandung: anak.nama,
      });
    }
    // Baris baru dengan poin_diberi 0 = memang tidak memberi poin.

    let ditarik = 0;
    if (penerima && anak) {
      const hasil = await ubahSaldoAnggota(db, {
        anggotaId: penerima.anggotaId, kkId: anak.kk_id, jumlah: -penerima.jumlah,
        sumber: "posyandu_hapus",
        keterangan: `Penghapusan timbangan Posyandu — ${anak.nama} — ${String(tk.tanggal).slice(0, 10)} [Admin: ${sesi.email}]`,
      });
      if (hasil.ok) ditarik = penerima.jumlah;
      // Poin gagal ditarik tidak lagi memblokir penghapusan catatan
      // (arahan Ubay: hapus harus berfungsi); saldo bisa dikoreksi admin.
    }

    const { error: errHapus } = await db.from("tumbuh_kembang").delete().eq("id", id);
    if (errHapus) {
      if (ditarik > 0 && penerima && anak) {
        await ubahSaldoAnggota(db, {
          anggotaId: penerima.anggotaId, kkId: anak.kk_id, jumlah: ditarik,
          sumber: "posyandu",
          keterangan: `Pembatalan hapus timbangan Posyandu — ${anak.nama} [Admin: ${sesi.email}]`,
        });
      }
      return balas({ ok: false, error: "Gagal menghapus timbangan. Poin tidak berubah." }, 503);
    }
    return balas({
      ok: true, poin_ditarik: ditarik,
      msg: ditarik > 0
        ? `Catatan timbangan dihapus, ${ditarik} poin ditarik dari penerima aslinya.`
        : "Catatan timbangan dihapus (baris ini tidak memberi poin).",
    });
  } catch {
    return balas({ ok: false, error: "Gagal menghapus timbangan. Coba lagi." }, 503);
  }
}
