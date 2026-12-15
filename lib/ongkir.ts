// lib/ongkir.ts — tabel tarif ekspedisi Marketplace Ciburial.
// Dipakai bersama browser (tampilkan pilihan + ongkir langsung) dan
// server (hitung ulang ongkir saat pesanan dibuat; harga dari klien
// tidak pernah dipercaya).
//
// PENTING: ini tabel tarif kampung yang disusun mendekati tarif umum
// ekspedisi dari Garut, BUKAN tarif resmi JNE/J&T/SiCepat/AnterAja/POS.
// Admin bisa mengubahnya lewat tabel `tarif_ongkir` di Supabase
// (lihat supabase/marketplace-ekspedisi.sql); nilai di file ini adalah
// bawaan bila tabel itu belum ada/kosong. Zona tujuan ditentukan dari
// kode pos pembeli.

export const BERAT_DEFAULT_GRAM = 500;

export type ZonaOngkir =
  | "garut"
  | "jabar"
  | "jabodetabek"
  | "jawa"
  | "sumatera"
  | "bali_nusa"
  | "kalimantan"
  | "sulawesi"
  | "papua_maluku";

export const LABEL_ZONA: Record<ZonaOngkir, string> = {
  garut: "Kab. Garut",
  jabar: "Jawa Barat",
  jabodetabek: "Jabodetabek",
  jawa: "Banten, Jawa Tengah, DIY & Jawa Timur",
  sumatera: "Sumatera",
  bali_nusa: "Bali & Nusa Tenggara",
  kalimantan: "Kalimantan",
  sulawesi: "Sulawesi",
  papua_maluku: "Maluku & Papua",
};

/** Zona dari kode pos 5 digit. null bila kode pos tidak masuk akal. */
export function zonaDariKodePos(kodePos: string): ZonaOngkir | null {
  const d = (kodePos || "").replace(/\D/g, "");
  if (d.length !== 5) return null;
  const dua = Number(d.slice(0, 2));
  const tiga = Number(d.slice(0, 3));
  if (tiga >= 441 && tiga <= 442) return "garut"; // Kab. Garut
  if (tiga >= 421 && tiga <= 424) return "jawa"; // Banten: Serang, Pandeglang, Lebak, Cilegon
  if (dua >= 10 && dua <= 19) return "jabodetabek"; // Jakarta, Bogor, Depok, Bekasi, Tangerang
  if (dua >= 40 && dua <= 46) return "jabar"; // Bandung, Cianjur, Sukabumi, Tasik, Cirebon, dst
  if (dua >= 50 && dua <= 69) return "jawa"; // Jateng, DIY, Jatim
  if (dua >= 20 && dua <= 39) return "sumatera";
  if (dua >= 80 && dua <= 86) return "bali_nusa";
  if (dua >= 70 && dua <= 79) return "kalimantan";
  if (dua >= 90 && dua <= 96) return "sulawesi";
  if (dua >= 97 && dua <= 99) return "papua_maluku";
  return null;
}

export interface TarifZona {
  /** Harga kg pertama (rupiah). */
  pertama: number;
  /** Harga tiap kg berikutnya (rupiah). */
  berikut: number;
  /** Estimasi hari sampai, teks tampil apa adanya. */
  estimasi: string;
}

export interface Ekspedisi {
  id: string;
  nama: string;
  layanan: string;
  tarif: Record<ZonaOngkir, TarifZona>;
}

const t = (pertama: number, berikut: number, estimasi: string): TarifZona => ({
  pertama,
  berikut,
  estimasi,
});

// Tarif per kg dari Ciburial/Bungbulang, Garut. Angka dibulatkan ke
// ribuan dan disusun mendekati tarif reguler umum ekspedisi; admin
// mengubahnya di tabel tarif_ongkir bila tarif lapangan berubah.
export const EKSPEDISI: Ekspedisi[] = [
  {
    id: "jne-reg",
    nama: "JNE",
    layanan: "REG",
    tarif: {
      garut: t(9000, 7000, "1–2 hari"),
      jabar: t(11000, 9000, "2–3 hari"),
      jabodetabek: t(12000, 10000, "2–3 hari"),
      jawa: t(18000, 15000, "3–5 hari"),
      sumatera: t(32000, 28000, "4–7 hari"),
      bali_nusa: t(38000, 33000, "4–7 hari"),
      kalimantan: t(48000, 42000, "5–8 hari"),
      sulawesi: t(52000, 46000, "5–9 hari"),
      papua_maluku: t(110000, 100000, "7–14 hari"),
    },
  },
  {
    id: "jnt-ez",
    nama: "J&T Express",
    layanan: "EZ",
    tarif: {
      garut: t(8000, 6000, "1–2 hari"),
      jabar: t(10000, 8000, "2–3 hari"),
      jabodetabek: t(11000, 9000, "2–3 hari"),
      jawa: t(16000, 13000, "3–5 hari"),
      sumatera: t(29000, 25000, "4–7 hari"),
      bali_nusa: t(34000, 30000, "4–7 hari"),
      kalimantan: t(44000, 39000, "5–8 hari"),
      sulawesi: t(48000, 43000, "5–9 hari"),
      papua_maluku: t(100000, 92000, "7–14 hari"),
    },
  },
  {
    id: "sicepat-reg",
    nama: "SiCepat",
    layanan: "REG",
    tarif: {
      garut: t(9000, 7000, "1–2 hari"),
      jabar: t(10000, 8000, "2–3 hari"),
      jabodetabek: t(11000, 9000, "2–3 hari"),
      jawa: t(17000, 14000, "3–5 hari"),
      sumatera: t(30000, 26000, "4–7 hari"),
      bali_nusa: t(35000, 31000, "4–7 hari"),
      kalimantan: t(45000, 40000, "5–8 hari"),
      sulawesi: t(49000, 44000, "5–9 hari"),
      papua_maluku: t(105000, 96000, "7–14 hari"),
    },
  },
  {
    id: "anteraja-reg",
    nama: "AnterAja",
    layanan: "Reguler",
    tarif: {
      garut: t(8000, 6000, "1–3 hari"),
      jabar: t(10000, 8000, "2–4 hari"),
      jabodetabek: t(10000, 8000, "2–4 hari"),
      jawa: t(15000, 12000, "3–6 hari"),
      sumatera: t(28000, 24000, "5–8 hari"),
      bali_nusa: t(33000, 29000, "5–8 hari"),
      kalimantan: t(42000, 37000, "6–9 hari"),
      sulawesi: t(46000, 41000, "6–10 hari"),
      papua_maluku: t(98000, 90000, "8–15 hari"),
    },
  },
  {
    id: "pos-kilat",
    nama: "POS Indonesia",
    layanan: "Kilat Khusus",
    tarif: {
      garut: t(7000, 5000, "2–3 hari"),
      jabar: t(9000, 7000, "2–4 hari"),
      jabodetabek: t(10000, 8000, "3–4 hari"),
      jawa: t(14000, 11000, "4–7 hari"),
      sumatera: t(26000, 22000, "5–9 hari"),
      bali_nusa: t(30000, 26000, "5–9 hari"),
      kalimantan: t(38000, 33000, "6–10 hari"),
      sulawesi: t(42000, 37000, "6–11 hari"),
      papua_maluku: t(90000, 82000, "9–16 hari"),
    },
  },
];

/** Berat ditagih ekspedisi: dibulatkan ke atas per kg, minimal 1 kg. */
export function beratDitagihKg(beratGram: number): number {
  const g = Number.isFinite(beratGram) && beratGram > 0 ? beratGram : BERAT_DEFAULT_GRAM;
  return Math.max(1, Math.ceil(g / 1000));
}

export interface PilihanOngkir {
  id: string;
  nama: string;
  layanan: string;
  estimasi: string;
  zona: ZonaOngkir;
  labelZona: string;
  beratKg: number;
  harga: number;
}

/** Baris override tarif dari tabel tarif_ongkir (diisi admin). */
export interface TarifOverride {
  ekspedisi_id: string;
  zona: string;
  harga_kg_pertama: number;
  harga_kg_berikut: number;
  estimasi?: string | null;
  aktif?: boolean | null;
}

/**
 * Semua pilihan ekspedisi untuk kode pos + berat, urut termurah.
 * Kosong bila kode pos tidak dikenal.
 */
export function hitungPilihanOngkir(
  kodePos: string,
  beratGram: number,
  override: TarifOverride[] = []
): PilihanOngkir[] {
  const zona = zonaDariKodePos(kodePos);
  if (!zona) return [];
  const kg = beratDitagihKg(beratGram);
  const peta = new Map(
    override
      .filter((o) => o.aktif !== false && o.zona === zona)
      .map((o) => [o.ekspedisi_id, o])
  );
  return EKSPEDISI.map((e) => {
    const o = peta.get(e.id);
    const dasar = e.tarif[zona];
    const pertama = o && o.harga_kg_pertama > 0 ? Math.round(o.harga_kg_pertama) : dasar.pertama;
    const berikut = o && o.harga_kg_berikut >= 0 ? Math.round(o.harga_kg_berikut) : dasar.berikut;
    return {
      id: e.id,
      nama: e.nama,
      layanan: e.layanan,
      estimasi: (o?.estimasi || "").trim() || dasar.estimasi,
      zona,
      labelZona: LABEL_ZONA[zona],
      beratKg: kg,
      harga: pertama + (kg - 1) * berikut,
    };
  }).sort((a, b) => a.harga - b.harga);
}

export function labelEkspedisi(id: string): string {
  const e = EKSPEDISI.find((x) => x.id === id);
  return e ? `${e.nama} ${e.layanan}` : id;
}
