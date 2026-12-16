// lib/data-publik.ts — ambil tabel publik Supabase lewat REST langsung,
// tanpa client @supabase/supabase-js. Client penuh (±56KB gzip) hanya
// dimuat halaman yang benar-benar membutuhkannya (marketplace, admin,
// seller), bukan muatan awal beranda. Kunci anon + RLS tetap sama:
// hanya tabel ber-policy SELECT publik yang bisa terbaca.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const dataPublikSiap = () => Boolean(url && key);

export async function ambilTabelPublik<T = Record<string, unknown>>(
  tabel: string,
  query: string,
): Promise<{ data: T[] | null; error: boolean }> {
  if (!dataPublikSiap()) return { data: null, error: true };
  try {
    const r = await fetch(`${url}/rest/v1/${tabel}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!r.ok) return { data: null, error: true };
    const j = await r.json().catch(() => null);
    return Array.isArray(j) ? { data: j as T[], error: false } : { data: null, error: true };
  } catch {
    return { data: null, error: true };
  }
}
