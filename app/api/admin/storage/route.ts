import { NextRequest, NextResponse } from "next/server";
import { adminFromRequest } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";

const BUCKETS = new Set([
  "kegiatan-foto","ciburial-assets","foto-kandidat","dokumen-hub","buku-sampul",
  "video-hub","galeri-hub",
]);
const PATH_OK = /^[a-zA-Z0-9._/-]+$/;

export async function POST(req: NextRequest) {
  if (!(await adminFromRequest(req)))
    return NextResponse.json({ error: { message: "Tidak berwenang." } }, { status: 401 });
  const form = await req.formData().catch(() => null);
  const bucket = String(form?.get("bucket") ?? "");
  const path = String(form?.get("path") ?? "");
  const file = form?.get("file");
  if (!BUCKETS.has(bucket) || !PATH_OK.test(path) || !(file instanceof File))
    return NextResponse.json({ error: { message: "Permintaan tidak valid." } }, { status: 400 });
  if (file.size > 25 * 1024 * 1024)
    return NextResponse.json({ error: { message: "File terlalu besar (maks 25 MB)." } }, { status: 400 });
  const { error } = await getSupabaseAdmin().storage.from(bucket)
    .upload(path, file, { upsert: form?.get("upsert") === "1", contentType: file.type || undefined });
  return NextResponse.json({ error: error ? { message: error.message } : null });
}

export async function DELETE(req: NextRequest) {
  if (!(await adminFromRequest(req)))
    return NextResponse.json({ error: { message: "Tidak berwenang." } }, { status: 401 });
  const b = await readJson(req);
  const bucket = typeof b?.bucket === "string" ? b.bucket : "";
  const paths = Array.isArray(b?.paths)
    ? (b.paths as unknown[]).filter((p): p is string => typeof p === "string" && PATH_OK.test(p)) : [];
  if (!BUCKETS.has(bucket) || paths.length === 0)
    return NextResponse.json({ error: { message: "Permintaan tidak valid." } }, { status: 400 });
  const { error } = await getSupabaseAdmin().storage.from(bucket).remove(paths);
  return NextResponse.json({ error: error ? { message: error.message } : null });
}
