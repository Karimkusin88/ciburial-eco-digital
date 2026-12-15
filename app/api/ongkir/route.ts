// GET /api/ongkir?kode_pos=44165&berat_gram=1200 — pilihan ekspedisi
// + ongkir untuk ditampilkan di checkout. Angka final tetap dihitung
// ulang server saat pesanan dibuat (/api/pesanan/buat).
import { NextRequest, NextResponse } from "next/server";
import { rateLimited, tooMany, badRequest } from "@/lib/api-guard";
import { pilihanOngkirServer } from "@/lib/ongkir-server";
import { BERAT_DEFAULT_GRAM } from "@/lib/ongkir";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "ongkir", 60)) return tooMany();
  const kodePos = (req.nextUrl.searchParams.get("kode_pos") || "").replace(/\D/g, "");
  const berat = Number(req.nextUrl.searchParams.get("berat_gram"));
  if (kodePos.length !== 5) return badRequest("Kode pos harus 5 digit.");
  const beratGram =
    Number.isFinite(berat) && berat > 0 ? Math.min(berat, 1_000_000) : BERAT_DEFAULT_GRAM;
  const pilihan = await pilihanOngkirServer(kodePos, beratGram);
  return NextResponse.json({ ok: true, kode_pos: kodePos, berat_gram: beratGram, pilihan });
}
