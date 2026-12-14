// Helper bersama verifikasi + suara voting (bukan route).
import type { SupabaseClient } from "@supabase/supabase-js";
import { hariWib, pemilihKanonis, umurOrNull, type WargaInternal } from "@/lib/warga-server";

export interface AgendaVoting {
  id: string;
  status: string;
  tgl_mulai: string | null;
  tgl_selesai: string | null;
}

/** Agenda boleh dipilih sekarang? Status aktif + dalam rentang tanggal WIB. */
export function agendaTerbuka(voting: AgendaVoting | null): { ok: true } | { ok: false; error: string; status: number } {
  if (!voting || voting.status !== "aktif") {
    return { ok: false, error: "Agenda pemilihan tidak aktif.", status: 404 };
  }
  const hariIni = hariWib();
  if (voting.tgl_mulai && hariIni < String(voting.tgl_mulai).slice(0, 10)) {
    return { ok: false, error: "Agenda pemilihan belum dimulai.", status: 403 };
  }
  if (voting.tgl_selesai && hariIni > String(voting.tgl_selesai).slice(0, 10)) {
    return { ok: false, error: "Agenda pemilihan sudah melewati tanggal selesai.", status: 403 };
  }
  return { ok: true };
}

/**
 * Hak pilih pemilik kartu: identitas kanonis (kartu KK = kepala keluarga
 * yang sama dengan kartu anggotanya, tidak bisa dobel) + umur 18+.
 * Tanggal lahir kosong dibedakan dari belum cukup umur.
 */
export async function hakPilih(
  db: SupabaseClient,
  warga: WargaInternal
): Promise<{ ok: true; pemilihId: string } | { ok: false; error: string; status: number }> {
  const kanonis = await pemilihKanonis(db, warga);
  const umur = umurOrNull(kanonis.tgl_lahir);
  if (umur === null) {
    return {
      ok: false, status: 403,
      error: "Tanggal lahir belum tercatat di data warga, jadi usia belum bisa diverifikasi. Minta panitia melengkapi data dulu.",
    };
  }
  if (umur < 18) {
    return { ok: false, status: 403, error: "Usia pemilih belum 18 tahun." };
  }
  return { ok: true, pemilihId: kanonis.id };
}

/** Sudah memilih? Cek id kanonis dan id kartu lama (kartu KK pra-kanonis). */
export async function sudahMemilih(
  db: SupabaseClient,
  votingId: string,
  pemilihId: string,
  wargaId: string
): Promise<boolean> {
  const ids = Array.from(new Set([pemilihId, wargaId]));
  const { data } = await db
    .from("vote_record").select("id")
    .eq("voting_id", votingId).in("ip_address", ids).limit(1);
  return Boolean(data && data.length > 0);
}
