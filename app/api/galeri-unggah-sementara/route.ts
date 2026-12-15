// Jalur unggah sementara Galeri sudah ditutup sesudah dipakai
// 15 Des 2026. File ini sengaja tinggal penolak 404 karena push
// snapshot tidak bisa menghapus file dari repo.
import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json({ error: "Tidak ditemukan." }, { status: 404 });
}

// Ditutup 15 Des 2026.
