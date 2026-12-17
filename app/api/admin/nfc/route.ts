// POST   /api/admin/nfc { target: "keluarga"|"anggota"|"toko", id, nfc_id }
// DELETE /api/admin/nfc { target, id }  (lepas kartu dari baris itu)
//
// Satu-satunya jalur admin menulis ID kartu NFC. Server menyimpan HANYA
// hash SHA-256 (lib/nfc-hash.ts, sama dengan pencarian warga-server) dan
// mengosongkan kolom polos, supaya UID kartu tidak lagi tersimpan polos
// dan tidak pernah dikirim balik ke browser. Sesi admin wajib (cookie
// httpOnly diverifikasi server; refresh diam-diam ditulis balik).
//
// UI admin warga/toko memanggil endpoint ini setelah baris tersimpan:
//   fetch("/api/admin/nfc", { method: "POST", headers: {"Content-Type":"application/json"},
//     body: JSON.stringify({ target: "anggota", id: anggotaId, nfc_id: uidHasilScan }) })
// target "keluarga" untuk kartu KK, "anggota" untuk kartu anggota_kk,
// "toko" untuk kartu seller. Bila kolom hash belum ada (supabase/hash-nfc.sql
// belum dijalankan), balasan ok:false kode "hash_belum_ada" dan TIDAK ada
// yang ditulis — jalankan SQL itu dulu, jangan kembali menulis polos.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseNfcId, parseUuid, readJson } from "@/lib/api-guard";
import { hashNfcId, varianNfcLama } from "@/lib/nfc-hash";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { catatAuditAdmin } from "@/lib/admin-audit";

type Target = "keluarga" | "anggota" | "toko";
const TABEL: Record<Target, { tabel: string; kolomHash: string; kolomPolos: string; label: string }> = {
  keluarga: { tabel: "keluarga", kolomHash: "nfc_id_hash", kolomPolos: "nfc_id", label: "kartu KK" },
  anggota: { tabel: "anggota_kk", kolomHash: "nfc_id_hash", kolomPolos: "nfc_id", label: "kartu anggota" },
  toko: { tabel: "toko", kolomHash: "nfc_uid_hash", kolomPolos: "nfc_uid", label: "kartu toko" },
};

function parseTarget(v: unknown): Target | null {
  return v === "keluarga" || v === "anggota" || v === "toko" ? v : null;
}

/** Kolom hash belum ada di skema (SQL migrasi belum dijalankan). */
function kolomHashBelumAda(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === "42703" || error.code === "PGRST204" ||
    /nfc_(id|uid)_hash/.test(error.message ?? "");
}

async function sesiAdmin(req: NextRequest) {
  return resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
}

function pembalas(sesi: Awaited<ReturnType<typeof sesiAdmin>>) {
  return (body: Record<string, unknown>, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
}

export async function POST(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  const balas = pembalas(sesi);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const target = parseTarget(body?.target);
  const id = parseUuid(body?.id);
  const nfcId = parseNfcId(body?.nfc_id);
  if (!target || !id) return balas({ ok: false, error: "Target kartu tidak valid." }, 400);
  if (!sesiBoleh(sesi, target === "toko" ? ["marketplace"] : ["layanan"]))
    return balas({ ok: false, error: "Kartu ini di luar portal Anda." }, 403);
  if (!nfcId) return balas({ ok: false, error: "ID kartu NFC tidak valid." }, 400);

  const db = getSupabaseAdmin();
  const hash = hashNfcId(nfcId);
  const varian = varianNfcLama(nfcId);

  try {
    // Kartu yang sama tidak boleh menempel di dua baris (termasuk lintas
    // tabel: kartu KK vs anggota vs toko) — cocokkan hash dan sisa polos.
    for (const [nama, cfg] of Object.entries(TABEL) as [Target, (typeof TABEL)[Target]][]) {
      const viaHash = await db.from(cfg.tabel).select("id").eq(cfg.kolomHash, hash).limit(2);
      if (viaHash.error && kolomHashBelumAda(viaHash.error)) {
        return balas({
          ok: false, kode: "hash_belum_ada",
          error: "Kolom hash NFC belum ada di database. Jalankan supabase/hash-nfc.sql dulu; kartu tidak ditulis dalam bentuk polos.",
        }, 503);
      }
      const pemilikHash = (viaHash.data ?? []).filter((r: any) => !(nama === target && r.id === id));
      if (pemilikHash.length > 0) {
        return balas({ ok: false, kode: "kartu_sudah_dipakai", error: `Kartu ini sudah terdaftar sebagai ${cfg.label} lain.` }, 409);
      }
      const viaPolos = await db.from(cfg.tabel).select("id").in(cfg.kolomPolos, varian).limit(2);
      const pemilikPolos = (viaPolos.data ?? []).filter((r: any) => !(nama === target && r.id === id));
      if (pemilikPolos.length > 0) {
        return balas({ ok: false, kode: "kartu_sudah_dipakai", error: `Kartu ini sudah terdaftar sebagai ${cfg.label} lain.` }, 409);
      }
    }

    const cfg = TABEL[target];
    const { data: terupdate, error } = await db
      .from(cfg.tabel)
      .update({ [cfg.kolomHash]: hash, [cfg.kolomPolos]: null })
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      if (kolomHashBelumAda(error)) {
        return balas({
          ok: false, kode: "hash_belum_ada",
          error: "Kolom hash NFC belum ada di database. Jalankan supabase/hash-nfc.sql dulu; kartu tidak ditulis dalam bentuk polos.",
        }, 503);
      }
      if (error.code === "23505") {
        return balas({ ok: false, kode: "kartu_sudah_dipakai", error: "Kartu ini sudah terdaftar di baris lain." }, 409);
      }
      return balas({ ok: false, error: "Gagal menyimpan kartu. Coba lagi." }, 503);
    }
    if (!terupdate) return balas({ ok: false, error: "Baris tujuan tidak ditemukan." }, 404);
    catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: "nfc:pasang", target });
    return balas({ ok: true, msg: `Kartu ${cfg.label} tersimpan (hash saja, UID polos dikosongkan).` });
  } catch {
    return balas({ ok: false, error: "Gagal menyimpan kartu. Coba lagi." }, 503);
  }
}

export async function DELETE(req: NextRequest) {
  const sesi = await sesiAdmin(req);
  const balas = pembalas(sesi);
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = await readJson(req);
  const target = parseTarget(body?.target);
  const id = parseUuid(body?.id);
  if (!target || !id) return balas({ ok: false, error: "Target kartu tidak valid." }, 400);
  if (!sesiBoleh(sesi, target === "toko" ? ["marketplace"] : ["layanan"]))
    return balas({ ok: false, error: "Kartu ini di luar portal Anda." }, 403);

  const cfg = TABEL[target];
  try {
    const db = getSupabaseAdmin();
    let hasil = await db.from(cfg.tabel)
      .update({ [cfg.kolomHash]: null, [cfg.kolomPolos]: null })
      .eq("id", id).select("id").maybeSingle();
    if (hasil.error && kolomHashBelumAda(hasil.error)) {
      // Skema lama: cukup kosongkan kolom polosnya.
      hasil = await db.from(cfg.tabel)
        .update({ [cfg.kolomPolos]: null })
        .eq("id", id).select("id").maybeSingle();
    }
    if (hasil.error) return balas({ ok: false, error: "Gagal melepas kartu. Coba lagi." }, 503);
    if (!hasil.data) return balas({ ok: false, error: "Baris tujuan tidak ditemukan." }, 404);
    catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: "nfc:lepas", target });
    return balas({ ok: true, msg: `Kartu ${cfg.label} dilepas.` });
  } catch {
    return balas({ ok: false, error: "Gagal melepas kartu. Coba lagi." }, 503);
  }
}
