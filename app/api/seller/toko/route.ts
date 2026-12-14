// POST /api/seller/toko { nama_toko, deskripsi, foto_toko }
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";

export async function POST(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  const body = await readJson(req);
  const nama = typeof body?.nama_toko === "string" ? body.nama_toko.trim().slice(0, 120) : "";
  if (!nama) return badRequest("Nama toko tidak boleh kosong.");
  const foto = typeof body?.foto_toko === "string" && body.foto_toko.startsWith("https://")
    ? body.foto_toko.slice(0, 500) : "";
  if (!isServiceRoleReady()) return serverError();
  try {
    const { error } = await getSupabaseAdmin().from("toko").update({
      nama_toko: nama,
      deskripsi: typeof body?.deskripsi === "string" ? body.deskripsi.trim().slice(0, 2000) : "",
      foto_toko: foto,
    }).eq("id", tokoId);
    if (error) return serverError();
    return NextResponse.json({ ok: true });
  } catch {
    return serverError();
  }
}
