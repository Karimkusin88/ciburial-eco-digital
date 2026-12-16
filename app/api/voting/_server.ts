// Helper server E-Voting: sinkron tutup otomatis, audit, partisipasi.
// Hanya diimpor route API (service role), tidak pernah ke browser.
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  encodeDeskripsiVoting, faseJadwal, parseDeskripsiVoting,
  type AuditVoting, type MetaVoting,
} from "@/lib/voting-meta";
import { umurOrNull } from "@/lib/warga-server";

export interface AgendaRow {
  id: string;
  judul: string;
  deskripsi: string | null;
  status: string;
  tgl_mulai: string | null;
  tgl_selesai: string | null;
  created_at?: string;
}
export const KOLOM_AGENDA = "id, judul, deskripsi, status, tgl_mulai, tgl_selesai, created_at";

export async function ambilSemuaBaris(
  db: SupabaseClient, tabel: string, kolom: string
): Promise<any[]> {
  const semua: any[] = [];
  for (let dari = 0; ; dari += 1000) {
    const { data, error } = await db.from(tabel).select(kolom).range(dari, dari + 999);
    if (error) throw error;
    semua.push(...(data ?? []));
    if (!data || data.length < 1000) break;
  }
  return semua;
}

/**
 * Catat audit: tabel voting_audit_log bila sudah dibuat
 * (supabase/voting-audit.sql), selain itu menempel di metadata agenda
 * supaya jejak tetap ada tanpa migrasi. Mengembalikan deskripsi baru
 * bila metadata berubah (pemanggil yang menulisnya bersama ubahan lain),
 * atau null bila sudah tercatat di tabel / gagal total.
 */
export async function catatAudit(
  db: SupabaseClient,
  agenda: AgendaRow,
  entri: AuditVoting
): Promise<string | null> {
  const { error } = await db.from("voting_audit_log").insert({
    voting_id: agenda.id,
    aksi: entri.aksi,
    aktor: entri.aktor,
    detail: entri.detail ?? null,
  });
  if (!error) return null;
  const { teks, meta } = parseDeskripsiVoting(agenda.deskripsi);
  const audit = [...(meta.audit ?? []), entri].slice(-100);
  return encodeDeskripsiVoting(teks, { ...meta, audit });
}

export async function bacaAuditTabel(
  db: SupabaseClient, votingId: string
): Promise<AuditVoting[]> {
  const { data, error } = await db
    .from("voting_audit_log")
    .select("aksi, aktor, detail, created_at")
    .eq("voting_id", votingId)
    .order("created_at", { ascending: true })
    .limit(200);
  if (error || !data) return [];
  return data.map((r: any) => ({
    pada: String(r.created_at ?? ""),
    aktor: String(r.aktor ?? ""),
    aksi: String(r.aksi ?? ""),
    detail: r.detail ? String(r.detail) : undefined,
  }));
}

/**
 * Tutup otomatis agenda aktif yang lewat jam selesai. Menulis status
 * tutup + audit aktor "sistem" sekali saat transisi; polling berikutnya
 * tidak menulis apa pun. Mengembalikan agenda dengan status terbaru.
 */
export async function sinkronTutupOtomatis(
  db: SupabaseClient, agenda: AgendaRow
): Promise<AgendaRow> {
  if (agenda.status !== "aktif") return agenda;
  if (faseJadwal(agenda) !== "selesai") return agenda;
  const entri: AuditVoting = {
    pada: new Date().toISOString(),
    aktor: "sistem",
    aksi: "tutup-otomatis",
    detail: "Agenda ditutup otomatis karena melewati jam selesai.",
  };
  const deskripsiBaru = await catatAudit(db, agenda, entri);
  const payload: Record<string, unknown> = { status: "tutup" };
  if (deskripsiBaru !== null) payload.deskripsi = deskripsiBaru;
  const { error } = await db.from("voting").update(payload)
    .eq("id", agenda.id).eq("status", "aktif");
  if (error) return agenda;
  return {
    ...agenda,
    status: "tutup",
    deskripsi: deskripsiBaru ?? agenda.deskripsi,
  };
}

export async function totalSuaraAgenda(
  db: SupabaseClient, votingId: string
): Promise<{ partisipasi: number; hitungan: number }> {
  const [penanda, pilihan] = await Promise.all([
    db.from("vote_record").select("id", { count: "exact", head: true }).eq("voting_id", votingId),
    db.from("pilihan_voting").select("jumlah_vote").eq("voting_id", votingId),
  ]);
  return {
    partisipasi: penanda.count ?? 0,
    hitungan: (pilihan.data ?? []).reduce(
      (s: number, p: any) => s + (Number(p.jumlah_vote) || 0), 0
    ),
  };
}

/** Peta kk_id -> RT dari tabel keluarga. */
export async function petaRtKeluarga(db: SupabaseClient): Promise<Map<string, string>> {
  const keluarga = await ambilSemuaBaris(db, "keluarga", "id, rt");
  return new Map(keluarga.map((k: any) => [String(k.id), String(k.rt ?? "").trim() || "Lainnya"]));
}

/** Partisipasi agregat per RT (angka saja, tanpa nama/pilihan). */
export async function partisipasiPerRt(
  db: SupabaseClient, votingId: string, petaRt?: Map<string, string>
): Promise<{ rt: string; suara: number }[]> {
  const peta = petaRt ?? (await petaRtKeluarga(db));
  const { data } = await db.from("vote_record").select("kk_id").eq("voting_id", votingId).limit(5000);
  const hitung = new Map<string, number>();
  for (const r of data ?? []) {
    const rt = peta.get(String((r as any).kk_id ?? "")) ?? "Lainnya";
    hitung.set(rt, (hitung.get(rt) ?? 0) + 1);
  }
  return [...hitung.entries()]
    .map(([rt, suara]) => ({ rt, suara }))
    .sort((a, b) => a.rt.localeCompare(b.rt, "id", { numeric: true }));
}

export interface KesiapanRt {
  rt: string;
  dpt: number;
  belumTglLahir: number;
  diBawah18: number;
  belumKartu: number | null;
  totalTercatat: number;
}

/**
 * Kesiapan DPT per RT (agregat saja): pemilih 18+ terverifikasi tanggal
 * lahir, yang tanggal lahirnya belum tercatat, di bawah 18, dan yang
 * kartunya belum terdaftar. Dedupe orang sama seperti /api/voting/dpt.
 */
export async function kesiapanDptPerRt(db: SupabaseClient): Promise<KesiapanRt[]> {
  let anggota: any[];
  let keluarga: any[];
  let kartuTerbaca = true;
  try {
    [anggota, keluarga] = await Promise.all([
      ambilSemuaBaris(db, "anggota_kk", "id, kk_id, nama, tgl_lahir, hubungan, nfc_id_hash"),
      ambilSemuaBaris(db, "keluarga", "id, rt, kepala_keluarga, tgl_lahir_kepala, nfc_id_hash"),
    ]);
  } catch {
    kartuTerbaca = false;
    [anggota, keluarga] = await Promise.all([
      ambilSemuaBaris(db, "anggota_kk", "id, kk_id, nama, tgl_lahir, hubungan"),
      ambilSemuaBaris(db, "keluarga", "id, rt, kepala_keluarga, tgl_lahir_kepala"),
    ]);
  }
  const rtKk = new Map(keluarga.map((k: any) => [String(k.id), String(k.rt ?? "").trim() || "Lainnya"]));
  const kartuKk = new Map(keluarga.map((k: any) => [String(k.id), Boolean(k.nfc_id_hash)]));
  const perRt = new Map<string, KesiapanRt>();
  const ambil = (rt: string) => {
    let r = perRt.get(rt);
    if (!r) {
      r = { rt, dpt: 0, belumTglLahir: 0, diBawah18: 0, belumKartu: kartuTerbaca ? 0 : null, totalTercatat: 0 };
      perRt.set(rt, r);
    }
    return r;
  };
  const orang = new Set<string>();
  const kkPunyaKepalaAnggota = new Set<string>();
  for (const a of anggota) {
    if (a.hubungan === "kepala") kkPunyaKepalaAnggota.add(String(a.kk_id));
  }
  const catat = (rt: string, tgl: string | null, punyaKartu: boolean) => {
    const r = ambil(rt);
    r.totalTercatat++;
    const umur = umurOrNull(tgl);
    if (umur === null) { r.belumTglLahir++; return; }
    if (umur < 18) { r.diBawah18++; return; }
    r.dpt++;
    if (kartuTerbaca && !punyaKartu && r.belumKartu !== null) r.belumKartu++;
  };
  for (const a of anggota) {
    const nama = String(a.nama ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    const kunci = `${a.kk_id}|${nama}|${String(a.tgl_lahir ?? "").slice(0, 10)}`;
    if (orang.has(kunci)) continue;
    orang.add(kunci);
    catat(
      rtKk.get(String(a.kk_id)) ?? "Lainnya",
      a.tgl_lahir ?? null,
      Boolean(a.nfc_id_hash) || (a.hubungan === "kepala" && Boolean(kartuKk.get(String(a.kk_id))))
    );
  }
  for (const kk of keluarga) {
    if (kkPunyaKepalaAnggota.has(String(kk.id))) continue;
    catat(
      String(kk.rt ?? "").trim() || "Lainnya",
      kk.tgl_lahir_kepala ?? null,
      Boolean(kk.nfc_id_hash)
    );
  }
  return [...perRt.values()].sort((a, b) => a.rt.localeCompare(b.rt, "id", { numeric: true }));
}

export function metaDari(agenda: AgendaRow): MetaVoting {
  return parseDeskripsiVoting(agenda.deskripsi).meta;
}
