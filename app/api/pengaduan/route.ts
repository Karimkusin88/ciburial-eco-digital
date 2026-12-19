// GET/POST /api/pengaduan — laporan warga lewat server (service role).
// Browser tidak lagi menyentuh tabel pengaduan langsung, jadi policy
// anon baca/kirim bisa dicabut (supabase/kunci-pengaduan.sql).
// GET publik TIDAK pernah mengembalikan nama/nomor WA pelapor.
// POST: status selalu ditentukan server ("masuk") dan laporan TIDAK
// langsung tayang (tampil_publik=false) — admin membaca dulu di
// /admin/pengaduan dan menayangkan yang layak (moderasi, persetujuan
// Ubay 17 Des 2026). Daftar publik hanya yang sudah ditayangkan;
// lacak kode tetap bisa melihat laporan sendiri walau belum tayang.
// Ada batas panjang dan rate limit per IP; balasan membawa kode lacak.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
  rateLimited, rateLimitedPersisten, tooMany, badRequest, serverError, readJson,
} from "@/lib/api-guard";

const KATEGORI = new Set([
  "infrastruktur", "kebersihan", "keamanan", "sosial", "aspirasi", "lainnya",
]);
const MAKS_JUDUL = 120;
const MAKS_DESKRIPSI = 2000;
const MAKS_NAMA = 80;
const PER_HALAMAN = 20;

/** Kode lacak sederhana dari id laporan, mis. CBR-1A2B3C4D.
 *  Ini penanda untuk menemukan laporan sendiri, bukan kata sandi —
 *  daftar laporan memang terbuka, hanya nama/WA pelapor yang tidak. */
function kodeLacak(id: string): string {
  return "CBR-" + id.replace(/[^0-9a-fA-F]/g, "").slice(0, 8).toUpperCase();
}

function teksBersih(v: unknown, maks: number): string {
  if (typeof v !== "string") return "";
  // Buang karakter kontrol, rapikan spasi berlebih di ujung.
  return v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, maks);
}

interface BarisPengaduan {
  id: string;
  kategori: string;
  judul: string;
  deskripsi?: string | null;
  status: string;
  tampil_publik?: boolean | null;
  tanggapan?: string | null;
  created_at: string;
}

function bentukPublik(p: BarisPengaduan) {
  return {
    id: p.id,
    kode_lacak: kodeLacak(p.id),
    kategori: p.kategori,
    judul: p.judul,
    deskripsi: p.deskripsi ?? null,
    status: p.status,
    tampil_publik: p.tampil_publik ?? true,
    tanggapan: p.tanggapan ?? null,
    created_at: p.created_at,
  };
}

/** Ambil daftar; kolom tanggapan/deskripsi mungkin belum ada di basis
 *  data lama, jadi turun bertahap seperti halaman publik sebelumnya. */
async function ambilDaftar(offset: number, jumlah: number, hanyaTayang = false) {
  const db = getSupabaseAdmin();
  // Kolom tampil_publik ada setelah supabase/pengaduan-moderasi.sql jalan.
  // Sebelum itu kueri pertama gagal dan turun ke kolom lama (perilaku lama),
  // jadi halaman tidak rusak di antara deploy dan SQL.
  const kolom = [
    "id,kategori,judul,deskripsi,status,tampil_publik,tanggapan,created_at",
    "id,kategori,judul,deskripsi,status,tanggapan,created_at",
    "id,kategori,judul,deskripsi,status,created_at",
    "id,kategori,judul,status,created_at",
  ];
  let hasil: { data: BarisPengaduan[] | null; error: unknown } = { data: null, error: true };
  for (const k of kolom) {
    let q = db.from("pengaduan").select(k);
    if (hanyaTayang && k.includes("tampil_publik")) q = q.eq("tampil_publik", true);
    const r = await q
      .order("created_at", { ascending: false })
      .range(offset, offset + jumlah - 1);
    hasil = { data: r.data as BarisPengaduan[] | null, error: r.error };
    if (!hasil.error) break;
  }
  return hasil;
}

export async function GET(req: NextRequest) {
  if (rateLimited(req, "pengaduan-baca", 60)) return tooMany();
  if (!isServiceRoleReady()) return serverError();

  const params = req.nextUrl.searchParams;
  const kode = (params.get("kode") ?? "").replace(/[^0-9a-zA-Z]/g, "").toUpperCase();

  try {
    if (kode) {
      if (await rateLimitedPersisten(req, "pengaduan-lacak", 120, 15 * 60_000, "global")) return tooMany();
      // Lacak satu laporan dari kodenya. Kode diturunkan dari id, jadi
      // dicocokkan di server atas laporan terbaru (skala kampung).
      const bersih = kode.replace(/^CBR/, "");
      if (bersih.length < 8) return badRequest("Kode lacak tidak lengkap. Periksa lagi kodenya.");
      const { data, error } = await ambilDaftar(0, 1000);
      if (error) return serverError();
      const ketemu = (data ?? []).find(
        (p) => p.id.replace(/[^0-9a-fA-F]/g, "").toUpperCase().startsWith(bersih)
      );
      if (!ketemu) {
        return NextResponse.json(
          { ok: false, error: "Laporan dengan kode itu tidak ditemukan. Periksa lagi kodenya, atau lihat daftar laporan terbaru." },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, laporan: bentukPublik(ketemu) });
    }

    const offsetMentah = Number(params.get("offset") ?? 0);
    const offset = Number.isFinite(offsetMentah)
      ? Math.min(Math.max(Math.floor(offsetMentah), 0), 5000)
      : 0;
    // Ambil satu ekstra untuk tahu masih ada halaman berikutnya.
    const { data, error } = await ambilDaftar(offset, PER_HALAMAN + 1, true);
    if (error) return serverError();
    const baris = data ?? [];
    return NextResponse.json({
      ok: true,
      laporan: baris.slice(0, PER_HALAMAN).map(bentukPublik),
      masihAda: baris.length > PER_HALAMAN,
      offsetBerikutnya: offset + PER_HALAMAN,
    });
  } catch {
    return serverError();
  }
}

export async function POST(req: NextRequest) {
  // 8 laporan per 15 menit per IP (persisten bila tabel rate limit ada).
  if (await rateLimitedPersisten(req, "pengaduan-kirim", 8, 15 * 60_000)) return tooMany();
  const body = await readJson(req);
  if (!body) return badRequest("Isian laporan tidak terbaca. Coba kirim lagi.");

  const judul = teksBersih(body.judul, MAKS_JUDUL);
  const deskripsi = teksBersih(body.deskripsi, MAKS_DESKRIPSI);
  const nama = teksBersih(body.nama_pelapor, MAKS_NAMA);
  const kategoriMentah = teksBersih(body.kategori, 40).toLowerCase();
  const kategori = KATEGORI.has(kategoriMentah) ? kategoriMentah : "lainnya";
  const waMentah = teksBersih(body.no_wa_pelapor, 20);
  const wa = waMentah.replace(/[^\d+]/g, "");

  if (judul.length < 5) return badRequest("Judul laporan terlalu pendek. Tulis singkat masalahnya, mis. \"Lampu jalan RT 02 mati\".");
  if (deskripsi.length < 10) return badRequest("Isi laporan terlalu pendek. Ceritakan sedikit lebih lengkap: di mana, sejak kapan, dan seberapa mengganggu.");
  if (typeof body.judul === "string" && body.judul.trim().length > MAKS_JUDUL)
    return badRequest(`Judul laporan kepanjangan (maksimal ${MAKS_JUDUL} huruf).`);
  if (typeof body.deskripsi === "string" && body.deskripsi.trim().length > MAKS_DESKRIPSI)
    return badRequest(`Isi laporan kepanjangan (maksimal ${MAKS_DESKRIPSI} huruf).`);
  if (wa && (wa.replace(/\D/g, "").length < 9 || wa.replace(/\D/g, "").length > 15))
    return badRequest("Nomor WhatsApp tampaknya tidak lengkap. Periksa lagi, atau kosongkan saja.");

  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const isi = {
      judul,
      deskripsi,
      kategori,
      nama_pelapor: nama || "Anonim",
      no_wa_pelapor: wa,
      // Status dan prioritas ditentukan server, bukan isian klien.
      status: "masuk",
      // Moderasi: belum tayang sampai admin menyetujui.
      tampil_publik: false,
      prioritas: "normal",
    };
    let hasil = await db.from("pengaduan").insert(isi).select("id,created_at").single();
    if (hasil.error && /prioritas|tampil_publik|column/i.test(hasil.error.message ?? "")) {
      // Skema lama mungkin belum punya kolom prioritas/tampil_publik:
      // coba tanpa keduanya (moderasi aktif penuh setelah SQL jalan).
      const { prioritas: _abaikan, tampil_publik: _abaikan2, ...tanpaBaru } = isi;
      hasil = await db.from("pengaduan").insert(tanpaBaru).select("id,created_at").single();
    }
    if (hasil.error || !hasil.data?.id) {
      return serverError("Laporan gagal terkirim. Coba lagi sebentar lagi; isianmu masih ada di formulir.");
    }
    return NextResponse.json({
      ok: true,
      kode_lacak: kodeLacak(hasil.data.id),
      status: "masuk",
      created_at: hasil.data.created_at,
    });
  } catch {
    return serverError("Laporan gagal terkirim. Coba lagi sebentar lagi; isianmu masih ada di formulir.");
  }
}
