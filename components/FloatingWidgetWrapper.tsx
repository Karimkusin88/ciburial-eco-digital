"use client";

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

const CuacaSholatWidget = dynamic(() => import('@/components/CuacaSholatWidget'), { ssr: false });

// Halaman kiosk/layanan warga: widget cuaca-sholat disembunyikan agar
// tidak menutupi tombol tempel kartu dan alur layanan di layar sentuh.
const SEMBUNYI_DI = [
  '/admin',
  '/learning-hub',
  '/posyandu',
  '/ronda',
  '/zakat',
  '/voting',
  '/tukar-poin',
  '/seller',
];

export default function FloatingWidgetWrapper() {
  const pathname = usePathname();
  // Widget melayang bukan isi utama: muat sesudah halaman tenang
  // supaya tidak ikut menekan LCP/TBT mobile.
  const [siap, setSiap] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setSiap(true), 2500);
    return () => clearTimeout(t);
  }, []);
  if (!siap) return null;
  if (pathname && SEMBUNYI_DI.some((p) => pathname === p || pathname.startsWith(p + '/'))) return null;
  return <CuacaSholatWidget />;
}
