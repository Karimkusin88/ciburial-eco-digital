// Sponsor dashboard utama (arahan Ubay 17 Des 2026).
// GET publik: daftar sponsor aktif dari tabel `sponsor`; sebelum SQL
// supabase/sponsor.sql jalan atau tabel kosong, bawaan IYS Works.
// POST admin (sesi admin + service role): tambah/ubah/hapus sponsor
// berikutnya dari /admin/sponsor.
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import {
    ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
    sesiBoleh,
} from "@/lib/admin-auth";
import { catatAuditAdmin } from "@/lib/admin-audit";

const BAWAAN = [{
    id: "bawaan-iys-works",
    nama: "IYS Works",
    perusahaan: "PT Intikarya Yasa Sejahtera",
    logo_url: "/sponsor-iys-works.png",
    tautan: "https://www.iys.works",
    urutan: 1,
    aktif: true,
}];

const teks = (v: unknown, maks: number) =>
    typeof v === "string" ? v.trim().slice(0, maks) : "";

function tabelBelumAda(error: { message?: string } | null): boolean {
    return !!error && /sponsor|PGRST205|does not exist|schema cache/i.test(error.message ?? "");
}

async function ambilSponsor(semua: boolean) {
    if (!isServiceRoleReady()) return { sponsor: BAWAAN, tabel_siap: false };
    const db = getSupabaseAdmin();
    let q = db.from("sponsor")
        .select("id, nama, perusahaan, logo_url, tautan, urutan, aktif")
        .order("urutan", { ascending: true })
        .order("created_at", { ascending: true });
    if (!semua) q = q.eq("aktif", true);
    const { data, error } = await q;
    if (error) {
        if (tabelBelumAda(error)) return { sponsor: BAWAAN, tabel_siap: false };
        throw error;
    }
    return {
        sponsor: data && data.length > 0 ? data : (semua ? [] : BAWAAN),
        tabel_siap: true,
    };
}

export async function GET(req: NextRequest) {
    // ?semua=1 hanya untuk admin (termasuk yang nonaktif).
    if (req.nextUrl.searchParams.get("semua") === "1") {
        const sesi = await resolveAdminSession(
            req.cookies.get(ADMIN_COOKIE)?.value,
            req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
        );
        if (!sesi) return NextResponse.json({ ok: false, error: "Sesi admin diperlukan." }, { status: 401 });
        if (!sesiBoleh(sesi, ["konten"]))
            return NextResponse.json({ ok: false, error: "Sponsor adalah tugas Konten." }, { status: 403 });
        try {
            const hasil = await ambilSponsor(true);
            const res = NextResponse.json({ ok: true, ...hasil });
            if (sesi.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
            return res;
        } catch {
            return NextResponse.json({ ok: false, error: "Data sponsor gagal dimuat." }, { status: 500 });
        }
    }
    try {
        const hasil = await ambilSponsor(false);
        return NextResponse.json(
            { ok: true, sponsor: hasil.sponsor },
            { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } }
        );
    } catch {
        return NextResponse.json({ ok: true, sponsor: BAWAAN });
    }
}

export async function POST(req: NextRequest) {
    const sesi = await resolveAdminSession(
        req.cookies.get(ADMIN_COOKIE)?.value,
        req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
    );
    const balas = (body: Record<string, unknown>, status = 200) => {
        const res = NextResponse.json(body, { status });
        if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
        return res;
    };
    if (!sesi) return balas({ ok: false, error: "Sesi admin diperlukan." }, 401);
    if (!sesiBoleh(sesi, ["konten"])) return balas({ ok: false, error: "Sponsor adalah tugas Konten." }, 403);
    if (!isServiceRoleReady()) return balas({ ok: false, error: "Server belum siap." }, 503);

    const body = await req.json().catch(() => ({}));
    const aksi = teks(body.aksi, 20);
    const db = getSupabaseAdmin();

    const baris = {
        nama: teks(body.nama, 80),
        perusahaan: teks(body.perusahaan, 120),
        logo_url: teks(body.logo_url, 500),
        tautan: teks(body.tautan, 500),
        urutan: Number.isFinite(Number(body.urutan)) ? Math.trunc(Number(body.urutan)) : 1,
        aktif: body.aktif !== false,
    };
    if (aksi !== "hapus") {
        if (!baris.nama) return balas({ ok: false, error: "Nama sponsor wajib diisi." }, 400);
        if (!baris.logo_url) return balas({ ok: false, error: "Logo sponsor wajib diisi (URL gambar)." }, 400);
        if (baris.tautan && !/^https:\/\//i.test(baris.tautan)) {
            return balas({ ok: false, error: "Tautan sponsor harus diawali https://." }, 400);
        }
        if (!/^(\/(?!\/)|https:\/\/)/i.test(baris.logo_url)) {
            return balas({ ok: false, error: "Logo harus URL https:// atau berkas situs (/...)." }, 400);
        }
    }

    let error: { message?: string } | null = null;
    if (aksi === "tambah") {
        ({ error } = await db.from("sponsor").insert(baris));
    } else if (aksi === "ubah") {
        const id = teks(body.id, 64);
        if (!id) return balas({ ok: false, error: "Sponsor yang diubah tidak ditemukan." }, 400);
        ({ error } = await db.from("sponsor").update(baris).eq("id", id));
    } else if (aksi === "hapus") {
        const id = teks(body.id, 64);
        if (!id) return balas({ ok: false, error: "Sponsor yang dihapus tidak ditemukan." }, 400);
        ({ error } = await db.from("sponsor").delete().eq("id", id));
    } else {
        return balas({ ok: false, error: "Aksi tidak dikenal." }, 400);
    }

    if (!error) catatAuditAdmin({ email: sesi.email, peran: sesi.peran, aksi: `sponsor:${aksi}` });
    if (error) {
        if (tabelBelumAda(error)) {
            return balas({
                ok: false,
                error: "Tabel sponsor belum ada. Jalankan supabase/sponsor.sql sekali di Supabase SQL Editor, lalu coba lagi.",
            }, 409);
        }
        return balas({ ok: false, error: "Sponsor gagal disimpan. Coba lagi." }, 500);
    }
    return balas({ ok: true, msg: "Sponsor tersimpan." });
}
