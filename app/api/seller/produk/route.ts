// POST /api/seller/produk { id?, nama, deskripsi, harga, kategori, fotos }
// DELETE /api/seller/produk { id } — hanya produk toko sendiri.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { kolomBelumAda } from "../../pesanan/_pesanan";
import { tokoDariRequest } from "@/lib/seller-server";
import { normalisasiKategoriProduk } from "@/lib/kategori-produk";

function teks(v: unknown, maks: number): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}

export async function POST(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const nama = teks(body?.nama, 120);
  const harga = Number(body?.harga);
  if (!nama || !(harga > 0) || harga > 1_000_000_000) return badRequest("Nama dan harga valid wajib diisi.");
  const fotos = Array.isArray(body?.fotos)
    ? body.fotos.filter((f): f is string => typeof f === "string" && f.startsWith("https://")).slice(0, 5)
    : [];
  if (!isServiceRoleReady()) return serverError();
  const stokMentah = Number(body?.stok);
  const beratMentah = Number(body?.berat_gram);
  const dasar = {
    nama,
    deskripsi: teks(body?.deskripsi, 2000),
    harga,
    tag: normalisasiKategoriProduk(teks(body?.kategori, 60), nama),
    foto: fotos[0] ?? "",
    fotos,
    toko_id: tokoId,
    aktif: true,
  };
  // Stok & berat untuk ongkir ekspedisi. Kolomnya bisa belum ada di
  // skema live; bila belum ada, produk tetap tersimpan tanpa keduanya.
  const lengkap = {
    ...dasar,
    stok:
      Number.isFinite(stokMentah) && stokMentah >= 0
        ? Math.min(1_000_000, Math.floor(stokMentah))
        : null,
    berat_gram:
      Number.isFinite(beratMentah) && beratMentah > 0
        ? Math.min(1_000_000, Math.round(beratMentah))
        : null,
  };
  try {
    const db = getSupabaseAdmin();
    const id = parseUuid(body?.id);
    const simpan = (payload: Record<string, unknown>) =>
      id
        ? db.from("produk").update(payload).eq("id", id).eq("toko_id", tokoId)
        : db.from("produk").insert(payload);
    let { error } = await simpan(lengkap);
    if (error && kolomBelumAda(error)) ({ error } = await simpan(dasar));
    if (error) return serverError();
    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}

export async function DELETE(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const id = parseUuid(body?.id);
  if (!id) return badRequest("Produk tidak valid.");
  if (!isServiceRoleReady()) return serverError();
  try {
    const { error } = await getSupabaseAdmin().from("produk").delete().eq("id", id).eq("toko_id", tokoId);
    if (error) return serverError();
    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}
