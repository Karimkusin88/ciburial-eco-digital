import './globals.css'
import type { Metadata } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import { Suspense } from 'react'
import FloatingWidgetWrapper from '@/components/FloatingWidgetWrapper'
import CommandPaletteWrapper from '@/components/CommandPaletteWrapper'
import BottomNav from '@/components/ui/BottomNav'
import { PenerjemahBahasa } from '@/lib/bahasa'

// Font di-host sendiri, sudah dirampingkan (subset latin + rentang
// bobot dibatasi ke yang benar-benar dipakai): DM Sans 37KB -> 21KB,
// Fraunces normal+italic 82KB -> 70KB. Tampilan sama, muatan awal
// mobile lebih ringan. Berkas di app/fonts/.
const dmSans = localFont({
  src: './fonts/dm-sans.woff2',
  variable: '--font-dm-sans',
  weight: '400 900',
  // Hero memakai Fraunces; DM Sans tidak di-preload supaya tidak
  // berebut jaringan dengan font judul (LCP) di koneksi lambat.
  preload: false,
  display: 'swap',
  fallback: ['system-ui', 'Arial', 'sans-serif'],
})

// Font serif hangat berwibawa untuk judul utama (gaya editorial Kiva).
// Nama variabel lama dipertahankan supaya CSS/admin ikut sinkron.
const cormorant = localFont({
  src: [
    { path: './fonts/fraunces-normal.woff2', style: 'normal' },
    { path: './fonts/fraunces-italic.woff2', style: 'italic' },
  ],
  variable: '--font-cormorant',
  weight: '400 700',
  display: 'swap',
  fallback: ['Georgia', 'serif'],
})

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ciburial.my.id'),
  title: {
    default: 'Ciburial Eco Digital',
    template: '%s | Ciburial Eco Digital',
  },
  description: 'Inovasi Desa Mandiri Berbasis Kearifan Lokal dan Teknologi Tepat Guna — Kp. Ciburial, Garut, Jawa Barat.',
  keywords: [
    'ciburial', 'ciburial garut', 'desa digital', 'garut',
    'kampung digital', 'desa mandiri', 'bank sampah',
    'posyandu digital', 'voting desa', 'transparansi dana desa',
  ],
  authors: [{ name: 'Irmas Al Husain Ciburial', url: 'https://www.ciburial.my.id' }],
  creator: 'Irmas Al Husain Ciburial',
  publisher: 'Ciburial Eco Digital',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    title: 'Ciburial Eco Digital',
    description: 'Merawat akar, menumbuhkan harapan. Desa inovatif berbasis kearifan lokal dan Teknologi Tepat Guna.',
    url: 'https://www.ciburial.my.id',
    siteName: 'Ciburial Eco Digital',
    locale: 'id_ID',
    type: 'website',
    images: [
      {
        url: '/sawah.jpeg',
        width: 606,
        height: 404,
        alt: 'Ciburial Eco Digital — Kp. Ciburial, Garut',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ciburial Eco Digital',
    description: 'Merawat akar, menumbuhkan harapan. Desa inovatif berbasis kearifan lokal dan Teknologi Tepat Guna.',
    images: ['/sawah.jpeg'],
  },
  alternates: {
    canonical: 'https://www.ciburial.my.id',
  },
  themeColor: '#178A4C',
  colorScheme: 'light',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ciburial',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${dmSans.variable} ${cormorant.variable} font-sans antialiased`} style={{ background: 'var(--warna-latar)', color: 'var(--warna-teks)' }}>
          <PenerjemahBahasa />
          {children}
          <FloatingWidgetWrapper />
          <Suspense fallback={null}>
            <CommandPaletteWrapper />
          </Suspense>
          <Suspense fallback={null}>
            <BottomNav />
          </Suspense>
        <Script 
          src={process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true" ? "https://app.midtrans.com/snap/snap.js" : "https://app.sandbox.midtrans.com/snap/snap.js"}
          data-client-key={process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY}
          strategy="lazyOnload" 
        />
      </body>
    </html>
  )
}
