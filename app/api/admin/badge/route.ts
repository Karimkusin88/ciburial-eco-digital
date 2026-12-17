// /api/admin/badge — hitungan pemberitahuan menu admin per peran.
// GET: { ok, badge: { [hrefMenu]: jumlah } } hanya area peran operator.
// POST { menu: "transaksi" | "zakat" }: tandai sudah dilihat (penanda
// per operator di cookie httpOnly; isinya hanya angka dasar hitungan).
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies, sesiBoleh,
  type AdminRole,
} from "@/lib/admin-auth";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";
import type { BadgeAdmin } from "@/lib/admin-badge";

type Db = ReturnType<typeof getSupabaseAdmin>;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = any;

function hariWib(offsetHari = 0): string {
  const t = new Date(Date.now() + offsetHari * 24 * 3600_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(t);
}

async function hitung(db: Db, table: string, saring?: (q: Query) => Query): Promise<number> {
  try {
    let q: Query = db.from(table).select("id", { count: "exact", head: true });
    if (saring) q = saring(q);
    const { count, error } = await q;
    return error ? 0 : Math.max(0, count ?? 0);
  } catch {
    return 0;
  }
}

function namaCookiePenanda(email: string, menu: string): string {
  const sidik = createHash("sha256").update(email).digest("hex").slice(0, 16);
  return `ciburial_badge_${sidik}_${menu}`;
}

async function totalTransaksiMasuk(db: Db): Promise<number> {
  return hitung(db, "transaksi", (q) => q.eq("tipe", "masuk"));
}

async function totalZakatMasuk(db: Db): Promise<number> {
  const [fitrah, mal, infaq] = await Promise.all([
    // Status dibatalkan tidak dihitung; bila kolom status belum ada,
    // hitung() mengembalikan 0 untuk query ini dan total lain tetap jalan.
    hitung(db, "zakat_fitrah", (q) => q.neq("status", "dibatalkan")),
    hitung(db, "zakat_mal"),
    hitung(db, "infaq", (q) => q.eq("arah", "masuk")),
  ]);
  return fitrah + mal + infaq;
}

async function hitungBadge(
  db: Db,
  peran: AdminRole[],
  penanda: (menu: string) => number | null
): Promise<{ badge: BadgeAdmin; penandaBaru: Record<string, number> }> {
  const badge: BadgeAdmin = {};
  const penandaBaru: Record<string, number> = {};
  const boleh = (butuh: AdminRole[]) => sesiBoleh({ peran }, butuh);
  const hariIni = hariWib();

  const janji: Promise<void>[] = [];
  const isi = (href: string, kerja: () => Promise<number>) => {
    janji.push(kerja().then((n) => { if (n > 0) badge[href] = n; }).catch(() => undefined));
  };
  // Menu tanpa status baca: badge = total sekarang - dasar terakhir
  // dilihat. Belum ada penanda -> pasang dasar sekarang, badge 0,
  // agar data lama tidak membanjiri operator pada kunjungan pertama.
  const isiBaruSejakDilihat = (href: string, menu: string, total: () => Promise<number>) => {
    janji.push(total().then((n) => {
      const dasar = penanda(menu);
      if (dasar === null) penandaBaru[menu] = n;
      else if (n > dasar) badge[href] = n - dasar;
    }).catch(() => undefined));
  };

  if (boleh(["bendahara"])) {
    isiBaruSejakDilihat("/admin?tab=transaksi", "transaksi", () => totalTransaksiMasuk(db));
    isiBaruSejakDilihat("/admin/zakat", "zakat", () => totalZakatMasuk(db));
  }

  if (boleh(["layanan"])) {
    isi("/admin/warga", async () =>
      (await hitung(db, "keluarga", (q) => q.is("no_wa", null))) +
      (await hitung(db, "keluarga", (q) => q.eq("no_wa", ""))));
    isi("/admin/posyandu", async () =>
      (await hitung(db, "imunisasi", (q) => q.eq("status", "belum").lte("tanggal_jadwal", hariIni))) +
      (await hitung(db, "rujukan_posyandu", (q) => q.neq("status", "selesai"))));
    isi("/admin/ronda", async () => {
      const laporan = await hitung(db, "laporan_ronda", (q) => q.eq("status", "baru"));
      let alpa = 0;
      try {
        const { data: jadwal } = await db.from("jadwal_ronda")
          .select("id").gte("tanggal", hariWib(-30)).lte("tanggal", hariIni).limit(100);
        const ids = (jadwal ?? []).map((j: { id: string }) => j.id);
        if (ids.length) {
          alpa = await hitung(db, "petugas_ronda", (q) => q.eq("status", "alpa").in("jadwal_id", ids));
        }
      } catch { /* tabel ronda lengkap belum siap */ }
      return laporan + alpa;
    });
    isi("/admin/bank-sampah", async () =>
      (await hitung(db, "penukaran_poin", (q) => q.eq("status", "pending"))) +
      (await hitung(db, "katalog_hadiah", (q) => q.lte("stok", 0).neq("aktif", false))));
    isi("/admin/voting", () =>
      hitung(db, "voting", (q) => q.eq("status", "aktif").lt("jadwal_selesai", new Date().toISOString())));
    isi("/admin/pengaduan", async () => {
      try {
        const { data, error } = await db.from("pengaduan")
          .select("status, tampil_publik").limit(2000);
        if (!error && data) {
          return data.filter((p: { status?: string; tampil_publik?: boolean }) =>
            p.status === "masuk" || p.tampil_publik === false).length;
        }
      } catch { /* lanjut fallback */ }
      return hitung(db, "pengaduan", (q) => q.eq("status", "masuk"));
    });
    isi("/admin/kalender", () =>
      hitung(db, "kegiatan", (q) => q.gte("tanggal", hariIni).lte("tanggal", hariWib(7))));
  }

  if (boleh(["marketplace"])) {
    isi("/admin/orders", () =>
      hitung(db, "orders_marketplace", (q) => q.in("status", ["dibayar", "diproses"])));
    isi("/admin?tab=produk", () =>
      hitung(db, "produk", (q) => q.lte("stok", 5)));
    isi("/admin/toko", () =>
      hitung(db, "toko", (q) => q.eq("status", "nonaktif")));
  }

  if (boleh(["konten"])) {
    isi("/admin?tab=kegiatan", () =>
      hitung(db, "kegiatan", (q) => q.gte("tanggal", hariIni).lte("tanggal", hariWib(7))));
  }

  await Promise.all(janji);
  return { badge, penandaBaru };
}

async function konteks(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  const balas = (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  return { sesi, balas };
}

function pasangPenanda(res: NextResponse, email: string, menu: string, nilai: number) {
  res.cookies.set(namaCookiePenanda(email, menu), String(Math.max(0, Math.trunc(nilai))), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 180 * 24 * 60 * 60,
  });
}

export async function GET(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!isServiceRoleReady()) return balas({ ok: true, badge: {} });
  const penanda = (menu: string): number | null => {
    const v = req.cookies.get(namaCookiePenanda(sesi.email, menu))?.value;
    const n = v === undefined ? NaN : Number(v);
    return Number.isInteger(n) && n >= 0 ? n : null;
  };
  const { badge, penandaBaru } = await hitungBadge(getSupabaseAdmin(), sesi.peran, penanda);
  const res = balas({ ok: true, badge });
  for (const [menu, nilai] of Object.entries(penandaBaru)) {
    pasangPenanda(res, sesi.email, menu, nilai);
  }
  return res;
}

export async function POST(req: NextRequest) {
  const { sesi, balas } = await konteks(req);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["bendahara"]))
    return balas({ ok: false, error: "Penanda ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan tidak tersedia." }, 503);
  const body = await readJson(req);
  const menu = body?.menu === "transaksi" || body?.menu === "zakat" ? body.menu : null;
  if (!menu) return balas({ ok: false, error: "Menu tidak valid." }, 400);
  const db = getSupabaseAdmin();
  const total = menu === "transaksi" ? await totalTransaksiMasuk(db) : await totalZakatMasuk(db);
  const res = balas({ ok: true, menu, total });
  pasangPenanda(res, sesi.email, menu, total);
  return res;
}
