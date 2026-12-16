// GET /api/voting/publik — agenda + pilihan e-voting lewat server.
// Tabel voting/pilihan_voting tidak lagi bisa dibaca anon (RLS audit
// 16 Des 2026). Yang dikirim hanya agenda aktif/tutup, teks pilihan,
// dan jumlah suara agregat (yang memang tampil di papan hasil).
// Identitas pemilih dan isi suara per orang tidak pernah keluar;
// pemberian suara tetap lewat /api/voting/suara.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { rateLimited, tooMany, serverError } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  if (rateLimited(req, "voting-publik", 240)) return tooMany();
  if (!isServiceRoleReady()) return serverError();
  try {
    const db = getSupabaseAdmin();
    const { data: votings, error } = await db
      .from("voting")
      .select("id, judul, deskripsi, tgl_mulai, tgl_selesai, status")
      .in("status", ["aktif", "tutup"])
      .order("created_at", { ascending: false });
    if (error) return serverError();
    const daftar = votings ?? [];
    const pilihan: Record<string, unknown[]> = {};
    if (daftar.length) {
      const { data: rows, error: errP } = await db
        .from("pilihan_voting")
        .select("id, voting_id, teks, jumlah_vote")
        .in("voting_id", daftar.map((v: { id: string }) => v.id));
      if (errP) return serverError();
      for (const r of rows ?? []) {
        (pilihan[r.voting_id] ??= []).push(r);
      }
    }
    return NextResponse.json({ ok: true, votings: daftar, pilihan });
  } catch {
    return serverError();
  }
}
