-- TAHAP 2 — pagar keras satu orang satu suara.
-- Jalankan SEKALI di Supabase Dashboard > SQL Editor (belum dijalankan).
-- Tanpa index ini, penolakan suara ganda hanya mengandalkan cek di API
-- (balapan dua permintaan bersamaan masih bisa lolos).
-- Catatan: bila sudah ada baris ganda lama, index akan gagal dibuat;
-- bersihkan duplikat (voting_id, ip_address) dulu sebelum menjalankan.

create unique index if not exists vote_record_satu_suara
  on vote_record (voting_id, ip_address);

-- Opsional tapi disarankan: penanda sudah-memilih tidak perlu kk_id.
-- Biarkan kolomnya, API mengisinya demi kompatibilitas skema lama;
-- yang penting vote_record tidak pernah menyimpan pilihan pemilih.
