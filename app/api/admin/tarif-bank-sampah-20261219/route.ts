// Route migrasi sekali jalan (19 Des 2026): menerapkan tarif final
// Bank Sampah keputusan Ubay ke tabel jenis_sampah. Tidak menerima
// input tarif dari pemanggil, tidak menyentuh saldo/setoran lama,
// dan dilindungi hash token sekali pakai. Route ini dihapus setelah
// tarif terverifikasi live.
import { createHash, timingSafeEqual } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { catatAuditAdmin } from "@/lib/admin-audit";

const HASH_TOKEN =
  "9d1cb384266f3077dabf36715b141eb99a60ac379322f56bab26f8cf29a2749c";

const TARIF_FINAL = [
  { nama: "Elektronik", poin_per_kg: 14, aktif: true },
  { nama: "Besi/Baja", poin_per_kg: 8, aktif: true },
  { nama: "Kaleng", poin_per_kg: 6, aktif: true },
  { nama: "Botol Plastik", poin_per_kg: 4, aktif: true },
  { nama: "Kantong Plastik", poin_per_kg: 1, aktif: true },
  { nama: "Kardus", poin_per_kg: 3, aktif: true },
  { nama: "Kertas Campur", poin_per_kg: 2, aktif: true },
  // Tarif lama dipertahankan di barisnya; statusnya saja dimatikan.
  { nama: "Sampah Organik", poin_per_kg: null, aktif: false },
] as const;

function tokenSah(req: NextRequest): boolean {
  const token = req.headers.get("x-migrasi-token") ?? "";
  const hash = createHash("sha256").update(token).digest();
  const patokan = Buffer.from(HASH_TOKEN, "hex");
  return hash.length === patokan.length && timingSafeEqual(hash, patokan);
}

export async function POST(req: NextRequest) {
  if (!tokenSah(req)) {
    return NextResponse.json({ ok: false, error: "Tidak diizinkan." }, { status: 403 });
  }
  if (!isServiceRoleReady()) {
    return NextResponse.json({ ok: false, error: "Server belum siap." }, { status: 500 });
  }

  const db = getSupabaseAdmin();
  const sebelumRes = await db
    .from("jenis_sampah")
    .select("id, nama, kategori, poin_per_kg, aktif")
    .order("nama");
  if (sebelumRes.error) {
    return NextResponse.json({ ok: false, error: "Gagal membaca jenis sampah." }, { status: 500 });
  }
  const sebelum = sebelumRes.data ?? [];

  for (const tarif of TARIF_FINAL) {
    const baris = sebelum.filter((j: any) => j.nama === tarif.nama);
    if (baris.length !== 1) {
      return NextResponse.json(
        { ok: false, error: `Jenis ${tarif.nama} ditemukan ${baris.length} baris.` },
        { status: 409 }
      );
    }
  }

  const hasil: any[] = [];
  for (const tarif of TARIF_FINAL) {
    const payload: Record<string, unknown> = { aktif: tarif.aktif };
    if (tarif.poin_per_kg !== null) payload.poin_per_kg = tarif.poin_per_kg;
    const { data, error } = await db
      .from("jenis_sampah")
      .update(payload)
      .eq("nama", tarif.nama)
      .select("nama, kategori, poin_per_kg, aktif")
      .single();
    if (error || !data) {
      return NextResponse.json(
        { ok: false, error: `Gagal memperbarui ${tarif.nama}.`, hasil },
        { status: 500 }
      );
    }
    hasil.push(data);
  }

  const setorRes = await db.from("setor_sampah").select("berat_kg").limit(10000);
  if (setorRes.error) {
    return NextResponse.json({ ok: false, error: "Tarif tersimpan, agregat gagal dibaca.", hasil }, { status: 500 });
  }
  const setor = setorRes.data ?? [];
  const totKg = setor.reduce((s: number, x: any) => s + (Number(x.berat_kg) || 0), 0);

  catatAuditAdmin({
    email: "migrasi-tariff-bank-sampah",
    peran: ["utama"],
    aksi: "tarif_bank_sampah_final_20261219",
    target: "jenis_sampah:8",
  });

  return NextResponse.json({
    ok: true,
    sebelum,
    sesudah: hasil,
    totKg,
    jumlahSetoran: setor.length,
  });
}
