/** @type {import('next').NextConfig} */

// CSP dasar yang longgar tapi nyata (enforce, bukan report-only).
// Daftar domain diambil dari yang benar-benar dipakai kode:
//  - Midtrans Snap: skrip + iframe pembayaran app(.sandbox).midtrans.com
//    (app/layout.tsx), koneksi ke *.midtrans.com.
//  - Supabase: data + storage + realtime *.supabase.co (https + wss).
//  - Peta Google tertanam (components/home/TentangTab.tsx) dan
//    pemutar YouTube (ruang belajar): frame-src.
//  - Font Google yang di-@import halaman ronda; font utama Next
//    (DM Sans/Cormorant) di-host sendiri jadi cukup 'self'.
//  - PayPal Checkout: skrip SDK + iframe tombol/popup *.paypal.com
//    dan aset *.paypalobjects.com (FormDonasiPayPal.tsx).
//  - Cuaca: api.open-meteo.com (components/CuacaSholatWidget.tsx).
//  - Gambar/video warga bisa dari Supabase storage dan tautan luar
//    yang dimasukkan admin, jadi img-src/media-src https:.
// 'unsafe-inline' pada script-src/style-src terpaksa: Next menyisipkan
// skrip inline dan situs memakai banyak style inline; tanpa itu situs
// langsung rusak. Yang tetap dikunci: sumber skrip luar selain
// Midtrans, object/embed, base-uri, dan siapa boleh membingkai situs.
const isDev = process.env.NODE_ENV === 'development';
const csp = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval' https://app.sandbox.midtrans.com https://www.sandbox.paypal.com" : ''} https://app.midtrans.com https://www.paypal.com https://www.paypalobjects.com`,
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "connect-src 'self' https://pfqgypeidebcmapxnrib.supabase.co wss://pfqgypeidebcmapxnrib.supabase.co https://app.midtrans.com https://api.midtrans.com https://www.paypal.com https://api-m.paypal.com https://api.open-meteo.com",
  "frame-src https://app.midtrans.com https://www.paypal.com https://www.google.com https://www.youtube.com https://www.youtube-nocookie.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "form-action 'self' https://app.midtrans.com https://www.paypal.com",
].join('; ');

// Redirect domain lama ditangani middleware agar URL tab lama
// langsung sampai route bersih dalam satu lompatan.
const nextConfig = {
  poweredByHeader: false,
  // Matikan Vercel dev indicators
  devIndicators: false,
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=(), usb=(), serial=(), bluetooth=(), display-capture=(), payment=(self)' },
      ],
    }];
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pfqgypeidebcmapxnrib.supabase.co',
      },
    ],
  },
};

export default nextConfig;
