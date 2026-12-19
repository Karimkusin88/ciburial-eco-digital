// lib/seller-server.ts — HANYA server. Sesi penjual = cookie httpOnly
// bertanda tangan HMAC (kunci: service role key, tidak pernah ke browser).
// Menggantikan seller_session localStorage lama yang bisa dipalsukan.
import { createHmac, timingSafeEqual, randomInt } from "crypto";
import type { NextRequest } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";

if (typeof window !== "undefined") throw new Error("seller-server hanya server.");

export const SELLER_COOKIE = "ciburial_seller_token";
const UMUR_MS = 7 * 24 * 60 * 60 * 1000;

function secret(): string | null {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || null;
}

/**
 * Token sesi menandatangani token_versi toko (kolom toko.token_versi,
 * supabase/seller-token.sql). Admin menonaktifkan toko menaikkan versi,
 * sehingga token lama langsung tidak berlaku walau belum kedaluwarsa.
 * Sebelum SQL dijalankan kolomnya belum ada: versi dianggap 1 di semua
 * jalur (buat + verifikasi), jadi kode tetap jalan apa adanya.
 * Token lama format 3 bagian (tanpa versi) dibaca sebagai versi 1.
 */
function versiSah(v: unknown): number {
  const n = Math.trunc(Number(v));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function buatTokenSeller(tokoId: string, tokenVersi: unknown = 1): string | null {
  const s = secret();
  if (!s) return null;
  const exp = Date.now() + UMUR_MS;
  const payload = `${tokoId}.${exp}.${versiSah(tokenVersi)}`;
  const sig = createHmac("sha256", s).update(payload).digest("hex");
  return `${payload}.${sig}`;
}

/** token_versi toko saat ini; 1 bila kolom belum ada / gagal dibaca. */
export async function tokenVersiToko(tokoId: string): Promise<number> {
  if (!isServiceRoleReady()) return 1;
  try {
    const { data, error } = await getSupabaseAdmin()
      .from("toko").select("token_versi").eq("id", tokoId).maybeSingle();
    if (error || !data) return 1; // kolom belum ada (SQL belum jalan): versi 1
    return versiSah((data as { token_versi?: unknown }).token_versi);
  } catch {
    return 1;
  }
}

/**
 * Id toko dari cookie sesi, atau null. Selain tanda tangan + kedaluwarsa,
 * status toko dicek ulang ke DB tiap permintaan: toko yang dinonaktifkan
 * admin (status != 'aktif') atau token_versi-nya sudah dinaikkan tidak
 * bisa memakai token lama. Kolom token_versi belum ada = versi 1.
 */
export async function tokoDariRequest(req: NextRequest): Promise<string | null> {
  const s = secret();
  const token = req.cookies.get(SELLER_COOKIE)?.value;
  if (!s || !token) return null;
  const bagian = token.split(".");
  let tokoId = "", expStr = "", versiToken = 1, sig = "", payload = "";
  if (bagian.length === 4) {
    [tokoId, expStr, , sig] = bagian;
    versiToken = versiSah(bagian[2]);
    payload = `${tokoId}.${expStr}.${bagian[2]}`;
    if (String(versiToken) !== bagian[2]) return null;
  } else if (bagian.length === 3) {
    // Token lama sebelum token_versi: versi 1.
    [tokoId, expStr, sig] = bagian;
    payload = `${tokoId}.${expStr}`;
  } else return null;
  if (!tokoId || !expStr || !sig) return null;
  if (!(Number(expStr) >= Date.now())) return null;
  const expect = createHmac("sha256", s).update(payload).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(expect);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  // Tanpa service role route pemanggil membalas 503; jangan loloskan data.
  if (!isServiceRoleReady()) return tokoId;
  try {
    const db = getSupabaseAdmin();
    const lengkap = await db.from("toko")
      .select("status, token_versi").eq("id", tokoId).maybeSingle();
    if (!lengkap.error) {
      const toko = lengkap.data as { status?: string; token_versi?: unknown } | null;
      if (!toko || toko.status !== "aktif") return null;
      if (versiSah(toko.token_versi) !== versiToken) return null;
      return tokoId;
    }
    // Kemungkinan kolom token_versi belum ada (SQL belum dijalankan):
    // cek status saja, versi dianggap 1.
    const dasar = await db.from("toko")
      .select("status").eq("id", tokoId).maybeSingle();
    if (dasar.error || !dasar.data || dasar.data.status !== "aktif") return null;
    return versiToken === 1 ? tokoId : null;
  } catch {
    return null; // gagal cek = tutup, bukan lolos
  }
}

export function cookieSeller(token: string) {
  return {
    name: SELLER_COOKIE,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    maxAge: UMUR_MS / 1000,
  };
}

// ── OTP WA penjual: disimpan server (hash), kedaluwarsa 5 menit,
//    maks 5 percobaan. In-memory: cukup untuk skala kampung; OTP yang
//    hilang karena instance bangun ulang tinggal minta kirim lagi.
const otpStore = new Map<string, { hash: string; exp: number; coba: number }>();

function hashOtp(noWa: string, otp: string): string {
  return createHmac("sha256", secret() ?? "dev").update(`${noWa}:${otp}`).digest("hex");
}

export function buatOtp(noWa: string): string {
  const otp = String(randomInt(100000, 1000000));
  otpStore.set(noWa, { hash: hashOtp(noWa, otp), exp: Date.now() + 5 * 60_000, coba: 0 });
  while (otpStore.size > 1000) {
    const tertua = otpStore.keys().next().value;
    if (tertua === undefined) break;
    otpStore.delete(tertua);
  }
  return otp;
}

export function cekOtp(noWa: string, otp: string): boolean {
  const rec = otpStore.get(noWa);
  if (!rec || rec.exp < Date.now()) { otpStore.delete(noWa); return false; }
  rec.coba++;
  if (rec.coba > 5) { otpStore.delete(noWa); return false; }
  const ok = hashOtp(noWa, otp) === rec.hash;
  if (ok) otpStore.delete(noWa);
  return ok;
}

function hashKunciOtp(kunci: string): string {
  return createHmac("sha256", secret() ?? "dev").update(`otp-kunci:${kunci}`).digest("hex");
}

/**
 * OTP persisten antar-instance memakai tabel rate_limit_hit sebagai
 * penyimpanan hash berkedaluwarsa. Bucket diturunkan dari kunci OTP,
 * kunci_hash dari kunci+OTP; nomor dan kode tidak disimpan mentah.
 * Bila tabel belum ada/query gagal, jatuh ke simpanan in-memory lama.
 */
export async function buatOtpPersisten(kunci: string): Promise<string> {
  const otp = buatOtp(kunci);
  if (!isServiceRoleReady()) return otp;
  try {
    const db = getSupabaseAdmin();
    const bucket = `otp:${hashKunciOtp(kunci).slice(0, 32)}`;
    await db.from("rate_limit_hit").delete().eq("bucket", bucket);
    const { error } = await db.from("rate_limit_hit").insert({
      bucket,
      kunci_hash: hashOtp(kunci, otp),
    });
    if (error) return otp;
  } catch { /* fallback in-memory sudah terisi */ }
  return otp;
}

export async function cekOtpPersisten(kunci: string, otp: string): Promise<boolean> {
  if (!isServiceRoleReady()) return cekOtp(kunci, otp);
  try {
    const db = getSupabaseAdmin();
    const idKunci = hashKunciOtp(kunci).slice(0, 32);
    const bucketCoba = `otp-coba:${idKunci}`;
    const sejak = new Date(Date.now() - 5 * 60_000).toISOString();
    const { count, error: errHitung } = await db.from("rate_limit_hit")
      .select("id", { count: "exact", head: true })
      .eq("bucket", bucketCoba).gte("dibuat_pada", sejak);
    if (errHitung) return cekOtp(kunci, otp);
    if ((count ?? 0) >= 5) return false;
    await db.from("rate_limit_hit").insert({ bucket: bucketCoba, kunci_hash: idKunci });
    const bucket = `otp:${idKunci}`;
    const { data, error } = await db.from("rate_limit_hit")
      .select("id")
      .eq("bucket", bucket)
      .eq("kunci_hash", hashOtp(kunci, otp))
      .gte("dibuat_pada", sejak)
      .limit(1);
    if (error) return cekOtp(kunci, otp);
    if (!data?.length) return false;
    await db.from("rate_limit_hit").delete().eq("bucket", bucket);
    otpStore.delete(kunci);
    return true;
  } catch {
    return cekOtp(kunci, otp);
  }
}

/** Tantangan login NFC: kartu saja tidak cukup; token 5 menit ini
 *  hanya mengikat OTP WA ke toko yang kartunya terbaca. */
export function buatTantanganNfcSeller(tokoId: string): string | null {
  const s = secret();
  if (!s) return null;
  const payload = `nfc.${tokoId}.${Date.now() + 5 * 60_000}`;
  return `${payload}.${createHmac("sha256", s).update(payload).digest("hex")}`;
}

export function tokoDariTantanganNfcSeller(token: unknown): string | null {
  const s = secret();
  if (!s || typeof token !== "string") return null;
  const [jenis, tokoId, exp, sig, ...sisa] = token.split(".");
  if (jenis !== "nfc" || !tokoId || !exp || !sig || sisa.length) return null;
  if (!(Number(exp) >= Date.now())) return null;
  const expect = createHmac("sha256", s).update(`nfc.${tokoId}.${exp}`).digest("hex");
  const a = Buffer.from(sig), b = Buffer.from(expect);
  return a.length === b.length && timingSafeEqual(a, b) ? tokoId : null;
}

export function formatWa(noWa: string): { utama: string; alt: string } {
  const bersih = noWa.replace(/\D/g, "");
  const alt = bersih.startsWith("0") ? "62" + bersih.slice(1)
    : bersih.startsWith("62") ? "0" + bersih.slice(2) : bersih;
  return { utama: bersih, alt };
}

/** Nomor WA dalam bentuk internasional 62… (untuk kirim OTP & kunci OTP). */
export function waInternasional(noWa: string): string {
  const bersih = noWa.replace(/\D/g, "");
  return bersih.startsWith("0") ? "62" + bersih.slice(1) : bersih;
}

/** Kunci simpanan OTP khusus atur/reset password (terpisah dari OTP login). */
export function kunciOtpPassword(noWa: string): string {
  return `password:${waInternasional(noWa)}`;
}

/**
 * Toko aktif berdasarkan nomor WA terdaftar, atau null. Inilah pagar
 * "penjual harus didaftarkan admin dulu": nomor yang tidak ada di tabel
 * toko tidak pernah bisa login, bermodal OTP/password sekalipun.
 * `kolom` menentukan kolom tambahan yang ikut dibaca.
 */
export async function tokoAktifDariWa(
  noWa: string,
  kolom = "id, nama_toko, status"
): Promise<Record<string, unknown> | null> {
  const { utama, alt } = formatWa(noWa);
  if (!utama) return null;
  const { data, error } = await getSupabaseAdmin().from("toko")
    .select(kolom).or(`no_wa.eq.${utama},no_wa.eq.${alt}`).limit(1);
  if (error) throw error;
  const toko = (data?.[0] ?? null) as unknown as Record<string, unknown> | null;
  if (!toko || toko.status !== "aktif") return null;
  return toko;
}

/** true bila galat query disebabkan kolom belum ada (SQL belum dijalankan). */
export function kolomBelumAdaSeller(error: unknown): boolean {
  const e = error as { code?: string; message?: string } | null;
  return e?.code === "42703" || e?.code === "PGRST204" ||
    /column .* does not exist|Could not find the .* column/i.test(e?.message ?? "");
}
