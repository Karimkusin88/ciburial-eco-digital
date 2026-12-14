-- VOTING ATOMIK — jalankan SEKALI di Supabase Dashboard > SQL Editor.
-- Kode API toleran sebelum file ini dijalankan (fallback kondisional),
-- tetapi increment suara dan hapus agenda baru benar-benar atomik
-- setelah RPC di bawah ada.
--
-- Catatan: pembuatan unique index akan GAGAL bila sudah ada baris ganda
-- lama di vote_record (voting_id, ip_address). Bersihkan duplikatnya
-- dulu, lalu jalankan ulang file ini.

create unique index if not exists vote_record_satu_suara
  on vote_record (voting_id, ip_address);

-- Penanda sudah-memilih + increment hitungan dalam SATU transaksi.
-- Mengembalikan: 'ok' | 'sudah' | 'agenda_tidak_aktif' | 'pilihan_salah'.
-- vote_record tidak pernah menyimpan pilihan; pilihan_voting tidak
-- pernah menyimpan identitas pemilih.
create or replace function tambah_suara_voting(
  p_voting_id uuid,
  p_pilihan_id uuid,
  p_pemilih_id text,
  p_kk_id uuid
) returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_tgl_mulai text;
  v_tgl_selesai text;
  v_hari_ini date := (now() at time zone 'Asia/Jakarta')::date;
  v_tercatat integer;
begin
  select status, tgl_mulai::text, tgl_selesai::text
    into v_status, v_tgl_mulai, v_tgl_selesai
    from voting where id = p_voting_id
    for update;
  if not found or v_status <> 'aktif'
     or (v_tgl_mulai is not null and v_hari_ini::text < left(v_tgl_mulai, 10))
     or (v_tgl_selesai is not null and v_hari_ini::text > left(v_tgl_selesai, 10)) then
    return 'agenda_tidak_aktif';
  end if;

  if not exists (
    select 1 from pilihan_voting
    where id = p_pilihan_id and voting_id = p_voting_id
  ) then
    return 'pilihan_salah';
  end if;

  insert into vote_record (voting_id, kk_id, ip_address)
  values (p_voting_id, p_kk_id, p_pemilih_id)
  on conflict (voting_id, ip_address) do nothing;
  get diagnostics v_tercatat = row_count;
  if v_tercatat = 0 then
    return 'sudah';
  end if;

  update pilihan_voting
     set jumlah_vote = coalesce(jumlah_vote, 0) + 1
   where id = p_pilihan_id and voting_id = p_voting_id;

  return 'ok';
end;
$$;

revoke all on function tambah_suara_voting(uuid, uuid, text, uuid) from public, anon, authenticated;
grant execute on function tambah_suara_voting(uuid, uuid, text, uuid) to service_role;

-- Hapus agenda + seluruh anaknya dalam satu transaksi (aman FK).
create or replace function hapus_agenda_voting(p_voting_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if to_regclass('public.suara_voting') is not null then
    execute 'delete from suara_voting where voting_id = $1' using p_voting_id;
  end if;
  delete from vote_record where voting_id = p_voting_id;
  delete from pilihan_voting where voting_id = p_voting_id;
  delete from voting where id = p_voting_id;
end;
$$;

revoke all on function hapus_agenda_voting(uuid) from public, anon, authenticated;
grant execute on function hapus_agenda_voting(uuid) to service_role;
