"use client";

import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';

const CuacaSholatWidget = dynamic(() => import('@/components/CuacaSholatWidget'), { ssr: false });

export default function FloatingWidgetWrapper() {
  const pathname = usePathname();
  if (pathname?.startsWith('/admin')) return null;
  return <CuacaSholatWidget />;
}
