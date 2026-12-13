import { NextRequest, NextResponse } from "next/server";
import { adminFromRequest } from "@/lib/admin-auth";
import { getSupabaseAdmin } from "@/lib/supabase-server";
import { readJson } from "@/lib/api-guard";

// API data admin: satu pintu server-side (service role) untuk UI admin lama.
// Hanya tabel yang memang dipakai halaman admin; hanya setelah sesi admin valid.
const TABLES = new Set([
  "absensi_ronda","anak_posyandu","anggota_kk","buku_perpustakaan","dokumen_hub",
  "galeri_hub","iklan","imunisasi","jadwal_ronda","jenis_sampah","katalog_hadiah",
  "kegiatan","keluarga","lab_komputer","orders_marketplace","pengaduan",
  "pengambilan_zakat","pengurus_desa","penukaran_poin","pilihan_voting","produk",
  "riwayat_poin","saldo_poin","setor_sampah","testimoni","toko","transaksi",
  "tumbuh_kembang","video_pembelajaran","vote_record","voting","zakat_fitrah",
  "pembeli","user_learning","sesi_learning","riwayat_pinjam_buku","sesi_komputer",
  "inventaris_lab","katalog_buku","notifikasi_log","pengumuman","donasi",
  "program_donasi","reviews","suara_voting",
]);
const IDENT = /^[a-z_][a-z0-9_]*$/i;
const SELECT_OK = /^[a-z0-9_,()*:\s!.-]+$/i;

export async function POST(req: NextRequest) {
  if (!(await adminFromRequest(req)))
    return NextResponse.json({ data: null, error: { message: "Tidak berwenang." } }, { status: 401 });
  const b = await readJson(req);
  const table = typeof b?.table === "string" ? b.table : "";
  const op = typeof b?.op === "string" ? b.op : "";
  if (!TABLES.has(table) || !["select","insert","update","delete","upsert"].includes(op))
    return NextResponse.json({ data: null, error: { message: "Permintaan tidak valid." } }, { status: 400 });

  const db = getSupabaseAdmin();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q: any;
  if (op === "select") {
    const cols = typeof b?.select === "string" && SELECT_OK.test(b.select) ? b.select : "*";
    q = db.from(table).select(cols, {
      count: b?.count === "exact" ? "exact" : undefined,
      head: b?.head === true,
    });
  } else if (op === "insert") q = db.from(table).insert(b?.values as never);
  else if (op === "upsert") q = db.from(table).upsert(b?.values as never);
  else if (op === "update") q = db.from(table).update(b?.values as never);
  else q = db.from(table).delete();

  const filters = Array.isArray(b?.filters) ? b.filters : [];
  for (const f of filters as Record<string, unknown>[]) {
    const col = typeof f.column === "string" && IDENT.test(f.column) ? f.column : null;
    if (!col) continue;
    if (f.op === "eq") q = q.eq(col, f.value);
    else if (f.op === "neq") q = q.neq(col, f.value);
    else if (f.op === "gte") q = q.gte(col, f.value);
    else if (f.op === "lte") q = q.lte(col, f.value);
    else if (f.op === "gt") q = q.gt(col, f.value);
    else if (f.op === "lt") q = q.lt(col, f.value);
    else if (f.op === "in" && Array.isArray(f.value)) q = q.in(col, f.value);
    else if (f.op === "is") q = q.is(col, f.value);
  }
  // Tulis tanpa filter dilarang kecuali insert/upsert (cegah update/delete massal).
  if ((op === "update" || op === "delete") && filters.length === 0)
    return NextResponse.json({ data: null, error: { message: "Filter wajib untuk ubah/hapus." } }, { status: 400 });

  const orders = Array.isArray(b?.orders) ? b.orders : [];
  for (const o of orders as Record<string, unknown>[]) {
    if (typeof o.column === "string" && IDENT.test(o.column))
      q = q.order(o.column, { ascending: o.ascending !== false });
  }
  if (typeof b?.limit === "number" && b.limit > 0) q = q.limit(Math.min(b.limit, 2000));
  if (op !== "select" && typeof b?.select === "string" && SELECT_OK.test(b.select))
    q = q.select(b.select);
  if (b?.single === true) q = q.single();
  else if (b?.maybeSingle === true) q = q.maybeSingle();

  const { data, error, count } = await q;
  return NextResponse.json({
    data: data ?? null,
    error: error ? { message: error.message, code: error.code } : null,
    count: count ?? null,
  });
}
