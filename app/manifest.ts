import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Ciburial Eco Digital',
    short_name: 'Ciburial',
    description: 'Ciburial Eco Digital Garut: gotong royong, layanan warga, marketplace, dan dana dukungan Kampung Ciburial yang tercatat terbuka.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6EC',
    theme_color: '#178A4C',
    icons: [
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
