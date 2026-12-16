// Metadata E-Voting yang disimpan menempel di kolom deskripsi agenda.
// Skema live tidak punya kolom jadwal jam / berita acara / audit, dan
// kode harus tetap jalan tanpa migrasi manual: metadata JSON ditulis
// sesudah penanda di bawah, lalu SELALU dibuang sebelum ditampilkan
// ke warga. Bila supabase/voting-audit.sql dijalankan, log audit juga
// tersimpan di tabel voting_audit_log terpisah.
export interface AuditVoting {
  pada: string;
  aktor: string;
  aksi: string;
  detail?: string;
}
export interface BeritaAcaraVoting {
  diterbitkanPada: string;
  catatan?: string;
}
export interface MetaVoting {
  mulai?: string; // ISO, jam WIB sudah dikonversi
  selesai?: string; // ISO
  terhapus?: boolean;
  beritaAcara?: BeritaAcaraVoting;
  audit?: AuditVoting[];
}

const PENANDA = "\n\n[[CIBURIAL_VOTING_META]]";

export function parseDeskripsiVoting(deskripsi: string | null | undefined): {
  teks: string;
  meta: MetaVoting;
} {
  const raw = String(deskripsi ?? "");
  const idx = raw.indexOf(PENANDA);
  if (idx < 0) return { teks: raw, meta: {} };
  let meta: MetaVoting = {};
  try {
    const parsed = JSON.parse(raw.slice(idx + PENANDA.length));
    if (parsed && typeof parsed === "object") meta = parsed as MetaVoting;
  } catch {
    meta = {};
  }
  return { teks: raw.slice(0, idx), meta };
}

export function encodeDeskripsiVoting(teks: string, meta: MetaVoting): string {
  const bersih = String(teks ?? "").split(PENANDA)[0].trim();
  const adaIsi =
    meta.mulai || meta.selesai || meta.terhapus || meta.beritaAcara ||
    (meta.audit && meta.audit.length > 0);
  if (!adaIsi) return bersih;
  return `${bersih}${PENANDA}${JSON.stringify(meta)}`;
}

/** Kandidat/opsi: nama|||foto|||visi-misi|||nomor-urut (format lama 2 bagian tetap terbaca). */
export interface KandidatVoting {
  nama: string;
  foto: string | null;
  visiMisi: string;
  nomor: number | null;
}
export function parseKandidatVoting(teks: string | null | undefined): KandidatVoting {
  const parts = String(teks ?? "").split("|||");
  const nomor = Number(parts[3]);
  return {
    nama: (parts[0] ?? "").trim(),
    foto: parts[1]?.trim() ? parts[1].trim() : null,
    visiMisi: (parts[2] ?? "").trim(),
    nomor: Number.isInteger(nomor) && nomor > 0 ? nomor : null,
  };
}
export function encodeKandidatVoting(k: {
  nama: string;
  foto?: string | null;
  visiMisi?: string;
  nomor?: number | null;
}): string {
  const bersih = (s: string) => s.replace(/\|\|\|/g, " ").trim();
  return [
    bersih(k.nama),
    bersih(k.foto ?? ""),
    bersih(k.visiMisi ?? ""),
    k.nomor && k.nomor > 0 ? String(Math.floor(k.nomor)) : "",
  ].join("|||");
}

export interface AgendaJadwal {
  status: string;
  tgl_mulai?: string | null;
  tgl_selesai?: string | null;
  deskripsi?: string | null;
  meta?: MetaVoting;
}

export function metaAgenda(a: AgendaJadwal): MetaVoting {
  return a.meta ?? parseDeskripsiVoting(a.deskripsi).meta;
}

/** Waktu mulai/selesai efektif (ms). Meta jam menang; fallback tanggal lama. */
export function rentangJadwal(a: AgendaJadwal): { mulai: number | null; selesai: number | null } {
  const meta = metaAgenda(a);
  const parse = (v?: string | null) => {
    if (!v) return null;
    const t = Date.parse(v);
    return Number.isFinite(t) ? t : null;
  };
  let mulai = parse(meta.mulai);
  let selesai = parse(meta.selesai);
  if (mulai === null && a.tgl_mulai) {
    mulai = parse(`${String(a.tgl_mulai).slice(0, 10)}T00:00:00+07:00`);
  }
  if (selesai === null && a.tgl_selesai) {
    // Tanggal selesai lama berarti boleh memilih sampai akhir hari itu.
    selesai = parse(`${String(a.tgl_selesai).slice(0, 10)}T23:59:59.999+07:00`);
  }
  return { mulai, selesai };
}

export type FaseJadwal = "belum" | "berjalan" | "selesai";
export function faseJadwal(a: AgendaJadwal, sekarang = Date.now()): FaseJadwal {
  const { mulai, selesai } = rentangJadwal(a);
  if (selesai !== null && sekarang > selesai) return "selesai";
  if (mulai !== null && sekarang < mulai) return "belum";
  return "berjalan";
}

/** Status efektif: agenda aktif yang lewat jam tutup dianggap tutup. */
export function statusEfektif(a: AgendaJadwal, sekarang = Date.now()): string {
  if (a.status === "aktif" && faseJadwal(a, sekarang) === "selesai") return "tutup";
  return a.status;
}

/** Input datetime-local dibaca sebagai jam WIB. */
export function wibInputKeIso(v: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})(?::(\d{2}))?$/.exec(v.trim());
  if (!m) return null;
  const t = Date.parse(`${m[1]}T${m[2]}:${m[3] ?? "00"}+07:00`);
  return Number.isFinite(t) ? new Date(t).toISOString() : null;
}
export function isoKeWibInput(iso?: string | null): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  const d = new Date(t + 7 * 60 * 60 * 1000);
  return d.toISOString().slice(0, 16);
}
export function formatJadwalWib(iso?: string | null): string {
  if (!iso) return "";
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return "";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "numeric", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit",
    }).format(new Date(t)) + " WIB"
  );
}
export function formatHitungMundur(ms: number): string {
  if (ms <= 0) return "00:00:00";
  const detik = Math.floor(ms / 1000);
  const hari = Math.floor(detik / 86400);
  const jam = Math.floor((detik % 86400) / 3600);
  const menit = Math.floor((detik % 3600) / 60);
  const sisa = detik % 60;
  const jamMenitDetik = [jam, menit, sisa].map((n) => String(n).padStart(2, "0")).join(":");
  return hari > 0 ? `${hari} hari ${jamMenitDetik}` : jamMenitDetik;
}
