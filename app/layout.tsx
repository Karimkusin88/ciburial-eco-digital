import './globals.css'
import type { Metadata } from 'next'
import { DM_Sans, Fraunces } from 'next/font/google'
import Script from 'next/script'
import { Suspense } from 'react'
import FloatingWidgetWrapper from '@/components/FloatingWidgetWrapper'
import CommandPaletteWrapper from '@/components/CommandPaletteWrapper'
import BottomNav from '@/components/ui/BottomNav'

// Font utama untuk body text (dipakai di seluruh halaman)
const dmSans = DM_Sans({ 
  subsets: ['latin'], 
  variable: '--font-dm-sans',
  weight: ['400', '500', '600', '700'],
  // Hero memakai Fraunces; DM Sans tidak di-preload supaya tidak
  // berebut jaringan dengan font judul (LCP) di koneksi lambat.
  preload: false,
  display: 'swap',
})

// Font serif hangat berwibawa untuk judul utama (gaya editorial Kiva).
// Nama variabel lama dipertahankan supaya CSS/admin ikut sinkron.
const cormorant = Fraunces({
  subsets: ['latin'],
  variable: '--font-cormorant',
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  display: 'swap',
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
