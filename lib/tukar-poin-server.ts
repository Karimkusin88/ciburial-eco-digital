// lib/tukar-poin-server.ts — HANYA server. Data ATM Poin per kartu:
// nama, RT, saldo, kontribusi, riwayat penukaran. Tanpa NIK/no KK/WA.
import type { SupabaseClient } from "@supabase/supabase-js";
import { cariWargaByNfc } from "@/lib/warga-server";

if (typeof window !== "undefined") throw new Error("tukar-poin-server hanya server.");

export async function dataTukarPoin(db: SupabaseClient, nfcId: string) {
  const warga = await cariWargaByNfc(db, nfcId);
  if (!warga || warga.sumber !== "anggota") return null;

  const [{ data: saldoKK }, { data: rAnggota }, { data: rKk }] = await Promise.all([
    db.from("saldo_poin").select("total_setor_kg").eq("kk_id", warga.kk_id).maybeSingle(),
    db.from("penukaran_poin")
      .select("id, poin_dipakai, status, tgl_request, katalog_hadiah(nama,kategori)")
      .eq("anggota_id", warga.id).order("tgl_request", { ascending: false }).limit(50),
    db.from("penukaran_poin")
      .select("id, poin_dipakai, status, tgl_request, katalog_hadiah(nama,kategori)")
      .eq("kk_id", warga.kk_id).order("tgl_request", { ascending: false }).limit(50),
  ]);

  const riwayat = Array.from(
    new Map([...(rAnggota ?? []), ...(rKk ?? [])].map((r: any) => [r.id, r])).values()
  )
    .sort((a: any, b: any) => new Date(b.tgl_request).getTime() - new Date(a.tgl_request).getTime())
    .slice(0, 50)
    .map((r: any) => ({
      id: r.id,
      poin_dipakai: r.poin_dipakai,
      status: r.status,
      tgl_request: r.tgl_request,
      katalog_hadiah: r.katalog_hadiah ?? null,
    }));

  return {
    warga,
    publik: {
      nama: warga.nama,
      rt: warga.rt,
      saldo_poin: warga.saldo_poin,
      total_setor_kg: Number(saldoKK?.total_setor_kg ?? 0),
      riwayat,
    },
  };
}
