// lib/posyandu.ts — jadwal imunisasi program Kemenkes dan label
// layanan Posyandu, dipakai bersama admin kader dan tampilan ibu.
// PCV 2/3/12 bulan, Rotavirus 2/3/4 bulan, IPV 4/9 bulan.

export interface JadwalImunisasi {
  jenis: string;
  label: string;
  usia_bulan: number;
}

export const JADWAL_IMUNISASI: JadwalImunisasi[] = [
  { jenis: "HB0", label: "Hepatitis B (HB-0)", usia_bulan: 0 },
  { jenis: "BCG", label: "BCG + Polio tetes 1", usia_bulan: 1 },
  { jenis: "DPT1", label: "DPT-HB-Hib 1 + Polio tetes 2 + PCV 1 + Rotavirus 1", usia_bulan: 2 },
  { jenis: "DPT2", label: "DPT-HB-Hib 2 + Polio tetes 3 + PCV 2 + Rotavirus 2", usia_bulan: 3 },
  { jenis: "DPT3", label: "DPT-HB-Hib 3 + Polio tetes 4 + IPV 1 + Rotavirus 3", usia_bulan: 4 },
  { jenis: "MR1", label: "Campak-Rubella (MR) 1 + IPV 2", usia_bulan: 9 },
  { jenis: "PCV3", label: "PCV 3 (penguat)", usia_bulan: 12 },
  { jenis: "DPT4", label: "DPT-HB-Hib 4 + Campak-Rubella (MR) 2", usia_bulan: 18 },
];

/** Baris imunisasi yang belum ada untuk anak lama (PCV/Rotavirus/IPV). */
export function jadwalYangKurang(jenisAda: string[]): JadwalImunisasi[] {
  const ada = new Set(jenisAda);
  return JADWAL_IMUNISASI.filter((j) => !ada.has(j.jenis));
}

export const JENIS_LAYANAN_POSYANDU = [
  { nilai: "vitamin_a", label: "Vitamin A" },
  { nilai: "obat_cacing", label: "Obat cacing" },
  { nilai: "pmt", label: "PMT (makanan tambahan)" },
  { nilai: "ibu_hamil", label: "Pemeriksaan ibu hamil" },
  { nilai: "ibu_nifas", label: "Pemeriksaan ibu nifas" },
  { nilai: "kb", label: "KB" },
  { nilai: "perkembangan", label: "Pemantauan perkembangan (KPSP)" },
  { nilai: "konseling", label: "Konseling gizi / ASI / MPASI" },
] as const;

export function labelLayananPosyandu(nilai: string): string {
  return JENIS_LAYANAN_POSYANDU.find((j) => j.nilai === nilai)?.label ?? nilai;
}

export function tanggalDariUsiaBulan(tglLahir: string, bulan: number): string {
  const d = new Date(String(tglLahir).slice(0, 10) + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + bulan);
  return d.toISOString().slice(0, 10);
}
