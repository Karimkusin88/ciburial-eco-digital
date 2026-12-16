import { NextResponse } from "next/server";
import { ambilInfoLayanan, topikValid } from "@/lib/info-layanan";

// Selipan info halaman layanan dari RSS (cache server 30 menit).
export async function GET(req: Request) {
  const topik = new URL(req.url).searchParams.get("topik");
  if (!topikValid(topik)) {
    return NextResponse.json({ ok: false, info: [] }, { status: 400 });
  }
  try {
    const info = await ambilInfoLayanan(topik);
    return NextResponse.json(
      { ok: true, info },
      { headers: { "cache-control": "public, s-maxage=1800, stale-while-revalidate=3600" } },
    );
  } catch {
    return NextResponse.json({ ok: true, info: [] });
  }
}
