// lib/admin-audit.ts — HANYA server. Jejak mutasi admin penting.
//
// Belum ada tabel audit umum yang terverifikasi di database, jadi jejak
// ditulis sebagai log server terstruktur (terlihat di log Vercel) TANPA
// isi data warga/secret: hanya email, peran, aksi, target, waktu.
// Audit khusus yang sudah ada tetap jalan di tempatnya: zakat_audit,
// voting_audit_log/metadata agenda, siaran_darurat_log, riwayat poin.
import type { AdminRole } from "@/lib/admin-portal";

if (typeof window !== "undefined") throw new Error("admin-audit hanya server.");

export function catatAuditAdmin(input: {
  email: string;
  peran: readonly AdminRole[];
  aksi: string;
  target?: string;
}): void {
  try {
    console.info(
      "[audit-admin]",
      JSON.stringify({
        waktu: new Date().toISOString(),
        email: input.email,
        peran: [...input.peran],
        aksi: input.aksi.slice(0, 120),
        target: input.target?.slice(0, 160),
      })
    );
  } catch {
    // Log gagal tidak boleh menggagalkan pekerjaan operator.
  }
}
