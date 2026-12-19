import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Karang Taruna Ciburial',
    short_name: 'Karang Taruna',
    description: 'Karang Taruna Ciburial Garut: gotong royong, layanan warga, marketplace, dan dana dukungan Kampung Ciburial yang tercatat terbuka.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FAF6EC',
    theme_color: '#178A4C',
    shortcuts: [
      { name: 'Layanan', url: '/layanan' },
      { name: 'Marketplace', url: '/marketplace' },
      { name: 'Transparansi', url: '/transparansi' },
      { name: 'Galeri', url: '/galeri' },
    ],
    icons: [
      {
        src: '/icon-ciburial-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-ciburial-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
      {
        src: '/icon-ciburial-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icon-ciburial-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
    ],
  };
}
