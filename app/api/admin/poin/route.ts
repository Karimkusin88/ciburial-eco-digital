// POST /api/admin/poin { anggotaId, kkId, jumlah, sumber, keterangan, beratKg? }
// Tambah poin dari panel admin (sesi admin wajib). Pengganti jalur
// browser lib/ecoReward.ts yang dulu menyentuh tabel warga langsung.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { badRequest, readJson, serverError, parseUuid } from "@/lib/api-guard";
import { adminFromRequest } from "@/lib/admin-auth";

export async function POST(req: NextRequest) {
  if (!(await adminFromRequest(req))) {
    return NextResponse.json({ ok: false, error: "Sesi admin tidak valid." }, { status: 401 });
  }
  const body = await readJson(req);
  const anggotaId = parseUuid(body?.anggotaId);
  const kkId = parseUuid(body?.kkId);
  const jumlah = Number(body?.jumlah);
  const sumber = typeof body?.sumber === "string" ? body.sumber.trim().slice(0, 40) : "";
  const keterangan = typeof body?.keterangan === "string" ? body.keterangan.trim().slice(0, 200) : "";
  const beratKg = Number(body?.beratKg ?? 0) || 0;
  if (!anggotaId || !kkId || !Number.isFinite(jumlah) || jumlah === 0 || Math.abs(jumlah) > 100000 || !sumber) {
    return badRequest("Data poin tidak valid.");
  }
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: anggota } = await db.from("anggota_kk")
      .select("saldo_poin, nama").eq("id", anggotaId).maybeSingle();
    if (!anggota) return badRequest("Anggota tidak ditemukan.");
    const saldoBaru = (anggota.saldo_poin ?? 0) + jumlah;

    await db.from("anggota_kk").update({ saldo_poin: saldoBaru }).eq("id", anggotaId);
    await db.from("riwayat_poin").insert({
      anggota_id: anggotaId, kk_id: kkId, jumlah,
      jenis: jumlah >= 0 ? "masuk" : "keluar", sumber, keterangan,
    });
    const { data: existing } = await db.from("saldo_poin")
      .select("total_poin, total_setor_kg").eq("kk_id", kkId).maybeSingle();
    if (existing) {
      await db.from("saldo_poin").update({
        total_poin: (existing.total_poin ?? 0) + jumlah,
        total_setor_kg: (existing.total_setor_kg ?? 0) + beratKg,
        last_update: new Date().toISOString(),
      }).eq("kk_id", kkId);
    } else {
      await db.from("saldo_poin").insert({ kk_id: kkId, total_poin: jumlah, total_setor_kg: beratKg });
    }
    return NextResponse.json({ ok: true, msg: `+${jumlah} poin untuk ${anggota.nama}`, saldoBaru, nama: anggota.nama });
  } catch {
    return serverError();
  }
}
