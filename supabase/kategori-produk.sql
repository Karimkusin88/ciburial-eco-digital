-- Normalisasi kategori produk Marketplace Ciburial.
-- Tag bebas lama ("makanan", "Makanan", "Food & Beverage", "eco",
-- kosong) disatukan ke daftar baku lib/kategori-produk.ts.
-- Idempoten: aman dijalankan berulang.

update public.produk
set tag = case
  when lower(trim(coalesce(tag, ''))) in
    ('makanan', 'minuman', 'makanan & minuman', 'makanan dan minuman',
     'food & beverage', 'food and beverage', 'food beverage', 'kuliner')
    then 'makanan-minuman'
  when lower(trim(coalesce(tag, ''))) in
    ('hasil bumi', 'pertanian', 'sayur', 'sayuran', 'buah', 'beras', 'kebun', 'tani')
    then 'hasil-bumi'
  when lower(trim(coalesce(tag, ''))) in
    ('tanaman hias', 'tanaman', 'bunga', 'anggrek')
    then 'tanaman-hias'
  when lower(trim(coalesce(tag, ''))) in
    ('kerajinan', 'kerajinan tangan', 'anyaman', 'handmade', 'bambu', 'kayu')
    then 'kerajinan'
  when lower(trim(coalesce(tag, ''))) in
    ('eco', 'ramah lingkungan', 'organik', 'alami', 'herbal')
    then 'eco'
  when lower(trim(coalesce(tag, ''))) in
    ('hampers', 'hamper', 'paket hadiah', 'hadiah')
    then 'hampers'
  when lower(trim(coalesce(tag, ''))) in
    ('fashion', 'pakaian', 'baju', 'hijab', 'sepatu', 'tas')
    then 'fashion'
  when lower(trim(coalesce(tag, ''))) in
    ('elektronik', 'gadget', 'hp', 'lampu', 'listrik')
    then 'elektronik'
  when lower(trim(coalesce(tag, ''))) in
    ('jasa', 'layanan', 'servis', 'service')
    then 'jasa'
  when trim(coalesce(tag, '')) = '' and lower(nama) like '%hamper%'
    then 'hampers'
  when trim(coalesce(tag, '')) = '' and
    (lower(nama) like '%anggrek%' or lower(nama) like '%tanaman%')
    then 'tanaman-hias'
  when trim(coalesce(tag, '')) = '' and
    (lower(nama) like '%keranjang%' or lower(nama) like '%anyaman%')
    then 'kerajinan'
  when lower(trim(coalesce(tag, ''))) in
    ('makanan-minuman', 'hasil-bumi', 'tanaman-hias', 'kerajinan',
     'eco', 'hampers', 'fashion', 'elektronik', 'jasa', 'lainnya')
    then lower(trim(tag))
  else 'lainnya'
end;
