import './globals.css'
import type { Metadata, Viewport } from 'next'
import localFont from 'next/font/local'
import Script from 'next/script'
import { Suspense } from 'react'
import FloatingWidgetWrapper from '@/components/FloatingWidgetWrapper'
import CommandPaletteWrapper from '@/components/CommandPaletteWrapper'
import BottomNav from '@/components/ui/BottomNav'
import { PenerjemahBahasa } from '@/lib/bahasa'
import { DESKRIPSI_UTAMA, GAMBAR_OG, JUDUL_UTAMA, SITUS } from '@/lib/seo'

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
  metadataBase: new URL(SITUS),
  title: {
    default: JUDUL_UTAMA,
    template: '%s | Ciburial Eco Digital',
  },
  description: DESKRIPSI_UTAMA,
  keywords: [
    'Kampung Ciburial', 'Kampung Ciburial Garut', 'Kampung Ciburial RW 08',
    'Kampung Ciburial Hanjuang', 'Ciburial Garut', 'Ciburial Hanjuang', 'Ciburial Bungbulang', 'Ciburial Eco Digital', 'Dukung Ciburial',
    'donasi Ciburial', 'transparansi dana Ciburial', 'marketplace Ciburial',
    'bank sampah Ciburial', 'posyandu Ciburial', 'ronda Ciburial',
    'zakat Ciburial', 'kampung digital Garut', 'Kampung Ciburial Bungbulang',
  ],
  authors: [{ name: 'Ciburial Eco Digital', url: SITUS }],
  creator: 'Ciburial Eco Digital',
  publisher: 'Ciburial Eco Digital',
  category: 'community',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: JUDUL_UTAMA,
    description: DESKRIPSI_UTAMA,
    url: '/',
    siteName: 'Ciburial Eco Digital',
    locale: 'id_ID',
    alternateLocale: ['en_US'],
    type: 'website',
    images: [
      {
        url: GAMBAR_OG,
        width: 1200,
        height: 630,
        alt: 'Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut — Ciburial Eco Digital',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: JUDUL_UTAMA,
    description: DESKRIPSI_UTAMA,
    images: [GAMBAR_OG],
  },
  alternates: {
    canonical: '/',
    languages: {
      'id-ID': '/',
      en: '/?lang=en',
      'x-default': '/',
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Ciburial',
  },
}

export const viewport: Viewport = {
  themeColor: '#178A4C',
  colorScheme: 'light',
}

const DATA_TERSTRUKTUR = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITUS}/#organisasi`,
      name: 'Ciburial Eco Digital',
      alternateName: 'Kampung Ciburial Eco Digital',
      url: SITUS,
      logo: `${SITUS}/icon-512x512.png`,
      image: `${SITUS}${GAMBAR_OG}`,
      description: DESKRIPSI_UTAMA,
      email: 'support.ciburial@gmail.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Kp. Ciburial RW 08, Desa Hanjuang',
        addressLocality: 'Bungbulang',
        addressRegion: 'Garut, Jawa Barat',
        postalCode: '44165',
        addressCountry: 'ID',
      },
    },
    {
      '@type': 'WebSite',
      '@id': `${SITUS}/#situs`,
      name: 'Ciburial Eco Digital',
      alternateName: ['Kampung Ciburial Garut', 'Kampung Ciburial Eco Digital', 'Ciburial Garut'],
      url: SITUS,
      inLanguage: ['id-ID', 'en'],
      publisher: { '@id': `${SITUS}/#organisasi` },
    },
    {
      '@type': 'Place',
      '@id': `${SITUS}/#tempat`,
      name: 'Kampung Ciburial',
      alternateName: 'Kampung Ciburial RW 08',
      description: 'Kampung Ciburial RW 08, Desa Hanjuang, Kecamatan Bungbulang, Kabupaten Garut, Jawa Barat.',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Kp. Ciburial RW 08, Desa Hanjuang',
        addressLocality: 'Bungbulang',
        addressRegion: 'Garut, Jawa Barat',
        postalCode: '44165',
        addressCountry: 'ID',
      },
      containedInPlace: {
        '@type': 'AdministrativeArea',
        name: 'Desa Hanjuang, Bungbulang, Garut',
      },
    },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body className={`${dmSans.variable} ${cormorant.variable} font-sans antialiased`} style={{ background: 'var(--warna-latar)', color: 'var(--warna-teks)' }}>
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(DATA_TERSTRUKTUR) }} />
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
