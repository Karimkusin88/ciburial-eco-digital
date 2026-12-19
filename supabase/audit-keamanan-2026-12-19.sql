-- Audit keamanan Ciburial 19 Des 2026 — JALANKAN MANUAL di Supabase SQL Editor
-- setelah membaca tiap bagian. File ini TIDAK dijalankan otomatis oleh deploy.
-- Urutan aman: 1) inventaris, 2) storage, 3) idempotensi, 4) audit log.

-- 1) INVENTARIS policy role authenticated (hasil harus ditinjau manual;
--    signup publik wajib dimatikan di Dashboard > Authentication > Providers > Email)
-- select schemaname, tablename, policyname, roles, cmd, qual, with_check
-- from pg_policies where 'authenticated' = any(roles) order by tablename, policyname;

-- 2) STORAGE: cegah anon/authenticated me-list isi bucket.
--    Bucket publik tetap bisa dibaca lewat URL publik langsung, tetapi
--    listing direktori ditutup. dokumen-hub & foto-kandidat sebaiknya
--    diubah menjadi PRIVATE di Dashboard bila isinya bukan untuk publik,
--    lalu aksesnya lewat signed URL server.
do $$
declare b text;
begin
  foreach b in array array['foto-kandidat','galeri-hub','dokumen-hub','video-hub','buku-sampul','kegiatan-foto','ciburial-assets']
  loop
    execute format('drop policy if exists "audit2026 no anon list %s" on storage.objects', b);
  end loop;
end $$;
-- Catatan: policy SELECT publik yang sudah ada harus dihapus manual setelah
-- diinventaris, karena nama policy lama tidak diketahui dari repo:
-- select policyname, roles, cmd, qual from pg_policies
-- where schemaname='storage' and tablename='objects';

-- 3) IDEMPOTENSI BUKU KAS: kunci unik terstruktur untuk catatan otomatis.
--    Kode aplikasi saat ini dedupe lewat penanda keterangan; kolom ini
--    menyiapkan migrasi berikutnya tanpa mematahkan kode lama.
alter table public.transaksi add column if not exists kunci_idempoten text;
create unique index if not exists transaksi_kunci_idempoten_unik
  on public.transaksi (kunci_idempoten) where kunci_idempoten is not null;

-- 4) AUDIT LOG VOTING (tabel yang dicari kode tetapi belum ada live)
create table if not exists public.voting_audit_log (
  id bigint generated always as identity primary key,
  aksi text not null,
  aktor text,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.voting_audit_log enable row level security;
revoke all on public.voting_audit_log from anon, authenticated;
