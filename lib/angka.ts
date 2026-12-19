// lib/angka.ts — satu sumber untuk angka yang ditampilkan ke warga/admin.
//
// Dipakai paket A16/A17 (admin dashboard, Denyut Nadi, /api/komunitas).
// Paket lain (bank-sampah, warga, zakat, transparansi, AI) silakan memakai
// helper yang sama supaya angka tidak beda antarhalaman:
// - normalisasiGender / hitungGender: jenis_kelamin bebas ("L"/"P"/
//   "laki-laki"/"perempuan"/kosong) + fallback hubungan yang pasti.
//   Yang tidak pasti dihitung "belum tercatat", BUKAN ditebak.
// - poinBertanda: riwayat_poin keluar tampil negatif (bukan "+-15").
// - kunciTahunBulan + enamBulanTerakhir: grafik per bulan kronologis
//   (kunci "2026-12", bukan nama bulan yang urutannya acak antar tahun).
// - buatCsv/unduhCsv: CSV aman dari formula injection, pemisah ";".

export type Gender = "laki-laki" | "perempuan" | null;

const PEREMPUAN = new Set(["p", "perempuan", "wanita", "female", "f", "pr", "cewek"]);
const LAKI = new Set(["l", "laki-laki", "laki", "lakilaki", "pria", "male", "m", "cowok"]);
// Hubungan yang secara pasti menunjukkan perempuan/laki-laki. "mertua",
// "anak", "cucu", "kepala" tidak pasti — jangan ditebak.
const HUB_PEREMPUAN = new Set(["istri", "ibu", "nenek", "anak perempuan", "cucu perempuan"]);
const HUB_LAKI = new Set(["suami", "ayah", "bapak", "kakek", "anak laki-laki", "cucu laki-laki"]);

export function normalisasiGender(
  jenisKelamin?: string | null,
  hubungan?: string | null,
): Gender {
  const jk = (jenisKelamin ?? "").trim().toLowerCase();
  if (PEREMPUAN.has(jk)) return "perempuan";
  if (LAKI.has(jk)) return "laki-laki";
  const hub = (hubungan ?? "").trim().toLowerCase();
  if (HUB_PEREMPUAN.has(hub)) return "perempuan";
  if (HUB_LAKI.has(hub)) return "laki-laki";
  return null;
}

export function hitungGender(
  rows: { jenis_kelamin?: string | null; hubungan?: string | null }[],
): { laki: number; perempuan: number; belumTercatat: number } {
  let laki = 0, perempuan = 0, belumTercatat = 0;
  for (const r of rows) {
    const g = normalisasiGender(r.jenis_kelamin, r.hubungan);
    if (g === "perempuan") perempuan++;
    else if (g === "laki-laki") laki++;
    else belumTercatat++;
  }
  return { laki, perempuan, belumTercatat };
}

/* ─── Format angka ─── */

export const formatAngka = (n: number | null | undefined): string =>
  (Number(n) || 0).toLocaleString("id-ID");

export const formatRupiah = (n: number | null | undefined): string =>
  "Rp " + formatAngka(Math.round(Number(n) || 0));

/** Jumlah riwayat poin bertanda: keluar negatif, masuk positif. */
export function poinBertanda(jumlah: number | null | undefined, jenis?: string | null): number {
  const n = Number(jumlah) || 0;
  if (jenis === "keluar") return -Math.abs(n);
  if (jenis === "masuk") return Math.abs(n);
  return n;
}

/** "+15" / "-15" / "0" — tidak pernah "+-15". */
export function formatBertanda(n: number | null | undefined): string {
  const v = Number(n) || 0;
  return v > 0 ? `+${formatAngka(v)}` : formatAngka(v);
}

/* ─── Bulan kronologis ─── */

/** Kunci "YYYY-MM" dari tanggal ISO/Date; "" bila tidak valid. */
export function kunciTahunBulan(tanggal: string | Date | null | undefined): string {
  if (!tanggal) return "";
  const s = typeof tanggal === "string" ? tanggal.slice(0, 10) : "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s.slice(0, 7);
  const d = tanggal instanceof Date ? tanggal : new Date(tanggal);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

const NAMA_BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export function labelBulan(kunci: string): string {
  const [y, m] = kunci.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return kunci;
  return `${NAMA_BULAN[m - 1]} ${String(y).slice(2)}`;
}

/** Enam bulan kalender terakhir (termasuk bulan ini), urut lama → baru. */
export function enamBulanTerakhir(dari: Date = new Date()): { kunci: string; label: string }[] {
  const hasil: { kunci: string; label: string }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(dari.getFullYear(), dari.getMonth() - i, 1);
    const kunci = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    hasil.push({ kunci, label: labelBulan(kunci) });
  }
  return hasil;
}

/**
 * Deret 6 bulan terakhir dari baris bertanggal: bulan tanpa data tampil 0,
 * selalu tepat 6 titik, urut kronologis.
 */
export function deretEnamBulan<T>(
  rows: T[],
  tanggal: (r: T) => string | null | undefined,
  nilai: (r: T) => number,
  dari: Date = new Date(),
): { kunci: string; label: string; total: number }[] {
  const bulan = enamBulanTerakhir(dari);
  const per = new Map(bulan.map((b) => [b.kunci, 0]));
  for (const r of rows) {
    const k = kunciTahunBulan(tanggal(r));
    if (per.has(k)) per.set(k, (per.get(k) ?? 0) + (Number(nilai(r)) || 0));
  }
  return bulan.map((b) => ({ ...b, total: per.get(b.kunci) ?? 0 }));
}

/* ─── CSV aman ─── */

export type SelCsv = string | number | null | undefined;

export function selCsvAman(v: SelCsv): string {
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  let s = String(v ?? "");
  // Anti formula injection: sel teks yang diawali = + - @ (setelah spasi/
  // tab) diberi apostrof agar spreadsheet tidak menjalankannya sebagai rumus.
  if (/^[\s\t\r]*[=+\-@]/.test(s)) s = "'" + s;
  return `"${s.replace(/"/g, '""')}"`;
}

/** CSV pemisah ";" (konsisten untuk Excel id-ID) + BOM agar UTF-8 terbaca. */
export function buatCsv(baris: SelCsv[][]): string {
  return "\uFEFF" + baris.map((r) => r.map(selCsvAman).join(";")).join("\r\n");
}

/** Unduh CSV dari data yang sudah termuat (browser saja). */
export function unduhCsv(namaBerkas: string, baris: SelCsv[][]): void {
  const url = URL.createObjectURL(new Blob([buatCsv(baris)], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = namaBerkas;
  a.click();
  URL.revokeObjectURL(url);
}
