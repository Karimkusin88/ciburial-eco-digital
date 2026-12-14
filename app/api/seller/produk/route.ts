// POST /api/seller/produk { id?, nama, deskripsi, harga, kategori, fotos }
// DELETE /api/seller/produk { id } — hanya produk toko sendiri.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";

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
  const payload = {
    nama,
    deskripsi: teks(body?.deskripsi, 2000),
    harga,
    tag: teks(body?.kategori, 40) || "makanan",
    foto: fotos[0] ?? "",
    fotos,
    toko_id: tokoId,
    aktif: true,
  };
  try {
    const db = getSupabaseAdmin();
    const id = parseUuid(body?.id);
    const { error } = id
      ? await db.from("produk").update(payload).eq("id", id).eq("toko_id", tokoId)
      : await db.from("produk").insert(payload);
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
