// POST/DELETE /api/admin/storage — unggah/hapus file bucket panel admin.
// Sesi admin wajib, diselesaikan dengan refresh diam-diam
// (resolveAdminSession): cookie token baru ditulis ke balasan mana pun
// agar rotasi refresh_token tersimpan, sama seperti /api/admin/data.
//
// Keamanan unggahan: tipe file dibatasi per bucket (gambar/PDF pada
// umumnya; video hanya bucket video/aset kampung; dokumen kantor hanya
// dokumen-hub — sesuai pemakaian panel admin yang ada), ekstensi dan
// MIME harus cocok, path tidak boleh mengandung ../ dan nama file
// dibersihkan. SVG/HTML/JS tidak diterima (bisa membawa skrip).
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  type AdminTokens,
} from "@/lib/admin-auth";
import { bolehBucketAdmin } from "@/lib/admin-portal";
import { catatAuditAdmin } from "@/lib/admin-audit";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";
import { tandaFileCocok } from "@/lib/file-signature";

// Ekstensi → MIME yang diterima untuk ekstensi itu.
const GAMBAR: Record<string, string[]> = {
  jpg: ["image/jpeg"], jpeg: ["image/jpeg"], png: ["image/png"],
  webp: ["image/webp"], gif: ["image/gif"], avif: ["image/avif"],
};
const PDF: Record<string, string[]> = { pdf: ["application/pdf"] };
const VIDEO: Record<string, string[]> = {
  mp4: ["video/mp4"], webm: ["video/webm"], mov: ["video/quicktime"],
};
const DOKUMEN: Record<string, string[]> = {
  ...PDF,
  doc: ["application/msword"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
  ppt: ["application/vnd.ms-powerpoint"],
  pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  xls: ["application/vnd.ms-excel"],
  xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
};

const IZIN_BUCKET: Record<string, Record<string, string[]>> = {
  "kegiatan-foto": GAMBAR,
  "foto-kandidat": GAMBAR,
  "buku-sampul": GAMBAR,
  "galeri-hub": GAMBAR,
  "dokumen-hub": DOKUMEN,
  "video-hub": VIDEO,
  // Aset kampung di panel admin menerima foto dan video pendek kegiatan.
  "ciburial-assets": { ...GAMBAR, ...PDF, ...VIDEO },
};
const BUCKETS = new Set(Object.keys(IZIN_BUCKET));

/** Path aman: tanpa ../, tanpa awalan /, tanpa segmen kosong/titik. */
function pathAman(path: string): boolean {
  if (!path || path.length > 300) return false;
  if (path.startsWith("/") || path.includes("\\") || path.includes("\0")) return false;
  return path.split("/").every(
    (seg) => seg.length > 0 && seg !== "." && seg !== ".." && /^[a-zA-Z0-9._-]+$/.test(seg)
  );
}

/** Bersihkan nama file: buang karakter di luar [a-zA-Z0-9._-],
 *  rapikan titik berurutan, ekstensi huruf kecil. Direktori dipertahankan
 *  setelah dibersihkan per segmen. Mengembalikan null bila hasilnya
 *  tidak punya nama/ekstensi yang masuk akal. */
function bersihkanPath(path: string): string | null {
  const segmen = path.split("/").filter((s) => s && s !== "." && s !== "..");
  if (segmen.length === 0) return null;
  const bersih = segmen.map((seg, i) => {
    let s = seg.replace(/[^a-zA-Z0-9._-]/g, "-").replace(/\.{2,}/g, ".").replace(/^-+|-+$/g, "");
    if (i === segmen.length - 1) {
      const titik = s.lastIndexOf(".");
      if (titik <= 0) return "";
      s = s.slice(0, titik).replace(/\.+$/g, "") + "." + s.slice(titik + 1).toLowerCase();
    }
    return s;
  });
  if (bersih.some((s) => !s)) return null;
  const hasil = bersih.join("/");
  return pathAman(hasil) ? hasil : null;
}

function ekstensi(path: string): string {
  const titik = path.lastIndexOf(".");
  return titik >= 0 ? path.slice(titik + 1).toLowerCase() : "";
}

type Balas = (body: { error: { message: string } | null; path?: string }, status?: number) => NextResponse;

/** null = tidak berwenang. Balas selalu membawa cookie sesi baru bila ada. */
async function sesiAdmin(req: NextRequest): Promise<{ balas: Balas; email: string; peran: import("@/lib/admin-portal").AdminRole[] } | null> {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  if (!sesi) return null;
  const tokensBaru: AdminTokens | null = sesi.tokensBaru;
  const balas: Balas = (body, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (tokensBaru) setAdminCookies(res, tokensBaru);
    return res;
  };
  return { balas, email: sesi.email, peran: sesi.peran };
}

export async function POST(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  if (!sesi)
    return NextResponse.json({ error: { message: "Tidak berwenang." } }, { status: 401 });
  const { balas } = sesi;
  if (!isServiceRoleReady())
    return balas({ error: { message: "Layanan sedang tidak tersedia. Coba lagi nanti." } }, 503);
  const form = await req.formData().catch(() => null);
  const bucket = String(form?.get("bucket") ?? "");
  const pathMentah = String(form?.get("path") ?? "");
  const file = form?.get("file");
  if (!BUCKETS.has(bucket) || !(file instanceof File))
    return balas({ error: { message: "Permintaan tidak valid." } }, 400);
  if (!bolehBucketAdmin(sesi.peran, bucket))
    return balas({ error: { message: "Berkas ini di luar portal Anda." } }, 403);

  const path = bersihkanPath(pathMentah);
  if (!path)
    return balas({ error: { message: "Nama file tidak valid. Ganti nama file dengan huruf/angka biasa, lalu unggah lagi." } }, 400);

  const ext = ekstensi(path);
  const mimeDiizinkan = IZIN_BUCKET[bucket][ext];
  if (!mimeDiizinkan) {
    const daftar = Object.keys(IZIN_BUCKET[bucket]).join(", ");
    return balas({ error: { message: `Tipe file .${ext || "?"} tidak diterima di sini. Yang boleh: ${daftar}.` } }, 400);
  }
  // MIME dari browser harus cocok dengan ekstensi (bila browser
  // mengirimnya; sebagian browser mengosongkan MIME dokumen kantor).
  if (file.type && !mimeDiizinkan.includes(file.type))
    return balas({ error: { message: "Isi file tidak cocok dengan ekstensinya. Periksa file-nya, lalu unggah lagi." } }, 400);
  if (file.size === 0)
    return balas({ error: { message: "File kosong." } }, 400);
  if (file.size > 25 * 1024 * 1024)
    return balas({ error: { message: "File terlalu besar (maks 25 MB)." } }, 400);
  const kepala = Buffer.from(await file.slice(0, 64).arrayBuffer());
  if (!tandaFileCocok(ext, kepala))
    return balas({ error: { message: "Isi file tidak cocok dengan ekstensinya. Periksa file-nya, lalu unggah lagi." } }, 400);

  const { error } = await getSupabaseAdmin().storage.from(bucket)
    .upload(path, file, {
      upsert: form?.get("upsert") === "1",
      // Content-Type ditentukan server dari ekstensi yang sudah
      // divalidasi, bukan dari klaim klien.
      contentType: mimeDiizinkan[0],
    });
  if (!error) catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: "storage:unggah", target: bucket });
  // path hasil pembersihan dikembalikan agar pemanggil bisa memakai
  // nama finalnya (nama yang sudah bersih tidak berubah).
  return balas({ error: error ? { message: error.message } : null, path });
}

export async function DELETE(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  if (!sesi)
    return NextResponse.json({ error: { message: "Tidak berwenang." } }, { status: 401 });
  const { balas } = sesi;
  if (!isServiceRoleReady())
    return balas({ error: { message: "Layanan sedang tidak tersedia. Coba lagi nanti." } }, 503);
  const b = await readJson(req);
  const bucket = typeof b?.bucket === "string" ? b.bucket : "";
  const paths = Array.isArray(b?.paths)
    ? (b.paths as unknown[]).filter((p): p is string => typeof p === "string" && pathAman(p)) : [];
  if (!BUCKETS.has(bucket) || paths.length === 0 || paths.length > 100)
    return balas({ error: { message: "Permintaan tidak valid." } }, 400);
  if (!bolehBucketAdmin(sesi.peran, bucket))
    return balas({ error: { message: "Berkas ini di luar portal Anda." } }, 403);
  const { error } = await getSupabaseAdmin().storage.from(bucket).remove(paths);
  if (!error) catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: "storage:hapus", target: bucket });
  return balas({ error: error ? { message: error.message } : null });
}
