// POST /api/tukar-poin/tukar { nfc_id, hadiah_id? , nama? }
// Harga poin ditentukan server: dari katalog_hadiah (bila hadiah_id ada)
// atau katalog bawaan lib/katalog-poin (dicocokkan per nama). Browser
// tidak pernah menentukan poin yang dipotong.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, badRequest, notFound, serverError, parseNfcId, parseUuid, readJson } from "@/lib/api-guard";
import { dataTukarPoin } from "@/lib/tukar-poin-server";
import { ATM_ITEMS } from "@/lib/katalog-poin";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "tukar-poin-tukar", 10)) return tooMany();
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!nfcId) return badRequest("ID kartu tidak valid.");
  const hadiahId = parseUuid(body?.hadiah_id);
  const nama = typeof body?.nama === "string" ? body.nama.trim().slice(0, 120) : "";
  if (!hadiahId && !nama) return badRequest("Hadiah tidak valid.");
  if (!isServiceRoleReady()) return serverError();

  try {
    const db = getSupabaseAdmin();
    const hasil = await dataTukarPoin(db, nfcId);
    if (!hasil) return notFound("Kartu tidak terdaftar.");
    const { warga } = hasil;

    // Tentukan hadiah + harga dari sumber server.
    let katalogId: string | null = null;
    let poin = 0;
    let namaHadiah = "";
    if (hadiahId) {
      const { data } = await db.from("katalog_hadiah")
        .select("id, nama, poin_dibutuhkan, aktif").eq("id", hadiahId).maybeSingle();
      if (!data || data.aktif === false) return badRequest("Hadiah tidak tersedia.");
      katalogId = data.id; poin = Number(data.poin_dibutuhkan); namaHadiah = data.nama;
    } else {
      const item = ATM_ITEMS.find((h) => h.nama === nama);
      if (!item) return badRequest("Hadiah tidak tersedia.");
      poin = item.poin_dibutuhkan; namaHadiah = item.nama;
      const { data: ada } = await db.from("katalog_hadiah")
        .select("id").eq("nama", item.nama).limit(1).maybeSingle();
      if (ada) katalogId = ada.id;
      else {
        const { data: inserted } = await db.from("katalog_hadiah")
          .insert({ nama: item.nama, kategori: item.kategori, poin_dibutuhkan: item.poin_dibutuhkan, stok: item.stok, aktif: true })
          .select("id").single();
        katalogId = inserted?.id ?? null;
      }
    }
    if (!katalogId || !(poin > 0)) return serverError();
    if (warga.saldo_poin < poin) {
      return NextResponse.json({ ok: false, error: "Poin tidak cukup." }, { status: 409 });
    }

    // Potong saldo secara kondisional (anti balapan dua permintaan).
    const { data: terpotong } = await db.from("anggota_kk")
      .update({ saldo_poin: warga.saldo_poin - poin })
      .eq("id", warga.id).gte("saldo_poin", poin)
      .select("saldo_poin").maybeSingle();
    if (!terpotong) {
      return NextResponse.json({ ok: false, error: "Poin tidak cukup." }, { status: 409 });
    }

    const { error: errInsert } = await db.from("penukaran_poin").insert({
      kk_id: warga.kk_id,
      anggota_id: warga.id,
      hadiah_id: katalogId,
      poin_dipakai: poin,
      status: "pending",
    });
    if (errInsert) {
      // Kembalikan poin bila pencatatan gagal.
      await db.from("anggota_kk")
        .update({ saldo_poin: warga.saldo_poin }).eq("id", warga.id);
      return serverError();
    }

    const segar = await dataTukarPoin(db, nfcId);
    return NextResponse.json({ ok: true, nama_hadiah: namaHadiah, ...(segar?.publik ?? {}) });
  } catch {
    return serverError();
  }
}
