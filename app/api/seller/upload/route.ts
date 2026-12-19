// POST /api/seller/upload (multipart, field "file") — upload gambar
// produk/toko lewat server ke bucket ciburial-assets, maks 5 MB.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, serverError } from "@/lib/api-guard";
import { tokoDariRequest } from "@/lib/seller-server";
import { tandaFileCocok } from "@/lib/file-signature";
import { randomUUID } from "crypto";

const TIPE: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif",
};

export async function POST(req: NextRequest) {
  const tokoId = await tokoDariRequest(req);
  if (!tokoId) return NextResponse.json({ ok: false, error: "Sesi penjual tidak valid." }, { status: 401 });
  if (!isServiceRoleReady()) return serverError();
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return badRequest("File tidak ditemukan.");
    const ext = TIPE[file.type];
    if (!ext) return badRequest("Hanya gambar JPG/PNG/WebP/GIF.");
    if (file.size > 5 * 1024 * 1024) return badRequest("Gambar maksimal 5 MB.");
    const isi = Buffer.from(await file.arrayBuffer());
    if (!tandaFileCocok(ext, isi)) return badRequest("Isi file tidak cocok dengan tipe gambarnya.");
    const nama = `seller/${tokoId}/${randomUUID()}.${ext}`;
    const db = getSupabaseAdmin();
    const { error } = await db.storage.from("ciburial-assets")
      .upload(nama, isi, { contentType: file.type });
    if (error) return serverError();
    const url = db.storage.from("ciburial-assets").getPublicUrl(nama).data.publicUrl;
    return NextResponse.json({ ok: true, url });
  } catch {
    return serverError();
  }
}
