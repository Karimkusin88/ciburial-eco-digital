import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
} from "@/lib/admin-auth";
import { bolehDataAdmin } from "@/lib/admin-portal";
import { catatAuditAdmin } from "@/lib/admin-audit";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";
import { sinkronPesananPending } from "@/lib/midtrans-sync-server";
import { notifStatusPesanan } from "@/lib/wa-server";
import { kolomBelumAda } from "@/app/api/pesanan/_pesanan";

// API data admin: satu pintu server-side (service role) untuk UI admin lama.
// Hanya tabel yang memang dipakai halaman admin; hanya setelah sesi admin
// valid (access token, atau refresh diam-diam bila kedaluwarsa).
//
// Pagar permintaan: bentuk payload divalidasi ketat dan bagian yang tidak
// valid DITOLAK 400 — tidak ada lagi filter/urutan yang dibuang diam-diam
// (dulu filter tak dikenal dilewati, sehingga update/delete bisa berubah
// jadi operasi massal tanpa filter). Allowlist kolom per tabel tidak
// dipakai: skema 45 tabel tidak terdokumentasi di repo dan form admin
// mengirim objek dinamis, jadi allowlist tebakan rawan mematahkan halaman;
// sebagai gantinya nama kolom wajib format identifier polos dan struktur
// filter wajib persis bentuk yang dihasilkan lib/admin-supabase.ts.
// Kolom berformat sah tapi tidak ada di tabel ditolak PostgREST sebagai
// error (tidak menyentuh baris mana pun), bukan dilewati diam-diam.
const TABLES = new Set([
  "absensi_ronda","anak_posyandu","anggota_kk","buku_perpustakaan","dokumen_hub",
  "galeri_hub","iklan","imunisasi","jadwal_ronda","jenis_sampah","katalog_hadiah",
  "kegiatan","keluarga","lab_komputer","orders_marketplace","pengaduan",
  "pengambilan_zakat","pengurus_desa","penukaran_poin","pilihan_voting","produk",
  "riwayat_poin","saldo_poin","setor_sampah","testimoni","toko","transaksi",
  "tumbuh_kembang","video_pembelajaran","voting","zakat_fitrah",
  "pembeli","user_learning","sesi_learning","riwayat_pinjam_buku","sesi_komputer",
  "inventaris_lab","katalog_buku","notifikasi_log","pengumuman","donasi",
  "program_donasi","reviews","layanan_posyandu","rujukan_posyandu",
  "wa_pengingat_log","siaran_darurat_log","regu_ronda","anggota_regu_ronda",
  "petugas_ronda","laporan_ronda","pengaturan_ronda","siaran_keamanan_log",
  "pengaturan_zakat","zakat_mal","pembayaran_zakat_online","zakat_audit","infaq",
]);
const OPS = new Set(["select", "insert", "update", "delete", "upsert"]);
const FILTER_OPS = new Set(["eq", "neq", "gte", "lte", "gt", "lt", "in", "is"]);
const IDENT = /^[a-z_][a-z0-9_]*$/i;
const SELECT_OK = /^[a-z0-9_,()*:\s!.-]+$/i;
const KUNCI_PAYLOAD = new Set([
  "table", "op", "select", "count", "head", "values",
  "filters", "orders", "limit", "single", "maybeSingle",
]);
const KUNCI_TERLARANG = new Set(["__proto__", "constructor", "prototype"]);

type Obj = Record<string, unknown>;

function isObj(v: unknown): v is Obj {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** Nilai skalar yang sah untuk filter perbandingan. */
function skalarSah(v: unknown): boolean {
  if (typeof v === "string") return v.length <= 2000;
  if (typeof v === "number") return Number.isFinite(v);
  return typeof v === "boolean";
}

interface FilterSah { op: string; column: string; value: unknown }

/** Validasi satu filter; null = tidak valid (permintaan ditolak). */
function filterSah(f: unknown): FilterSah | null {
  if (!isObj(f)) return null;
  const kunci = Object.keys(f);
  if (kunci.length !== 3 || !("op" in f) || !("column" in f) || !("value" in f)) return null;
  if (typeof f.op !== "string" || !FILTER_OPS.has(f.op)) return null;
  if (typeof f.column !== "string" || !IDENT.test(f.column)) return null;
  if (f.op === "in") {
    if (!Array.isArray(f.value) || f.value.length === 0 || f.value.length > 500) return null;
    if (!f.value.every(skalarSah)) return null;
  } else if (f.op === "is") {
    if (!(f.value === null || typeof f.value === "boolean")) return null;
  } else if (!skalarSah(f.value)) return null;
  return { op: f.op, column: f.column, value: f.value };
}

interface UrutanSah { column: string; ascending: boolean }

function urutanSah(o: unknown): UrutanSah | null {
  if (!isObj(o)) return null;
  for (const k of Object.keys(o)) if (k !== "column" && k !== "ascending") return null;
  if (typeof o.column !== "string" || !IDENT.test(o.column)) return null;
  if ("ascending" in o && typeof o.ascending !== "boolean") return null;
  return { column: o.column, ascending: o.ascending !== false };
}

/** Satu baris values: objek tak kosong, semua kunci nama kolom polos. */
function barisSah(v: unknown): boolean {
  if (!isObj(v)) return false;
  const kunci = Object.keys(v);
  if (kunci.length === 0 || kunci.length > 100) return false;
  return kunci.every((k) => IDENT.test(k) && !KUNCI_TERLARANG.has(k));
}

export async function POST(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  // Balasan apa pun setelah refresh wajib membawa cookie token baru agar
  // rotasi refresh_token tersimpan di browser.
  const balas = (body: Obj, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  const tolak = (pesan: string) =>
    balas({ data: null, error: { message: pesan }, count: null }, 400);

  if (!sesi)
    return NextResponse.json(
      { data: null, error: { message: "Tidak berwenang." }, count: null }, { status: 401 });

  const b = await readJson(req);
  if (!isObj(b)) return tolak("Permintaan tidak valid.");
  for (const k of Object.keys(b)) if (!KUNCI_PAYLOAD.has(k)) return tolak("Permintaan tidak valid.");

  const table = typeof b.table === "string" ? b.table : "";
  const op = typeof b.op === "string" ? b.op : "";
  if (!TABLES.has(table) || !OPS.has(op)) return tolak("Permintaan tidak valid.");
  // Matriks peran: default deny untuk operator non-utama. Bendahara
  // misalnya hanya select/insert transaksi — update/delete ditolak di
  // sini walau UI-nya disembunyikan.
  if (!bolehDataAdmin(sesi.peran, table, op))
    return balas(
      { data: null, error: { message: "Tugas ini di luar portal Anda." }, count: null }, 403);
  // Tabel E-Voting hanya boleh dibaca lewat jalur generik; semua mutasi
  // wajib lewat /api/voting/admin agar kunci agenda + log audit berlaku.
  if (["voting", "pilihan_voting"].includes(table) && op !== "select")
    return tolak("Data E-Voting terkunci: ubah agenda lewat halaman Pemungutan Suara.");
  // Tabel Ronda lengkap hanya dibaca lewat jalur generik; mutasi wajib
  // lewat /api/ronda/admin agar snapshot regu, tukar jadwal, dan
  // kontribusi Transparansi tercatat benar.
  if (["regu_ronda", "anggota_regu_ronda", "petugas_ronda", "laporan_ronda", "pengaturan_ronda", "siaran_keamanan_log"].includes(table) && op !== "select")
    return tolak("Data Ronda terkunci: ubah lewat halaman Ronda.");
  // Tabel Zakat hanya dibaca lewat jalur generik; mutasi wajib lewat
  // /api/zakat/admin agar stok, pro-rata, amil, dan audit berlaku.
  if (["zakat_fitrah", "pengambilan_zakat", "pengaturan_zakat", "zakat_mal", "pembayaran_zakat_online", "zakat_audit", "infaq"].includes(table) && op !== "select")
    return tolak("Data Zakat terkunci: ubah lewat halaman Zakat.");

  // select: bila dikirim wajib string kolom yang sah; tidak ada fallback "*"
  // diam-diam untuk string rusak.
  let selectCols: string | null = null;
  if ("select" in b) {
    if (typeof b.select !== "string" || b.select.length === 0 || b.select.length > 500
        || !SELECT_OK.test(b.select))
      return tolak("Kolom pilihan tidak valid.");
    // Embedding PostgREST hanya ke tabel yang juga ada di allowlist
    // dan boleh dibaca peran ini (cegah lompat ke tabel di luar portal).
    for (const m of b.select.matchAll(/([a-z_][a-z0-9_]*)\s*(?:![a-z0-9_]+)?\s*\(/gi)) {
      const tabelSisip = m[1].toLowerCase();
      if (!TABLES.has(tabelSisip) || !bolehDataAdmin(sesi.peran, tabelSisip, "select"))
        return tolak("Kolom pilihan tidak valid.");
    }
    if (/(password_hash|token_versi|nfc_id|nfc_uid|_hash)(\b|,|$)/.test(b.select) && !sesi.peran.includes("utama"))
      return tolak("Kolom rahasia tidak bisa dibaca lewat jalur ini.");
    selectCols = b.select;
  }
  if ("count" in b && b.count !== "exact") return tolak("Permintaan tidak valid.");
  if ("head" in b && typeof b.head !== "boolean") return tolak("Permintaan tidak valid.");
  if (op !== "select" && ("count" in b || b.head === true)) return tolak("Permintaan tidak valid.");
  if ("single" in b && typeof b.single !== "boolean") return tolak("Permintaan tidak valid.");
  if ("maybeSingle" in b && typeof b.maybeSingle !== "boolean") return tolak("Permintaan tidak valid.");
  if (b.single === true && b.maybeSingle === true) return tolak("Permintaan tidak valid.");

  // filters: wajib array bila dikirim; tiap filter wajib sah persis.
  let filters: FilterSah[] = [];
  if ("filters" in b) {
    if (!Array.isArray(b.filters) || b.filters.length > 20) return tolak("Filter tidak valid.");
    for (const f of b.filters) {
      const sah = filterSah(f);
      if (!sah) return tolak("Filter tidak valid.");
      filters.push(sah);
    }
  }
  // orders: hanya untuk select, tiap urutan wajib sah.
  let orders: UrutanSah[] = [];
  if ("orders" in b) {
    if (!Array.isArray(b.orders) || b.orders.length > 5) return tolak("Urutan tidak valid.");
    for (const o of b.orders) {
      const sah = urutanSah(o);
      if (!sah) return tolak("Urutan tidak valid.");
      orders.push(sah);
    }
  }
  if (op !== "select" && orders.length > 0) return tolak("Urutan hanya untuk membaca data.");
  if ((op === "insert" || op === "upsert") && filters.length > 0)
    return tolak("Filter tidak berlaku untuk tambah data.");

  // limit: hanya select, bilangan bulat 1..2000 (tidak di-clamp diam-diam).
  let limit: number | null = null;
  if ("limit" in b) {
    if (op !== "select" || typeof b.limit !== "number" || !Number.isInteger(b.limit)
        || b.limit < 1 || b.limit > 2000)
      return tolak("Batas jumlah tidak valid.");
    limit = b.limit;
  }

  // values: wajib untuk insert/upsert/update, dilarang untuk select/delete.
  if (op === "select" || op === "delete") {
    if ("values" in b) return tolak("Permintaan tidak valid.");
  } else if (op === "update") {
    if (!barisSah(b.values)) return tolak("Data ubahan tidak valid.");
  } else {
    const rows = Array.isArray(b.values) ? b.values : [b.values];
    if (rows.length === 0 || rows.length > 500 || !rows.every(barisSah))
      return tolak("Data tidak valid.");
  }

  // Ubah/hapus tanpa filter sah ditolak (cegah operasi massal), dan
  // wajib ada filter eq/in penunjuk baris — filter longgar saja
  // (neq/gt/lt) bisa menyapu hampir semua baris.
  if ((op === "update" || op === "delete") &&
      !filters.some((f) => f.op === "eq" || f.op === "in"))
    return tolak("Filter penunjuk baris (eq/in) wajib untuk ubah/hapus.");
  // Kolom rahasia tidak boleh ditulis lewat jalur generik: hash
  // password, versi token, dan UID/hash NFC hanya lewat endpoint
  // khusus yang meng-hash dan mengaudit.
  const KOLOM_RAHASIA = /^(password_hash|token_versi|nfc_id|nfc_uid|.*_hash)$/;
  if (op !== "select" && op !== "delete") {
    const rows = op === "update" ? [b.values] : (Array.isArray(b.values) ? b.values : [b.values]);
    for (const r of rows) {
      if (isObj(r) && Object.keys(r).some((k) => KOLOM_RAHASIA.test(k)))
        return tolak("Kolom rahasia tidak bisa diubah lewat jalur ini.");
    }
  }

  const db = getSupabaseAdmin();
  // Membuka Kelola Pesanan menyinkronkan pesanan pending ke Midtrans:
  // yang sudah dibayar tapi webhook-nya gagal berubah dibayar +
  // komisi tercatat, yang lewat batas bayar 60 menit batal otomatis
  // dan stoknya lepas. Best effort, tidak menggagalkan halaman.
  if (table === "orders_marketplace" && op === "select") {
    await sinkronPesananPending(db, { maks: 20 });
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any;
  if (op === "select") {
    q = db.from(table).select(selectCols ?? "*", {
      count: b.count === "exact" ? "exact" : undefined,
      head: b.head === true,
    });
  } else if (op === "insert") q = db.from(table).insert(b.values as never);
  else if (op === "upsert") q = db.from(table).upsert(b.values as never);
  else if (op === "update") q = db.from(table).update(b.values as never);
  else q = db.from(table).delete();

  for (const f of filters) {
    if (f.op === "eq") q = q.eq(f.column, f.value);
    else if (f.op === "neq") q = q.neq(f.column, f.value);
    else if (f.op === "gte") q = q.gte(f.column, f.value);
    else if (f.op === "lte") q = q.lte(f.column, f.value);
    else if (f.op === "gt") q = q.gt(f.column, f.value);
    else if (f.op === "lt") q = q.lt(f.column, f.value);
    else if (f.op === "in") q = q.in(f.column, f.value as unknown[]);
    else q = q.is(f.column, f.value);
  }
  for (const o of orders) q = q.order(o.column, { ascending: o.ascending });
  if (limit !== null) q = q.limit(limit);
  if (op !== "select" && selectCols !== null) q = q.select(selectCols);
  if (b.single === true) q = q.single();
  else if (b.maybeSingle === true) q = q.maybeSingle();

  // Ubahan status/resi pesanan oleh admin wajib mengabari pembeli
  // lewat WA, sama seperti jalur penjual/webhook. Baca keadaan lama
  // dulu supaya notif hanya terkirim bila benar berubah.
  let pesananLama: { order_id?: string; status?: string; no_wa?: string; metode_kirim?: string; ekspedisi?: string } | null = null;
  if (table === "orders_marketplace" && op === "update") {
    const fId = filters.find((f) => f.column === "id" && f.op === "eq");
    if (fId) {
      const { data: lama } = await db
        .from("orders_marketplace")
        .select("order_id, status, no_wa, metode_kirim, ekspedisi")
        .eq("id", fId.value as string)
        .maybeSingle();
      pesananLama = lama ?? null;
    }
  }

  let resiTersimpan = true;
  let { data, error, count } = await q;
  // Kolom no_resi belum ada di skema live: simpan statusnya saja
  // daripada seluruh ubahan admin gagal.
  if (
    error && table === "orders_marketplace" && op === "update" &&
    kolomBelumAda(error) && isObj(b.values) && "no_resi" in b.values
  ) {
    const { no_resi: _buang, ...valuesTanpaResi } = b.values;
    let q2: any = db.from(table).update(valuesTanpaResi as never);
    for (const f of filters) {
      if (f.op === "eq") q2 = q2.eq(f.column, f.value);
      else if (f.op === "neq") q2 = q2.neq(f.column, f.value);
      else if (f.op === "in") q2 = q2.in(f.column, f.value as unknown[]);
    }
    if (selectCols !== null) q2 = q2.select(selectCols);
    ({ data, error, count } = await q2);
    resiTersimpan = false;
  }

  if (!error && pesananLama?.order_id && pesananLama.no_wa && isObj(b.values)) {
    const statusBaru = typeof b.values.status === "string" ? b.values.status : "";
    const resiBaru = resiTersimpan && typeof b.values.no_resi === "string" ? b.values.no_resi : "";
    if ((statusBaru && statusBaru !== pesananLama.status) || resiBaru) {
      await notifStatusPesanan({
        order_id: pesananLama.order_id,
        no_wa: pesananLama.no_wa,
        status: statusBaru || pesananLama.status || "",
        no_resi: resiBaru || null,
        metode_kirim: pesananLama.metode_kirim ?? null,
        ekspedisi: pesananLama.ekspedisi ?? null,
      }).catch(() => false);
    }
  }

  // Nilai kolom rahasia tidak pernah dikirim ke browser admin;
  // diganti penanda keberadaan (true) agar UI "kartu terdaftar"
  // tetap jalan tanpa membocorkan UID/hash/password.
  const samarkan = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(samarkan);
    if (isObj(v)) {
      const out: Obj = {};
      for (const [k, val] of Object.entries(v)) {
        out[k] = /^(password_hash|token_versi|nfc_id|nfc_uid|.*_hash)$/.test(k)
          ? (val ? true : null)
          : samarkan(val);
      }
      return out;
    }
    return v;
  };
  if (!error && op !== "select") {
    catatAuditAdmin({
      email: sesi.email, peran: sesi.peran,
      aksi: `data:${op}`, target: table,
    });
  }
  return balas({
    data: samarkan(data ?? null),
    error: error ? { message: error.message, code: error.code } : null,
    count: count ?? null,
  });
}
