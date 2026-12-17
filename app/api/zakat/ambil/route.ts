// POST /api/zakat/ambil { nfc_id, tipe, amil_nama, konfirmasi_amil }
// Penyerahan kiosk: amil wajib menyebut nama, stok dijaga server,
// jatah pro-rata bila beras terkumpul kurang dari target, tercatat
// siapa amilnya, dan keluarga menerima tanda terima WA pribadi.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, sesiBoleh } from "@/lib/admin-auth";
import { badRequest, notFound, parseNfcId, rateLimited, readJson, serverError, tooMany } from "@/lib/api-guard";
import {
  catatAuditZakat, fmtKg, fmtRp, kwitansiWaZakat, ringkasanZakat,
  statusZakatByNfc, tahunIniWib,
} from "@/lib/zakat-server";

export async function POST(req: NextRequest) {
  if (rateLimited(req, "zakat-ambil")) return tooMany();
  // Penyerahan jatah wajib sesi admin (amil yang login di perangkat
  // kiosk): nama amil teks bebas saja tidak cukup — tanpa ini siapa
  // pun yang tahu UID mustahiq bisa menandai jatah sudah diambil
  // dari mana saja dan keluarga kehilangan haknya.
  const sesiAdmin = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  if (!sesiAdmin) {
    return NextResponse.json(
      { ok: false, error: "Penyerahan zakat wajib oleh amil yang login admin di perangkat ini. Login dulu di /admin, lalu ulangi." },
      { status: 401 }
    );
  }
  if (!sesiBoleh(sesiAdmin, ["bendahara"])) {
    return NextResponse.json(
      { ok: false, error: "Penyerahan zakat wajib oleh Bendahara atau Admin Utama yang login di perangkat ini." },
      { status: 403 }
    );
  }
  const body = await readJson(req);
  const nfcId = parseNfcId(body?.nfc_id);
  const tipe = body?.tipe;
  const amilNama = typeof body?.amil_nama === "string" ? body.amil_nama.trim().slice(0, 80) : "";
  if (!nfcId || (tipe !== "zakat_beras" && tipe !== "santunan_uang")) {
    return badRequest("Data pengambilan tidak valid.");
  }
  if (body?.konfirmasi_amil !== true || !amilNama) {
    return badRequest("Nama amil dan konfirmasi penyerahan wajib diisi.");
  }
  try {
    const db = getSupabaseAdmin();
    const [status, ringkas] = await Promise.all([statusZakatByNfc(db, nfcId), ringkasanZakat(db)]);
    if (!status) return notFound("Kartu tidak terdata.");
    let jumlah: number;
    if (tipe === "zakat_beras") {
      if (!status.isMustahiq) return NextResponse.json({ ok: false, error: "Keluarga ini tidak terdaftar sebagai penerima zakat beras." }, { status: 403 });
      if (status.sudahAmbilBeras) return NextResponse.json({ ok: false, error: "Jatah utama beras sudah diambil. Jalur tambahan dicatat admin dengan alasan." }, { status: 409 });
      jumlah = status.totalJatahBeras;
      if (!(jumlah > 0) || jumlah > ringkas.stokBerasKg + 0.0001) {
        return NextResponse.json({ ok: false, error: "Stok beras zakat belum cukup untuk penyerahan ini." }, { status: 409 });
      }
    } else {
      if (status.yatimCount === 0) return NextResponse.json({ ok: false, error: "Tidak ada santunan yatim untuk keluarga ini." }, { status: 403 });
      if (status.sudahAmbilUang) return NextResponse.json({ ok: false, error: "Santunan sudah diambil." }, { status: 409 });
      jumlah = status.totalSantunanUang;
      if (jumlah > ringkas.sisaUang) {
        return NextResponse.json({ ok: false, error: "Saldo uang zakat/infaq belum cukup untuk santunan ini." }, { status: 409 });
      }
    }
    const payload: Record<string, unknown> = {
      kk_id: status.kk_id, tahun: tahunIniWib(), tipe, jumlah,
      status: "aktif", amil_nama: amilNama,
      kategori_asnaf: status.kategoriAsnaf || null,
      // Kiosk menyerahkan jatah utama saja; jalur tambahan dobel/
      // tripel dicatat admin dengan alasan.
      jalur: "utama", judul: null, alasan: null,
      jatah_ideal: tipe === "zakat_beras" ? status.jatahIdealBeras : null,
      faktor_pro_rata: tipe === "zakat_beras" ? status.faktorProRata : null,
    };
    let hasil = await db.from("pengambilan_zakat").insert(payload).select("id").maybeSingle();
    if (hasil.error && /status|amil_|kategori_asnaf|jatah_ideal|faktor|jalur|judul|alasan/.test(hasil.error.message)) {
      hasil = await db.from("pengambilan_zakat")
        .insert({ kk_id: status.kk_id, tahun: tahunIniWib(), tipe, jumlah })
        .select("id").maybeSingle();
    }
    if (hasil.error) return NextResponse.json({ ok: false, error: "Penyerahan sudah tercatat atau gagal disimpan." }, { status: 409 });
    await catatAuditZakat(db, "serahkan_kiosk", amilNama, { id: hasil.data?.id, ...payload });
    await kwitansiWaZakat(db, {
      kkId: status.kk_id, kunci: `zakat:kwitansi:serah:${hasil.data?.id}`,
      judul: "Tanda Terima Zakat", oleh: amilNama,
      baris: [`Keluarga Bapak/Ibu menerima ${tipe === "zakat_beras" ? fmtKg(jumlah) + " beras zakat" : fmtRp(jumlah) + " santunan yatim"} tahun ${status.tahun}, diserahkan amil ${amilNama}.`],
    });
    return NextResponse.json({ ok: true, jumlah });
  } catch {
    return serverError();
  }
}
