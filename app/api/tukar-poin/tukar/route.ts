// POST /api/tukar-poin/tukar { nfc_id, hadiah_id }
// Katalog hadiah HANYA dari database (katalog_hadiah): harga poin,
// status aktif, dan stok dicek ulang di server saat permintaan dibuat;
// browser tidak pernah menentukan poin yang dipotong dan tidak ada
// katalog bawaan di kode.
//
// Alur reservasi stok: stok dikurangi 1 saat permintaan dibuat
// (update kondisional anti-balapan), poin pemilik kartu dipotong,
// lalu penukaran dicatat berstatus "pending" menunggu persetujuan
// pengurus. Bila pengurus menolak, poin DAN stok yang dipesan wajib
// dikembalikan (jalur tukar_tolak di API admin poin). Bila pengurus
// menyetujui, stok TIDAK dikurangi lagi karena sudah dipesan di sini.
import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, notFound, serverError, parseNfcId, parseUuid, readJson } from "@/lib/api-guard";
import { dataTukarPoin } from "@/lib/tukar-poin-server";
import { ubahSaldoAnggota } from "@/lib/warga-server";

interface HadiahDb {
  id: string; nama: string; kategori: string;
  poin_dibutuhkan: number; stok: number | null; aktif?: boolean | null;
}

/** Baca hadiah dari DB; toleran bila kolom aktif belum ada di tabel. */
async function bacaHadiah(db: SupabaseClient, hadiahId: string): Promise<HadiahDb | null> {
  const r = await db.from("katalog_hadiah")
    .select("id, nama, kategori, poin_dibutuhkan, stok, aktif")
    .eq("id", hadiahId).maybeSingle();
  if (!r.error) return (r.data as HadiahDb | null) ?? null;
  if (!/aktif/i.test(r.error.message)) return null;
  const alt = await db.from("katalog_hadiah")
    .select("id, nama, kategori, poin_dibutuhkan, stok")
    .eq("id", hadiahId).maybeSingle();
  return (alt.data as HadiahDb | null) ?? null;
}

/**
 * Ubah stok sebesar delta secara kondisional (hanya bila stok masih
 * sama dengan yang dibaca; baca ulang + coba lagi saat balapan).
 * Mengembalikan stok sesudah perubahan, atau null bila tidak berhasil
 * (stok habis / berubah terus / delta negatif melewati nol).
 */
async function ubahStok(db: SupabaseClient, hadiahId: string, delta: number): Promise<number | null> {
  for (let coba = 0; coba < 4; coba++) {
    const { data, error } = await db.from("katalog_hadiah")
      .select("stok").eq("id", hadiahId).maybeSingle();
    if (error || !data || data.stok === null || data.stok === undefined) return null;
    const stokKini = Number(data.stok);
    if (!Number.isFinite(stokKini) || stokKini + delta < 0) return null;
    const { data: terupdate, error: errUp } = await db.from("katalog_hadiah")
      .update({ stok: stokKini + delta })
      .eq("id", hadiahId).eq("stok", data.stok)
      .select("stok").maybeSingle();
    if (!errUp && terupdate) return Number(terupdate.stok);
  }
  return null;
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "tukar-poin-tukar", 10)) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("ID kartu tidak valid.");
  const hadiahId = parseUuid(body?.hadiah_id);
  if (!hadiahId) return badRequest("Hadiah tidak valid. Pilih hadiah dari katalog.");
  if (!isServiceRoleReady()) return serverError();

  try {
    const db = getSupabaseAdmin();
    const hasil = await dataTukarPoin(db, nfcId);
    if (!hasil) return notFound("Kartu tidak terdaftar.");
    const { warga } = hasil;

    // Maks 2 penukaran pending per orang: stok tidak bisa dikunci
    // massal dan saldo tidak terkuras jadi reservasi menumpuk.
    const { count: pendingKini } = await db
      .from("penukaran_poin")
      .select("id", { count: "exact", head: true })
      .eq("anggota_id", warga.id)
      .eq("status", "pending");
    if ((pendingKini ?? 0) >= 2) {
      return NextResponse.json(
        { ok: false, error: "Kamu masih punya 2 penukaran menunggu persetujuan. Tunggu diproses pengurus dulu." },
        { status: 409 }
      );
    }

    const hadiah = await bacaHadiah(db, hadiahId);
    if (!hadiah || hadiah.aktif === false) {
      return badRequest("Hadiah ini sudah tidak tersedia. Muat ulang katalog untuk melihat pilihan terbaru.");
    }
    const poin = Number(hadiah.poin_dibutuhkan);
    if (!Number.isInteger(poin) || poin <= 0) {
      return badRequest("Harga poin hadiah ini belum diatur dengan benar oleh pengurus.");
    }
    if (hadiah.stok === null || hadiah.stok === undefined) {
      return NextResponse.json(
        { ok: false, error: `Stok ${hadiah.nama} belum diatur pengurus, jadi belum bisa ditukar.` },
        { status: 409 }
      );
    }
    if (Number(hadiah.stok) <= 0) {
      return NextResponse.json(
        { ok: false, error: `Stok ${hadiah.nama} habis. Pilih hadiah lain atau tunggu stok diisi lagi.` },
        { status: 409 }
      );
    }
    if (warga.saldo_poin < poin) {
      return NextResponse.json(
        { ok: false, error: `Poin kamu ${warga.saldo_poin}, belum cukup untuk ${hadiah.nama} (${poin} poin).` },
        { status: 409 }
      );
    }

    // Reservasi stok lebih dulu: permintaan yang tercatat pending
    // sudah memegang satu unit, jadi stok bebas tidak bisa dijanjikan
    // ke dua warga sekaligus.
    const stokSesudahPesan = await ubahStok(db, hadiah.id, -1);
    if (stokSesudahPesan === null) {
      return NextResponse.json(
        { ok: false, error: `Stok ${hadiah.nama} baru saja habis. Pilih hadiah lain atau tunggu stok diisi lagi.` },
        { status: 409 }
      );
    }
    const lepasReservasi = () => ubahStok(db, hadiah.id, +1);

    // Potong saldo per orang (pemilik kartu) secara kondisional +
    // riwayat keluar (negatif) + sinkron saldo KK turunan.
    const potong = await ubahSaldoAnggota(db, {
      anggotaId: warga.id, kkId: warga.kk_id, jumlah: -poin,
      sumber: "tukar_poin", keterangan: `Tukar hadiah: ${hadiah.nama} (menunggu persetujuan)`,
    });
    if (!potong.ok) {
      await lepasReservasi();
      return NextResponse.json(
        { ok: false, error: potong.kode === "minus" ? "Poin kamu belum cukup untuk hadiah ini." : "Gagal memproses penukaran. Poin dan stok tidak berubah." },
        { status: potong.kode === "minus" ? 409 : 503 }
      );
    }

    const { error: errInsert } = await db.from("penukaran_poin").insert({
      kk_id: warga.kk_id,
      anggota_id: warga.id,
      hadiah_id: hadiah.id,
      poin_dipakai: poin,
      status: "pending",
    });
    if (errInsert) {
      // Kembalikan poin sebagai transaksi masuk tercatat + lepas stok.
      await ubahSaldoAnggota(db, {
        anggotaId: warga.id, kkId: warga.kk_id, jumlah: poin,
        sumber: "refund_tukar",
        keterangan: `Pengembalian poin, pencatatan penukaran ${hadiah.nama} gagal`,
      });
      await lepasReservasi();
      return serverError("Permintaan belum tercatat, poin kamu dikembalikan. Coba lagi sebentar.");
    }

    const segar = await dataTukarPoin(db, nfcId);
    return NextResponse.json({
      ok: true,
      status: "pending",
      nama_hadiah: hadiah.nama,
      poin_dipakai: poin,
      pesan: `Permintaan ${hadiah.nama} terkirim dan menunggu persetujuan pengurus. Stok sudah dipesan untuk kamu; ambil hadiahnya ke pengurus bank sampah setelah disetujui, bawa Kartu Warga yang sama.`,
      ...(segar?.publik ?? {}),
    });
  } catch {
    return serverError();
  }
}
