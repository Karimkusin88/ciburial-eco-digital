// SEMENTARA — unggah foto Galeri atas arahan Ubay 15 Des 2026.
// Route ini dihapus segera sesudah unggahan selesai. Token sekali
// pakai dicek lewat hash-nya; token aslinya tidak ada di kode.
import { NextRequest, NextResponse } from "next/server";
import { createHash, timingSafeEqual } from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";

const HASH_TOKEN =
  "10c042e88c8e2f2eb7e5d69bd3e77d081c5520ae26631c1512ae60c034a95cb4";

function tokenBenar(req: NextRequest): boolean {
  const token = req.headers.get("x-unggah-token") ?? "";
  const hash = createHash("sha256").update(token).digest();
  const benar = Buffer.from(HASH_TOKEN, "hex");
  return hash.length === benar.length && timingSafeEqual(hash, benar);
}

export async function POST(req: NextRequest) {
  if (!tokenBenar(req))
    return NextResponse.json({ error: "Tidak berwenang." }, { status: 401 });
  if (!isServiceRoleReady())
    return NextResponse.json({ error: "Layanan tidak tersedia." }, { status: 503 });

  const form = await req.formData().catch(() => null);
  if (!form) return NextResponse.json({ error: "Form tidak valid." }, { status: 400 });
  const judul = String(form.get("judul") ?? "").trim();
  const tanggal = String(form.get("tanggal") ?? "").trim();
  const kategori = String(form.get("kategori") ?? "").trim();
  const deskripsi = String(form.get("deskripsi") ?? "").trim();
  const files = form.getAll("foto").filter((f): f is File => f instanceof File);
  if (!judul || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) || !kategori || files.length === 0 || files.length > 10)
    return NextResponse.json({ error: "Isian tidak valid." }, { status: 400 });

  const supabase = getSupabaseAdmin();
  const urls: string[] = [];
  for (const file of files) {
    if (file.type !== "image/jpeg" || file.size === 0 || file.size > 10 * 1024 * 1024)
      return NextResponse.json({ error: "Foto harus JPEG maks 10 MB." }, { status: 400 });
    const nama = `ast_${Date.now()}_${urls.length}.jpg`;
    const { error } = await supabase.storage
      .from("ciburial-assets")
      .upload(nama, file, { contentType: "image/jpeg" });
    if (error)
      return NextResponse.json({ error: "Unggah gagal: " + error.message }, { status: 500 });
    urls.push(
      supabase.storage.from("ciburial-assets").getPublicUrl(nama).data.publicUrl
    );
  }

  const { data, error } = await supabase
    .from("kegiatan")
    .insert({ judul, tanggal, kategori, deskripsi, foto: urls.join(",") })
    .select("id,judul,tanggal,kategori,foto")
    .single();
  if (error)
    return NextResponse.json({ error: "Simpan gagal: " + error.message }, { status: 500 });
  return NextResponse.json({ ok: true, kegiatan: data });
}
