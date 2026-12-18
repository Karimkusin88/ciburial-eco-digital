# PayPal Checkout Donasi Ciburial — Panduan Aktivasi

Kode sudah siap. Tombol PayPal di bagian donasi beranda dan Proposal
baru aktif sesudah kredensial di bawah diisi. Selama belum diisi, form
menampilkan handle manual `@ciburialecodigital` sebagai cadangan.

**Jangan kirim Client Secret lewat chat.** Isi langsung di Vercel.

## Langkah Ubay (sekali saja, ±10 menit)

1. Buka https://developer.paypal.com lalu **Log in to Dashboard**
   dengan akun PayPal kampung.
2. Menu **Apps & Credentials**, pastikan toggle di **Live** (bukan
   Sandbox).
3. **Create App**, nama: `Ciburial Eco Digital`, tipe **Merchant**
   (bila diminta). Buat aplikasinya.
   - Bila PayPal meminta akun bisnis / verifikasi tambahan, selesaikan
     dulu di akun PayPal-nya; tanpa itu aplikasi Live tidak bisa dibuat.
4. Di halaman aplikasi itu terlihat **Client ID** dan **Secret**
   (klik Show). Dua nilai ini yang dipakai situs.
5. Masih di aplikasi yang sama, bagian **Webhooks** → **Add Webhook**:
   - URL: `https://www.ciburial.my.id/api/paypal/webhook (setelah migrasi domain aktif: https://www.ciburial.org/api/paypal/webhook)`
   - Event yang dicentang:
     - `PAYMENT.CAPTURE.COMPLETED`
     - `PAYMENT.CAPTURE.REFUNDED`
     - `PAYMENT.CAPTURE.REVERSED`
   - Simpan, lalu catat **Webhook ID** yang ditampilkan.
6. Buka Vercel → proyek **ciburial-eco-digital** → Settings →
   Environment Variables (Production), isi:
   - `PAYPAL_CLIENT_ID` = Client ID dari langkah 4
   - `PAYPAL_CLIENT_SECRET` = Secret dari langkah 4
   - `PAYPAL_WEBHOOK_ID` = Webhook ID dari langkah 5
   - `PAYPAL_ENV` = `live`
7. Redeploy proyek di Vercel (Deployments → titik tiga → Redeploy),
   atau bilang ke asisten "env PayPal sudah diisi" untuk push + cek.

## Cara kerja sesudah aktif

- Donatur isi nama + nominal US$ (minimal US$1), klik tombol PayPal,
  bayar di popup resmi PayPal. Tidak ada salin alamat manual.
- Server membuat order, capture sesudah disetujui, dan mencatat ke
  buku kas Transparansi. Webhook adalah cadangan bila browser donatur
  tertutup di tengah jalan; pencatatan dedupe per capture, tidak dobel.
- Saldo masuk tetap **dolar** di PayPal. Di Transparansi tercatat
  nilai **rupiah perkiraan**: bersih sesudah fee PayPal dikonversi kurs
  referensi USD/IDR saat transaksi, dan keterangan publiknya menyebut
  nilai dolar asli + kursnya.
- Penarikan ke bank dan kurs final saat tarik adalah urusan pemilik
  akun PayPal; selisih kurs tidak mengubah catatan perkiraan yang
  sudah masuk, kecuali dirapikan manual di admin bila perlu.
- Refund/reversal PayPal otomatis membalik catatan masuknya dengan
  baris keluar sejumlah yang sama.
