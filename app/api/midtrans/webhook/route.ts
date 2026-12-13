import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseAdmin, isServiceRoleReady } from '@/lib/supabase-server';

// Webhook Midtrans: verifikasi signature, lalu catat pembayaran lunas ke
// tabel transaksi lewat service role (bukan anon) agar tetap jalan setelah
// RLS dikunci. Batas: program donasi hanya terbaca bila pengirim pembayaran
// menyertakannya di custom_field1/2/3, metadata, atau nama item; halaman
// pembayaran saat ini belum tentu mengisinya, jadi label program bisa kosong.
export async function POST(req: Request) {
  try {
    const data = await req.json();

    // Security: Validate Signature Key
    const serverKey = process.env.MIDTRANS_SERVER_KEY || '';
    if (!serverKey) {
      console.error('Midtrans Webhook: MIDTRANS_SERVER_KEY belum dikonfigurasi');
      return NextResponse.json({ error: 'Server key belum dikonfigurasi' }, { status: 500 });
    }
    const orderId = typeof data?.order_id === 'string' ? data.order_id : '';
    const statusCode = typeof data?.status_code === 'string' ? data.status_code : '';
    const grossAmount = typeof data?.gross_amount === 'string' ? data.gross_amount : '';
    if (!orderId || !statusCode || !grossAmount || typeof data?.signature_key !== 'string') {
      return NextResponse.json({ error: 'Payload tidak lengkap' }, { status: 400 });
    }
    const verifyString = orderId + statusCode + grossAmount + serverKey;
    const hash = crypto.createHash('sha512').update(verifyString).digest('hex');
    const cocok =
      hash.length === data.signature_key.length &&
      crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(data.signature_key));
    if (!cocok) {
      console.warn('Midtrans Webhook: Invalid Signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    // Process valid payment status. Capture yang ditahan/ditolak antifraud
    // (fraud_status challenge/deny) tidak dicatat sebagai uang masuk.
    const lunas =
      data.transaction_status === 'settlement' ||
      (data.transaction_status === 'capture' && data.fraud_status !== 'challenge' && data.fraud_status !== 'deny');
    if (lunas) {
      if (!isServiceRoleReady()) {
        // 500 agar Midtrans mengirim ulang setelah env service role beres.
        console.error('Midtrans Webhook: SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi');
        return NextResponse.json({ error: 'Service role belum dikonfigurasi' }, { status: 500 });
      }
      const db = getSupabaseAdmin();
      const isMarketplace = orderId.startsWith('MKT-');

      // Program donasi (bila ada): custom_field/metadata dari halaman
      // pembayaran, atau nama item pertama sebagai cadangan.
      const teks = (v: unknown) => (typeof v === 'string' ? v.trim().slice(0, 120) : '');
      const program =
        teks(data.custom_field1) ||
        teks(data.custom_field2) ||
        teks(data.custom_field3) ||
        teks(data.metadata?.program) ||
        teks(data.metadata?.program_id) ||
        (!isMarketplace && Array.isArray(data.item_details) ? teks(data.item_details[0]?.name) : '');

      const payload: Record<string, unknown> = {
        tanggal: new Date().toISOString().split('T')[0],
        keterangan:
          `Pembayaran ${isMarketplace ? 'Produk' : 'Donasi'}` +
          (program && !isMarketplace ? ` program ${program}` : '') +
          ` (ID: ${orderId}) via ${teks(data.payment_type) || 'Midtrans'}`,
        kategori: isMarketplace ? 'Marketplace' : 'Donasi Online',
        tipe: 'masuk',
        jumlah: parseFloat(grossAmount),
      };

      // Cek duplikat (webhook bisa terkirim berkali-kali). Escape wildcard
      // LIKE agar order_id tidak bisa mencocokkan transaksi lain.
      const pola = `%${orderId.replace(/[%_\\]/g, '\\$&')}%`;
      const { data: exist, error: cekError } = await db
        .from('transaksi').select('id').like('keterangan', pola).maybeSingle();
      if (cekError) throw cekError;
      if (exist) {
        console.log(`Auto-Sync Skipped: Transaction ${orderId} already exists`);
      } else {
        // Coba simpan label program di kolom program bila kolomnya ada;
        // bila kolom belum ada, ulangi tanpa kolom itu (program tetap
        // tertulis di keterangan) — jangan gagal total.
        let { error } = program && !isMarketplace
          ? await db.from('transaksi').insert({ ...payload, program })
          : await db.from('transaksi').insert(payload);
        if (error && program && !isMarketplace) {
          console.warn(`Kolom program tampaknya belum ada (${error.message}); simpan tanpa kolom program.`);
          ({ error } = await db.from('transaksi').insert(payload));
        }
        if (error) throw error;
        console.log(`Auto-Sync Success: Added Rp ${grossAmount} to Supabase`);
      }
    }

    return NextResponse.json({ status: 'success' });
  } catch (error: any) {
    console.error('Webhook processing error:', error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
