// POST /api/pembeli/keluar — hapus cookie sesi pembeli.
import { NextResponse } from "next/server";
import { cookiePembeliHapus } from "@/lib/pembeli-server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(cookiePembeliHapus());
  return res;
}
