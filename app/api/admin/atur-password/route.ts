import { NextRequest, NextResponse } from "next/server";
import { peranAdmin } from "@/lib/admin-auth";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, readJson } from "@/lib/api-guard";

// Atur password admin dari undangan/pemulihan Supabase Auth.
// Syarat berlapis:
//  1. Klien wajib mengirim type tautan "invite" atau "recovery"
//     (dari hash URL undangan Supabase).
//  2. Klaim JWT diperiksa: belum kedaluwarsa, role authenticated, dan
//     bila klaim amr (cara masuk) ada, token hasil login biasa
//     (amr memuat "password"/"oauth") ditolak — yang diterima hanya
//     sesi dari tautan undangan/pemulihan/OTP email.
//  3. Token diverifikasi server (auth.getUser), email wajib punya peran admin
//     (ADMIN_EMAILS/ADMIN_ROLES), password diganti via service role.
// Batasnya: token undangan dan token login biasa sama-sama JWT
// "authenticated" dari Supabase; tidak ada klaim resmi "ini token
// undangan". Lapisan di atas membedakan sejauh yang bisa dibedakan —
// pemegang access token admin yang masih hidup pada dasarnya sudah
// masuk sebagai admin, jadi pagar utamanya tetap umur token pendek,
// daftar peran admin, dan rate limit di sini. Token tidak disimpan.

const TYPE_DITERIMA = new Set(["invite", "recovery"]);
const AMR_LOGIN_BIASA = new Set(["password", "oauth"]);

function klaimJwt(token: string): Record<string, unknown> | null {
  const bagian = token.split(".");
  if (bagian.length !== 3) return null;
  try {
    const json = Buffer.from(
      bagian[1].replace(/-/g, "+").replace(/_/g, "/"), "base64"
    ).toString("utf8");
    const klaim = JSON.parse(json);
    return klaim && typeof klaim === "object" ? klaim : null;
  } catch {
    return null;
  }
}

/** true bila token tampak sesi tautan undangan/pemulihan, bukan login biasa. */
function tokenTautan(token: string): boolean {
  const klaim = klaimJwt(token);
  if (!klaim) return false;
  const exp = typeof klaim.exp === "number" ? klaim.exp : 0;
  if (!exp || exp * 1000 < Date.now()) return false;
  if (klaim.role !== undefined && klaim.role !== "authenticated") return false;
  const amr = Array.isArray(klaim.amr) ? klaim.amr : null;
  if (amr && amr.length > 0) {
    const cara = amr
      .map((a) => (a && typeof a === "object" ? String((a as { method?: unknown }).method ?? "") : ""))
      .filter(Boolean);
    if (cara.some((c) => AMR_LOGIN_BIASA.has(c))) return false;
  }
  return true;
}

export async function POST(req: NextRequest) {
  if (rateLimited(req, "admin-atur-password", 8, 5 * 60_000)) return tooMany();
  const body = await readJson(req);
  const token = typeof body?.access_token === "string" ? body.access_token : "";
  const type = typeof body?.type === "string" ? body.type : "";
  const password = typeof body?.password === "string" ? body.password : "";

  const tokenTidakValid = () => NextResponse.json(
    { ok: false, error: "Tautan undangan tidak valid atau sudah kedaluwarsa. Minta undangan baru." },
    { status: 401 });

  if (!token || !TYPE_DITERIMA.has(type) || !tokenTautan(token)) return tokenTidakValid();
  if (password.length < 8) return NextResponse.json(
    { ok: false, error: "Password minimal 8 karakter." }, { status: 400 });
  if (password.length > 200) return NextResponse.json(
    { ok: false, error: "Password kepanjangan (maksimal 200 karakter)." }, { status: 400 });
  if (!isServiceRoleReady()) return NextResponse.json(
    { ok: false, error: "Layanan belum dikonfigurasi. Coba lagi nanti." }, { status: 503 });

  const admin = getSupabaseAdmin();
  const { data, error } = await admin.auth.getUser(token);
  const user = data?.user;
  const email = user?.email?.toLowerCase();
  if (error || !user || !email || !peranAdmin(email).length) return tokenTidakValid();

  const { error: updateError } = await admin.auth.admin.updateUserById(user.id, { password });
  if (updateError) return NextResponse.json(
    { ok: false, error: "Gagal mengatur password. Coba lagi, atau minta undangan baru." },
    { status: 502 });

  return NextResponse.json({ ok: true });
}
