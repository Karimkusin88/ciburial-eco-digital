// lib/admin-portal.ts — model peran + matriks hak admin Ciburial.
// File murni (tanpa secret/env) agar bisa dipakai server, UI, dan uji.
//
// Konfigurasi operator ada di server lewat env ADMIN_ROLES, contoh:
//   ADMIN_ROLES=bendahara@contoh.id:bendahara;layanan@contoh.id:layanan+konten
// Email di ADMIN_EMAILS selalu Admin Utama (utama) dan tidak bisa
// diturunkan oleh ADMIN_ROLES — ini pagar anti-terkunci untuk Ubay.

export const ADMIN_ROLES = [
  "utama",
  "bendahara",
  "layanan",
  "marketplace",
  "konten",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];
export type AdminDataOp = "select" | "insert" | "update" | "delete" | "upsert";

export const LABEL_PERAN: Record<AdminRole, string> = {
  utama: "Admin Utama",
  bendahara: "Bendahara",
  layanan: "Layanan Warga",
  marketplace: "Marketplace",
  konten: "Konten",
};

const SET_PERAN = new Set<string>(ADMIN_ROLES);

export function peranSah(v: unknown): v is AdminRole {
  return typeof v === "string" && SET_PERAN.has(v);
}

/** Urutkan + buang dobel; utama selalu pertama. */
export function rapikanPeran(peran: Iterable<AdminRole>): AdminRole[] {
  const ada = new Set(peran);
  return ADMIN_ROLES.filter((p) => ada.has(p));
}

/**
 * Baca ADMIN_ROLES: entri dipisah ";" atau baris baru, bentuk
 * email:peran+peran. Entri rusak/rol tak dikenal dibuang (default deny),
 * bukan ditebak. Email dinormalisasi huruf kecil.
 */
export function parseAdminRoles(raw: string | undefined | null): Map<string, AdminRole[]> {
  const hasil = new Map<string, AdminRole[]>();
  for (const entri of String(raw ?? "").split(/[;\n]/)) {
    const bersih = entri.trim();
    if (!bersih) continue;
    const titik = bersih.lastIndexOf(":");
    if (titik <= 0) continue;
    const email = bersih.slice(0, titik).trim().toLowerCase();
    if (!/^[^\s@:]+@[^\s@:]+\.[^\s@:]+$/.test(email)) continue;
    const peran = bersih
      .slice(titik + 1)
      .split(/[+,|]/)
      .map((p) => p.trim().toLowerCase())
      .filter(peranSah);
    if (!peran.length) continue;
    hasil.set(email, rapikanPeran([...(hasil.get(email) ?? []), ...peran]));
  }
  return hasil;
}

/** Peran efektif: ADMIN_EMAILS selalu utama; selain itu dari ADMIN_ROLES. */
export function peranUntukEmail(
  email: string | undefined | null,
  adminEmails: Iterable<string>,
  adminRolesRaw: string | undefined | null
): AdminRole[] {
  const e = String(email ?? "").trim().toLowerCase();
  if (!e) return [];
  const utama = new Set([...adminEmails].map((x) => x.trim().toLowerCase()));
  if (utama.has(e)) return ["utama"];
  return parseAdminRoles(adminRolesRaw).get(e) ?? [];
}

export function punyaPeran(peran: readonly AdminRole[], dibutuhkan: readonly AdminRole[]): boolean {
  return peran.includes("utama") || dibutuhkan.some((p) => peran.includes(p));
}

/* ── Tugas / pintu ─────────────────────────────────────────────── */

export interface TugasAdmin {
  href: string;
  label: string;
  desc: string;
  portal: AdminRole;
  /** Tugas yang paling sering dipakai; tampil di bar bawah HP. */
  sering?: boolean;
}

export const TUGAS_ADMIN: TugasAdmin[] = [
  // Bendahara
  { href: "/admin?tab=transaksi", label: "Buku Kas", desc: "Catat masuk, keluar, dan koreksi", portal: "bendahara", sering: true },
  { href: "/admin/zakat", label: "Zakat & Infaq", desc: "Setoran, penyerahan, laporan", portal: "bendahara", sering: true },
  // Layanan Warga
  { href: "/admin/warga", label: "Warga", desc: "Data KK, anggota, kartu NFC", portal: "layanan", sering: true },
  { href: "/admin/posyandu", label: "Posyandu", desc: "Anak, timbangan, imunisasi", portal: "layanan", sering: true },
  { href: "/admin/ronda", label: "Ronda", desc: "Regu, jadwal, kehadiran", portal: "layanan", sering: true },
  { href: "/admin/bank-sampah", label: "Bank Sampah", desc: "Setoran dan poin warga", portal: "layanan" },
  { href: "/admin/voting", label: "Pemungutan Suara", desc: "Agenda dan hasil voting", portal: "layanan" },
  { href: "/admin/pengaduan", label: "Pengaduan", desc: "Laporan warga dan tanggapan", portal: "layanan" },
  { href: "/admin/kalender", label: "Kalender", desc: "Agenda kampung", portal: "layanan" },
  // Marketplace
  { href: "/admin/orders", label: "Pesanan", desc: "Pesanan masuk dan pengiriman", portal: "marketplace", sering: true },
  { href: "/admin?tab=produk", label: "Produk", desc: "Produk warga yang dijual", portal: "marketplace", sering: true },
  { href: "/admin/toko", label: "Toko", desc: "Penjual dan kartu toko", portal: "marketplace", sering: true },
  // Konten — Kegiatan/Kalender/Galeri satu pintu; Iklan+Sponsor satu pintu.
  { href: "/admin?tab=kegiatan", label: "Kegiatan & Galeri", desc: "Agenda, foto, dan kalender kampung", portal: "konten", sering: true },
  { href: "/admin?tab=testimoni", label: "Tokoh & Berita", desc: "Testimoni dan kabar kampung", portal: "konten", sering: true },
  { href: "/admin/sponsor", label: "Iklan & Sponsor", desc: "Promo dan panel Didukung oleh", portal: "konten", sering: true },
  // Khusus Admin Utama
  { href: "/admin?tab=pengurus", label: "Pengurus", desc: "Struktur pengurus kampung", portal: "utama" },
  { href: "/admin/darurat", label: "Darurat", desc: "Siaran WA ke semua warga", portal: "utama" },
];

export function tugasUntukPeran(peran: readonly AdminRole[]): TugasAdmin[] {
  if (peran.includes("utama")) return TUGAS_ADMIN;
  return TUGAS_ADMIN.filter((t) => peran.includes(t.portal));
}

/** Nama aplikasi PWA per portal (lima manifest, satu sistem/login). */
export const NAMA_PWA_PORTAL: Record<AdminRole, string> = {
  utama: "Admin Utama Ciburial",
  bendahara: "Bendahara Ciburial",
  layanan: "Layanan Ciburial",
  marketplace: "Marketplace Ciburial",
  konten: "Konten Ciburial",
};

export function portalUntukPeran(peran: readonly AdminRole[]): AdminRole[] {
  if (peran.includes("utama")) return [...ADMIN_ROLES];
  return ADMIN_ROLES.filter((p) => p !== "utama" && peran.includes(p));
}

/* ── Hak halaman ───────────────────────────────────────────────── */

const RUTE_PERAN: [string, AdminRole[]][] = [
  ["/admin/darurat", ["utama"]],
  ["/admin/zakat", ["bendahara"]],
  ["/admin/warga", ["layanan"]],
  ["/admin/posyandu", ["layanan"]],
  ["/admin/ronda", ["layanan"]],
  ["/admin/bank-sampah", ["layanan"]],
  ["/admin/voting", ["layanan"]],
  ["/admin/pengaduan", ["layanan"]],
  // Kalender dipakai Layanan (agenda) dan Konten (satu pintu galeri).
  ["/admin/kalender", ["layanan", "konten"]],
  ["/admin/orders", ["marketplace"]],
  ["/admin/toko", ["marketplace"]],
  ["/admin/sponsor", ["konten"]],
];

export const TAB_PERAN: Record<string, AdminRole[]> = {
  dashboard: ["bendahara", "layanan", "marketplace", "konten"],
  pengurus: ["utama"],
  kegiatan: ["konten"],
  produk: ["marketplace"],
  transaksi: ["bendahara"],
  testimoni: ["konten"],
  iklan: ["konten"],
};

/** Boleh membuka halaman admin ini? /admin (Hari Ini) untuk semua peran. */
export function bolehHalamanAdmin(
  peran: readonly AdminRole[],
  pathname: string,
  search = ""
): boolean {
  if (!peran.length) return false;
  if (peran.includes("utama")) return true;
  if (pathname === "/admin" || pathname === "/admin/dashboard" || pathname === "/admin/learning-hub") {
    const tab = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search).get("tab");
    if (!tab || tab === "dashboard") return true;
    const butuh = TAB_PERAN[tab];
    return butuh ? punyaPeran(peran, butuh) : false;
  }
  if (pathname === "/admin/apps") return true; // halaman Pasang Admin, semua peran
  const portalCocok = /^\/admin\/portal\/(utama|bendahara|layanan|marketplace|konten)$/.exec(pathname);
  if (portalCocok) return punyaPeran(peran, [portalCocok[1] as AdminRole]);
  for (const [rute, butuh] of RUTE_PERAN) {
    if (pathname === rute || pathname.startsWith(`${rute}/`)) return punyaPeran(peran, butuh);
  }
  return false; // rute admin tak dikenal: default deny untuk non-utama
}

/* ── Hak tabel lewat /api/admin/data ───────────────────────────── */

type HakTabel = Partial<Record<AdminDataOp, true>>;
const BACA: HakTabel = { select: true };
const CRUD: HakTabel = { select: true, insert: true, update: true, delete: true, upsert: true };
const TANPA_HAPUS: HakTabel = { select: true, insert: true, update: true, upsert: true };
const CATAT_SAJA: HakTabel = { select: true, insert: true };

const HAK_TABEL: Record<Exclude<AdminRole, "utama">, Record<string, HakTabel>> = {
  bendahara: {
    // Buku kas: bendahara hanya mencatat baru + koreksi sebagai baris
    // baru. Ubah/hapus transaksi lama khusus Admin Utama.
    transaksi: CATAT_SAJA,
    donasi: CATAT_SAJA,
    program_donasi: BACA,
    // Zakat/infaq dibaca generik; mutasi wajib /api/zakat/admin.
    zakat_fitrah: BACA,
    pengambilan_zakat: BACA,
    pengaturan_zakat: BACA,
    zakat_mal: BACA,
    pembayaran_zakat_online: BACA,
    zakat_audit: BACA,
    infaq: BACA,
  },
  layanan: {
    keluarga: CRUD,
    anggota_kk: CRUD,
    anak_posyandu: CRUD,
    tumbuh_kembang: CRUD,
    imunisasi: CRUD,
    layanan_posyandu: CRUD,
    rujukan_posyandu: CRUD,
    wa_pengingat_log: BACA,
    jadwal_ronda: CRUD,
    absensi_ronda: CRUD,
    // Tabel ronda lengkap: baca generik, mutasi /api/ronda/admin.
    regu_ronda: BACA,
    anggota_regu_ronda: BACA,
    petugas_ronda: BACA,
    laporan_ronda: BACA,
    pengaturan_ronda: BACA,
    siaran_keamanan_log: BACA,
    // Voting: baca generik, mutasi /api/voting/admin.
    voting: BACA,
    pilihan_voting: BACA,
    pengaduan: TANPA_HAPUS,
    jenis_sampah: CRUD,
    katalog_hadiah: CRUD,
    saldo_poin: CRUD,
    penukaran_poin: TANPA_HAPUS,
    setor_sampah: TANPA_HAPUS,
    riwayat_poin: BACA,
    // Kalender + jadwal Posyandu hidup di tabel kegiatan.
    kegiatan: CRUD,
  },
  marketplace: {
    produk: CRUD,
    toko: CRUD,
    // Pesanan: baca + ubah status/resi. Buat/hapus pesanan bukan tugas admin.
    orders_marketplace: { select: true, update: true },
    reviews: { select: true, update: true, delete: true },
  },
  konten: {
    kegiatan: CRUD,
    testimoni: CRUD,
    iklan: CRUD,
    galeri_hub: CRUD,
    pengumuman: CRUD,
  },
};

/** Default deny: tabel/operasi di luar daftar eksplisit ditolak. */
export function bolehDataAdmin(
  peran: readonly AdminRole[],
  table: string,
  op: string
): boolean {
  if (peran.includes("utama")) return true;
  if (!["select", "insert", "update", "delete", "upsert"].includes(op)) return false;
  return peran.some((p) => {
    if (p === "utama") return true;
    return HAK_TABEL[p][table]?.[op as AdminDataOp] === true;
  });
}

/* ── Hak bucket storage ────────────────────────────────────────── */

const HAK_BUCKET: Record<string, AdminRole[]> = {
  "kegiatan-foto": ["layanan", "konten"],
  "foto-kandidat": ["layanan"],
  // Aset panel dipakai produk/kegiatan/testimoni/iklan/pengurus.
  "ciburial-assets": ["marketplace", "konten"],
  "galeri-hub": ["konten"],
  // Bucket Ruang Belajar lama: adminnya sudah dihapus, khusus utama.
  "buku-sampul": ["utama"],
  "dokumen-hub": ["utama"],
  "video-hub": ["utama"],
};

export function bolehBucketAdmin(peran: readonly AdminRole[], bucket: string): boolean {
  if (peran.includes("utama")) return true;
  const butuh = HAK_BUCKET[bucket];
  return butuh ? punyaPeran(peran, butuh) : false;
}
