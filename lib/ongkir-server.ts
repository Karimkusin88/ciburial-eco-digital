// lib/ongkir-server.ts — pilihan ongkir dari server, termasuk
// override tarif yang diubah admin di tabel tarif_ongkir.
// Tabel belum ada/kosong = pakai tabel bawaan lib/ongkir.ts.
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  hitungPilihanOngkir,
  zonaDariKodePos,
  type PilihanOngkir,
  type TarifOverride,
} from "@/lib/ongkir";

export async function pilihanOngkirServer(
  kodePos: string,
  beratGram: number
): Promise<PilihanOngkir[]> {
  const zona = zonaDariKodePos(kodePos);
  if (!zona) return [];
  let override: TarifOverride[] = [];
  if (isServiceRoleReady()) {
    try {
      const { data, error } = await getSupabaseAdmin()
        .from("tarif_ongkir")
        .select("ekspedisi_id, zona, harga_kg_pertama, harga_kg_berikut, estimasi, aktif")
        .eq("zona", zona);
      if (!error && data) override = data as TarifOverride[];
    } catch {
      // Tabel belum dibuat: tarif bawaan tetap jalan.
    }
  }
  return hitungPilihanOngkir(kodePos, beratGram, override);
}
