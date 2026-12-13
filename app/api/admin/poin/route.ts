// POST /api/admin/poin — semua operasi poin panel admin (sesi admin wajib).
// Aksi (body.aksi, bawaan "tambah" demi pemanggil lama posyandu/ronda):
//  tambah        { anggotaId, kkId, jumlah, sumber, keterangan, beratKg? }
//  koreksi       { anggotaId, kkId, jumlah, alasan, izinkanMinus? }
//  reset         { anggotaId, kkId, alasan }
//  reset_semua   { alasan, konfirmasi: "RESET SEMUA POIN" }
//  setor         { kkId, anggotaId?, jenisSampahId, beratKg }
//  setor_edit    { setorId, jenisSampahId, beratKg, anggotaId?, izinkanMinus? }
//  setor_hapus   { setorId, anggotaId?, izinkanMinus? }
//  tukar_setujui { penukaranId, paksaStokKosong? }
//  tukar_tolak   { penukaranId, alasan? }
// Saldo resmi per orang (anggota_kk.saldo_poin); saldo KK turunan
// disinkronkan tiap operasi. Riwayat keluar = negatif, masuk = positif.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { adminFromRequest } from "@/lib/admin-auth";
import { ubahSaldoAnggota, sinkronSaldoKk, cariKepalaKk } from "@/lib/warga-server";

type Db = ReturnType<typeof getSupabaseAdmin>;

function teks(v: unknown, maks: number) {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}
function gagal(error: string, status = 400, kode?: string) {
  return NextResponse.json({ ok: false, error, ...(kode ? { kode } : {}) }, { status });
}
/** Keterangan riwayat selalu membawa email admin (tidak ada kolom khusus). */
function ket(admin: string, isi: string) {
  return `${isi} [Admin: ${admin}]`.slice(0, 300);
}
function hasilKeRespons(hasil: Awaited<ReturnType<typeof ubahSaldoAnggota>>, msg: string) {
  if (!hasil.ok) return gagal(hasil.error || "Gagal mengubah poin.", hasil.kode === "minus" ? 409 : 400, hasil.kode);
  return NextResponse.json({
    ok: true, msg, saldoBaru: hasil.saldoBaru, nama: hasil.nama,
    ...(hasil.sinkronKk === false ? { peringatan: "Saldo warga berubah, tetapi sinkron saldo KK gagal. Periksa tab Saldo." } : {}),
  });
}

/** Penerima setoran lama: penanda di dicatat_oleh, else kepala KK. */
async function penerimaSetoran(db: Db, setor: any, anggotaIdPilihan: string | null) {
  if (anggotaIdPilihan) return anggotaIdPilihan;
  const m = /\[anggota:([0-9a-f-]{36})\]/i.exec(String(setor.dicatat_oleh ?? ""));
  if (m) return m[1];
  if (setor.anggota_id) return setor.anggota_id;
  const kepala = await cariKepalaKk(db, setor.kk_id);
  return kepala?.id ?? null;
}

async function aksiSetor(db: Db, admin: string, body: any, edit: boolean) {
  const beratKg = Number(body?.beratKg);
  const jenisId = parseUuid(body?.jenisSampahId);
  if (!jenisId || !Number.isFinite(beratKg) || beratKg <= 0 || beratKg > 1000) {
    return badRequest("Berat harus lebih dari 0 kg dan jenis sampah wajib dipilih.");
  }
  const { data: jenis } = await db.from("jenis_sampah")
    .select("id, nama, kategori, poin_per_kg, aktif").eq("id", jenisId).maybeSingle()
    .then((r) => r, () => ({ data: null }));
  // Toleran bila kolom aktif belum ada: coba tanpa kolom itu.
  let jenisRow: any = jenis;
  if (!jenisRow) {
    const alt = await db.from("jenis_sampah")
      .select("id, nama, kategori, poin_per_kg").eq("id", jenisId).maybeSingle();
    jenisRow = alt.data;
  }
  if (!jenisRow) return badRequest("Jenis sampah tidak ditemukan.");
  if (jenisRow.aktif === false) return badRequest("Jenis sampah ini nonaktif.");
  const poinBaru = Math.round(beratKg * (Number(jenisRow.poin_per_kg) || 0));

  if (!edit) {
    const kkId = parseUuid(body?.kkId);
    if (!kkId) return badRequest("KK tidak valid.");
    let anggotaId = parseUuid(body?.anggotaId);
    if (!anggotaId) anggotaId = (await cariKepalaKk(db, kkId))?.id ?? null;
    if (!anggotaId) return badRequest("KK ini belum punya anggota, poin tidak bisa dicatat per orang.");
    const { data: setor, error } = await db.from("setor_sampah").insert({
      kk_id: kkId, jenis_sampah_id: jenisId, berat_kg: beratKg, poin_didapat: poinBaru,
      dicatat_oleh: `Admin ${admin} [anggota:${anggotaId}]`,
    }).select("id").single();
    if (error || !setor) return gagal("Gagal mencatat setoran.");
    if (poinBaru === 0) {
      await sinkronSaldoKk(db, kkId, { hitungKg: true });
      return NextResponse.json({ ok: true, msg: "Setoran tercatat (0 poin, berat terlalu kecil untuk tarifnya)." });
    }
    const hasil = await ubahSaldoAnggota(db, {
      anggotaId, kkId, jumlah: poinBaru, sumber: "bank_sampah",
      keterangan: ket(admin, `Setor ${beratKg} kg ${jenisRow.nama}`),
    });
    if (!hasil.ok) {
      await db.from("setor_sampah").delete().eq("id", setor.id);
      return hasilKeRespons(hasil, "");
    }
    await sinkronSaldoKk(db, kkId, { hitungKg: true });
    return hasilKeRespons(hasil, `Setoran tercatat. +${poinBaru} poin untuk ${hasil.nama}.`);
  }

  const setorId = parseUuid(body?.setorId);
  if (!setorId) return badRequest("Setoran tidak valid.");
  const { data: setor } = await db.from("setor_sampah").select("*").eq("id", setorId).maybeSingle();
  if (!setor) return badRequest("Setoran tidak ditemukan.");
  const anggotaId = await penerimaSetoran(db, setor, parseUuid(body?.anggotaId));
  if (!anggotaId) return badRequest("Penerima poin setoran ini tidak ditemukan.");
  const selisih = poinBaru - (Number(setor.poin_didapat) || 0);
  let hasil: Awaited<ReturnType<typeof ubahSaldoAnggota>> | null = null;
  if (selisih !== 0) {
    hasil = await ubahSaldoAnggota(db, {
      anggotaId, kkId: setor.kk_id, jumlah: selisih, sumber: "koreksi_admin",
      keterangan: ket(admin, `Koreksi setoran: ${setor.berat_kg} kg menjadi ${beratKg} kg ${jenisRow.nama} (${selisih > 0 ? "+" : ""}${selisih} poin)`),
      izinkanMinus: body?.izinkanMinus === true,
    });
    if (!hasil.ok) return hasilKeRespons(hasil, "");
  }
  const { error } = await db.from("setor_sampah").update({
    jenis_sampah_id: jenisId, berat_kg: beratKg, poin_didapat: poinBaru,
    dicatat_oleh: `Admin ${admin} [anggota:${anggotaId}]`,
  }).eq("id", setorId);
  if (error) {
    if (hasil?.ok && selisih !== 0) {
      await ubahSaldoAnggota(db, {
        anggotaId, kkId: setor.kk_id, jumlah: -selisih, sumber: "koreksi_admin",
        keterangan: ket(admin, "Pembatalan koreksi setoran (gagal menyimpan setoran)"),
        izinkanMinus: true,
      });
    }
    return gagal("Gagal menyimpan perubahan setoran.");
  }
  await sinkronSaldoKk(db, setor.kk_id, { hitungKg: true });
  return NextResponse.json({
    ok: true,
    msg: selisih === 0 ? "Setoran diperbarui, poin tidak berubah."
      : `Setoran diperbarui. Poin ${hasil?.nama ?? "warga"} ${selisih > 0 ? "bertambah" : "berkurang"} ${Math.abs(selisih)}.`,
    saldoBaru: hasil?.saldoBaru, nama: hasil?.nama,
  });
}

async function aksiTukar(db: Db, admin: string, body: any, setujui: boolean) {
  const id = parseUuid(body?.penukaranId);
  if (!id) return badRequest("Penukaran tidak valid.");
  const { data: p } = await db.from("penukaran_poin").select("*").eq("id", id).maybeSingle();
  if (!p) return badRequest("Penukaran tidak ditemukan.");
  if (p.status !== "pending") return gagal("Penukaran ini sudah diproses.", 409, "sudah_diproses");
  const poin = Number(p.poin_dipakai) || 0;

  if (setujui) {
    let hadiah: any = null;
    if (p.hadiah_id) {
      const r = await db.from("katalog_hadiah").select("id, nama, stok").eq("id", p.hadiah_id).maybeSingle();
      hadiah = r.data;
    }
    const stok = hadiah ? Number(hadiah.stok) || 0 : null;
    if (stok !== null && stok <= 0 && body?.paksaStokKosong !== true) {
      return gagal(`Stok ${hadiah.nama} habis (0). Setujui tetap tanpa mengurangi stok?`, 409, "stok_kosong");
    }
    // Klaim dulu secara kondisional agar tidak diproses dua kali.
    let klaim = await db.from("penukaran_poin")
      .update({ status: "selesai", tgl_selesai: new Date().toISOString() })
      .eq("id", id).eq("status", "pending").select("id").maybeSingle();
    if (klaim.error) { // toleran bila kolom tgl_selesai belum ada
      klaim = await db.from("penukaran_poin")
        .update({ status: "selesai" }).eq("id", id).eq("status", "pending").select("id").maybeSingle();
    }
    if (!klaim.data) return gagal("Penukaran ini sudah diproses.", 409, "sudah_diproses");
    if (hadiah && stok !== null && stok > 0) {
      let terkurang: unknown = null;
      let stokKini = stok;
      for (let coba = 0; coba < 3 && !terkurang && stokKini > 0; coba++) {
        const r = await db.from("katalog_hadiah")
          .update({ stok: stokKini - 1 }).eq("id", hadiah.id).eq("stok", stokKini)
          .select("id").maybeSingle();
        terkurang = r.data;
        if (!terkurang) {
          const segar = await db.from("katalog_hadiah").select("stok").eq("id", hadiah.id).maybeSingle();
          stokKini = Number(segar.data?.stok) || 0;
        }
      }
      if (!terkurang && body?.paksaStokKosong !== true) {
        await db.from("penukaran_poin").update({ status: "pending" }).eq("id", id);
        return gagal(`Stok ${hadiah.nama} baru saja habis.`, 409, "stok_kosong");
      }
    }
    return NextResponse.json({ ok: true, msg: `Penukaran disetujui${hadiah ? `: ${hadiah.nama}` : ""}.` });
  }

  // Tolak: kembalikan poin sebagai transaksi masuk tercatat.
  const alasan = teks(body?.alasan, 200);
  let anggotaId = p.anggota_id as string | null;
  if (!anggotaId) anggotaId = (await cariKepalaKk(db, p.kk_id))?.id ?? null;
  if (!anggotaId || poin <= 0) return badRequest("Penerima pengembalian poin tidak ditemukan.");
  const klaim = await db.from("penukaran_poin")
    .update({ status: "ditolak" }).eq("id", id).eq("status", "pending").select("id").maybeSingle();
  if (!klaim.data) return gagal("Penukaran ini sudah diproses.", 409, "sudah_diproses");
  const hasil = await ubahSaldoAnggota(db, {
    anggotaId, kkId: p.kk_id, jumlah: poin, sumber: "refund_tukar",
    keterangan: ket(admin, `Penukaran ditolak, ${poin} poin dikembalikan${alasan ? `: ${alasan}` : ""}`),
  });
  if (!hasil.ok) {
    await db.from("penukaran_poin").update({ status: "pending" }).eq("id", id);
    return hasilKeRespons(hasil, "");
  }
  return hasilKeRespons(hasil, `Penukaran ditolak. ${poin} poin dikembalikan ke ${hasil.nama}.`);
}

export async function POST(req: NextRequest) {
  const admin = await adminFromRequest(req);
  if (!admin) return NextResponse.json({ ok: false, error: "Sesi admin tidak valid." }, { status: 401 });
  if (!isServiceRoleReady()) return serverError();
  const body = await readJson(req);
  const aksi = teks(body?.aksi, 30) || "tambah";
  const db = getSupabaseAdmin();

  try {
    if (aksi === "setor") return await aksiSetor(db, admin, body, false);
    if (aksi === "setor_edit") return await aksiSetor(db, admin, body, true);
    if (aksi === "tukar_setujui") return await aksiTukar(db, admin, body, true);
    if (aksi === "tukar_tolak") return await aksiTukar(db, admin, body, false);

    if (aksi === "setor_hapus") {
      const setorId = parseUuid(body?.setorId);
      if (!setorId) return badRequest("Setoran tidak valid.");
      const { data: setor } = await db.from("setor_sampah").select("*").eq("id", setorId).maybeSingle();
      if (!setor) return badRequest("Setoran tidak ditemukan.");
      const anggotaId = await penerimaSetoran(db, setor, parseUuid(body?.anggotaId));
      const poin = Number(setor.poin_didapat) || 0;
      let hasil: Awaited<ReturnType<typeof ubahSaldoAnggota>> | null = null;
      if (poin !== 0) {
        if (!anggotaId) return badRequest("Penerima poin setoran ini tidak ditemukan.");
        hasil = await ubahSaldoAnggota(db, {
          anggotaId, kkId: setor.kk_id, jumlah: -poin, sumber: "koreksi_admin",
          keterangan: ket(admin, `Setoran ${setor.berat_kg} kg dihapus, ${poin} poin ditarik`),
          izinkanMinus: body?.izinkanMinus === true,
        });
        if (!hasil.ok) return hasilKeRespons(hasil, "");
      }
      const { error } = await db.from("setor_sampah").delete().eq("id", setorId);
      if (error) {
        if (hasil?.ok && anggotaId) {
          await ubahSaldoAnggota(db, {
            anggotaId, kkId: setor.kk_id, jumlah: poin, sumber: "koreksi_admin",
            keterangan: ket(admin, "Pembatalan hapus setoran (gagal menghapus)"),
          });
        }
        return gagal("Gagal menghapus setoran.");
      }
      await sinkronSaldoKk(db, setor.kk_id, { hitungKg: true });
      return NextResponse.json({ ok: true, msg: `Setoran dihapus${poin ? `, ${poin} poin ditarik dari ${hasil?.nama ?? "warga"}` : ""}.` });
    }

    if (aksi === "reset_semua") {
      const alasan = teks(body?.alasan, 200);
      if (!alasan) return badRequest("Alasan reset wajib diisi.");
      if (teks(body?.konfirmasi, 40) !== "RESET SEMUA POIN") {
        return badRequest("Ketik persis RESET SEMUA POIN untuk konfirmasi.");
      }
      const { data: semua, error } = await db.from("anggota_kk")
        .select("id, kk_id, saldo_poin").neq("saldo_poin", 0);
      if (error) return gagal("Gagal membaca saldo warga.");
      let berhasil = 0, gagalCount = 0;
      for (const a of semua ?? []) {
        const saldo = Number(a.saldo_poin) || 0;
        if (saldo === 0) continue;
        const hasil = await ubahSaldoAnggota(db, {
          anggotaId: a.id, kkId: a.kk_id, jumlah: -saldo, sumber: "reset_admin",
          keterangan: ket(admin, `Reset poin massal: ${alasan}`),
        });
        if (hasil.ok) berhasil++; else gagalCount++;
      }
      return NextResponse.json({
        ok: gagalCount === 0,
        msg: `Reset massal selesai: ${berhasil} warga menjadi 0 poin${gagalCount ? `, ${gagalCount} gagal (saldo berubah, ulangi)` : ""}.`,
        berhasil, gagal: gagalCount,
      }, { status: gagalCount === 0 ? 200 : 409 });
    }

    // tambah / koreksi / reset — satu warga.
    const anggotaId = parseUuid(body?.anggotaId);
    const kkId = parseUuid(body?.kkId);
    if (!anggotaId || !kkId) return badRequest("Data warga tidak valid.");
    const alasan = teks(body?.alasan, 200);

    if (aksi === "reset") {
      if (!alasan) return badRequest("Alasan reset wajib diisi.");
      const { data: anggota } = await db.from("anggota_kk")
        .select("nama, saldo_poin").eq("id", anggotaId).maybeSingle();
      if (!anggota) return badRequest("Anggota tidak ditemukan.");
      const saldo = Number(anggota.saldo_poin) || 0;
      if (saldo === 0) return NextResponse.json({ ok: true, msg: `Saldo ${anggota.nama} sudah 0 poin.`, saldoBaru: 0, nama: anggota.nama });
      const hasil = await ubahSaldoAnggota(db, {
        anggotaId, kkId, jumlah: -saldo, sumber: "reset_admin",
        keterangan: ket(admin, `Reset poin ke 0: ${alasan}`),
      });
      return hasilKeRespons(hasil, `Saldo ${hasil.nama} direset ke 0 poin.`);
    }

    const jumlah = Number(body?.jumlah);
    if (!Number.isFinite(jumlah) || jumlah === 0 || Math.abs(jumlah) > 100000 || !Number.isInteger(jumlah)) {
      return badRequest("Jumlah poin harus bilangan bulat bukan nol.");
    }
    let sumber = teks(body?.sumber, 40);
    let keterangan = teks(body?.keterangan, 200);
    let izinkanMinus = false;
    if (aksi === "koreksi") {
      if (!alasan) return badRequest("Alasan koreksi wajib diisi.");
      sumber = "koreksi_admin";
      keterangan = `Koreksi manual ${jumlah > 0 ? "+" : ""}${jumlah} poin: ${alasan}`;
      // Minus hanya bila admin menegaskan eksplisit + beralasan.
      izinkanMinus = body?.izinkanMinus === true;
    } else if (aksi === "tambah") {
      if (!sumber) return badRequest("Sumber poin wajib diisi.");
      if (sumber === "koreksi_admin") {
        if (!alasan) return badRequest("Alasan koreksi wajib diisi.");
        izinkanMinus = body?.izinkanMinus === true;
      }
    } else {
      return badRequest("Aksi tidak dikenal.");
    }
    const hasil = await ubahSaldoAnggota(db, {
      anggotaId, kkId, jumlah, sumber, izinkanMinus,
      keterangan: ket(admin, keterangan || sumber),
    });
    if (hasil.ok && Number(body?.beratKg)) await sinkronSaldoKk(db, kkId, { hitungKg: true });
    return hasilKeRespons(hasil, `${jumlah > 0 ? "+" : ""}${jumlah} poin untuk ${hasil.nama}. Saldo sekarang ${hasil.saldoBaru}.`);
  } catch {
    return serverError();
  }
}
