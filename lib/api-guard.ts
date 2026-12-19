// lib/api-guard.ts — helper server untuk API verifikasi warga:
// rate limit per IP dan per Kartu Warga + IP (in-memory, opsional
// persisten lewat tabel rate_limit_hit), validasi input. Hanya server.
import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";

if (typeof window !== "undefined") {
  throw new Error("api-guard hanya boleh dipakai di server.");
}

// ── Rate limit: jendela geser per kunci ────────────────────────────────
// In-memory: reset tiap instance serverless bangun ulang dan tidak
// dibagi antar-instance, jadi ini rem kasar anti brute-force, bukan
// pagar mutlak. Batas yang bertahan antar-instance butuh tabel
// rate_limit_hit (supabase/rate-limit.sql, opsional) — lihat
// rateLimitedPersisten di bawah; tanpa tabel itu kode tetap jalan.
const hits = new Map<string, number[]>();

export function ipDari(req: NextRequest): string {
  // Header platform Vercel lebih tepercaya daripada XFF mentah yang
  // dapat disuntik klien pada sebagian konfigurasi proxy.
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "unknown"
  );
}

function cekHits(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) {
    // Buang kunci yang jendelanya sudah lewat; jangan clear() semua —
    // itu ikut mereset batas penyerang yang sedang aktif.
    for (const [k, v] of hits) {
      if (v.every((t) => now - t >= windowMs)) hits.delete(k);
    }
    // Masih penuh (serangan terdistribusi): buang yang paling tua.
    while (hits.size > 5000) {
      const tertua = hits.keys().next().value;
      if (tertua === undefined) break;
      hits.delete(tertua);
    }
  }
  return arr.length > max;
}

/** Batas per IP saja (perilaku lama, dipakai banyak route). */
export function rateLimited(req: NextRequest, bucket: string, max = 20, windowMs = 60_000): boolean {
  return cekHits(`${bucket}:${ipDari(req)}`, max, windowMs);
}

/**
 * Batas per identitas + IP, untuk verifikasi Kartu Warga.
 * Satu kartu yang sama dari IP yang sama dibatasi `max` per jendela,
 * sedangkan IP yang sama secara keseluruhan (kiosk kampung dipakai
 * banyak warga bergantian) diberi kelonggaran `maxIp` — bawaan 4×max —
 * supaya warga berikutnya di kiosk yang sama tidak ikut terkunci,
 * tetapi tebakan UID massal dari satu IP tetap kena rem.
 * Identitas (UID kartu) hanya disimpan sebagai hash, tidak mentah.
 */
export function rateLimitedIdentitas(
  req: NextRequest,
  bucket: string,
  identitas: string,
  max = 10,
  windowMs = 60_000,
  maxIp = max * 4
): boolean {
  const ip = ipDari(req);
  const hash = createHash("sha256").update(identitas).digest("hex").slice(0, 24);
  const perKartu = cekHits(`${bucket}:kartu:${hash}:${ip}`, max, windowMs);
  const perIp = cekHits(`${bucket}:ip:${ip}`, maxIp, windowMs);
  return perKartu || perIp;
}

/**
 * Versi siap pakai untuk route verifikasi kartu: membaca UID dari
 * salinan body ({ nfc_id } / { uid } / { nfcId }) tanpa menghabiskan
 * body asli, lalu menerapkan batas per kartu + IP. Bila body tidak
 * memuat UID, jatuh ke batas per IP biasa.
 * Pemakaian: if (await rateLimitedKartu(req, "learning-verifikasi")) return tooMany();
 */
export async function rateLimitedKartu(
  req: NextRequest,
  bucket: string,
  maxPerKartu = 10,
  windowMs = 60_000
): Promise<boolean> {
  let uid = "";
  try {
    const body = await req.clone().json();
    const mentah = body?.nfc_id ?? body?.uid ?? body?.nfcId;
    if (typeof mentah === "string") uid = mentah.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  } catch {
    // Body bukan JSON: batas per IP di bawah tetap berlaku.
  }
  if (!uid) return rateLimited(req, bucket, maxPerKartu * 4, windowMs);
  return rateLimitedIdentitas(req, bucket, uid, maxPerKartu, windowMs);
}

/**
 * Batas persisten (antar-instance) lewat tabel rate_limit_hit bila
 * tabelnya sudah dibuat (supabase/rate-limit.sql). Toleran penuh:
 * tabel belum ada / service role belum siap / query gagal → hanya
 * batas in-memory yang berlaku, permintaan tidak digagalkan.
 * Kunci disimpan sebagai hash bergaram service role, bukan IP/UID mentah.
 */
export async function rateLimitedPersisten(
  req: NextRequest,
  bucket: string,
  max: number,
  windowMs: number,
  identitas?: string
): Promise<boolean> {
  if (identitas
    ? rateLimitedIdentitas(req, bucket, identitas, max, windowMs)
    : rateLimited(req, bucket, max, windowMs)) {
    return true;
  }
  if (!isServiceRoleReady()) return false;
  try {
    const garam = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
    // Bila identitas diberikan, kunci persisten SENGAJA tanpa IP:
    // batas global per nomor/kartu/email tidak bisa dilewati rotasi IP.
    // Batas per IP tetap berjalan in-memory di atas sebagai lapis kedua.
    const kunci = createHash("sha256")
      .update(`${garam}:${bucket}:${identitas ?? ipDari(req)}`)
      .digest("hex");
    const db = getSupabaseAdmin();
    const sejak = new Date(Date.now() - windowMs).toISOString();
    const { count, error } = await db
      .from("rate_limit_hit")
      .select("id", { count: "exact", head: true })
      .eq("bucket", bucket)
      .eq("kunci_hash", kunci)
      .gte("dibuat_pada", sejak);
    if (error || count === null) return false; // tabel belum ada: toleran
    if (count >= max) return true;
    await db.from("rate_limit_hit").insert({ bucket, kunci_hash: kunci });
    return false;
  } catch {
    return false;
  }
}

export function tooMany(): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." },
    { status: 429 }
  );
}

export function badRequest(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 400 });
}

export function notFound(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 404 });
}

export function serverError(error = "Layanan sedang tidak tersedia. Coba lagi nanti."): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 503 });
}

/** Normalisasi UID NFC: buang pemisah, huruf besar, hanya heksadesimal. */
export function parseNfcId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  if (clean.length < 8 || clean.length > 32) return null; // UID asli >= 4 byte (8 hex)
  return clean;
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
export function parseUuid(value: unknown): string | null {
  return typeof value === "string" && UUID_RE.test(value) ? value : null;
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
