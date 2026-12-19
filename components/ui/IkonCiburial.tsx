import React from "react";

/*
 * Keluarga ikon khusus Ciburial.
 * Bentuknya mengikuti logo Simpul Empat Pintu: empat lengkung hijau
 * tua, titik emas di tengah, garis tangan yang sedikit tidak rata.
 * Dipakai untuk poin, bank sampah, hadiah, dan layanan terkait agar
 * tidak lagi memakai koin bintang/dolar generik.
 */

const GT = "#173D29";
const G = "#2E7D4F";
const HIJAU = "#178A4C";
const EMAS = "#E4B95C";
const EMAS_TUA = "#B9822E";
const KREM = "#FFF6E3";
const COKELAT = "#8A5A33";

const garis = {
  stroke: GT,
  strokeWidth: 2.7,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export type IkonCiburialProps = {
  size?: number | string;
  className?: string;
  style?: React.CSSProperties;
  color?: string;
  strokeWidth?: number | string;
  [key: string]: unknown;
};

function Simpul({ x = 24, y = 24, skala = 1, gelap = GT, titik = EMAS }: {
  x?: number; y?: number; skala?: number; gelap?: string; titik?: string;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${skala}) translate(-24 -24)`}>
      <g fill={gelap}>
        <path d="M39.7 27.7A15.7 15.7 0 0 1 27.7 39.7l-1.1-5.2a10.4 10.4 0 0 0 7.6-6.6Z" />
        <path d="M20.3 39.7A15.7 15.7 0 0 1 8.3 27.7l5.2-1.1a10.4 10.4 0 0 0 6.6 7.6Z" />
        <path d="M8.3 20.3A15.7 15.7 0 0 1 20.3 8.3l1.1 5.2a10.4 10.4 0 0 0-7.6 6.6Z" />
        <path d="M27.7 8.3A15.7 15.7 0 0 1 39.7 20.3l-5.2 1.1a10.4 10.4 0 0 0-6.6-7.6Z" />
      </g>
      <circle cx="24" cy="24" r="3.1" fill={titik} />
    </g>
  );
}

const ISI: Record<string, React.ReactNode> = {
  KoinSimpul: (
    <>
      <path d="M24.5 5.7c10.2-.6 18.2 7.2 17.8 17.4-.4 9.9-8.4 17.6-18.5 17.3C13.7 40.1 6.2 32.3 6.6 22.4 7 12.9 14.5 6.2 24.5 5.7Z" fill={EMAS} {...garis} strokeWidth={3.1} />
      <path d="M24.5 10.2c7.7-.4 13.7 5.4 13.4 13-.3 7.4-6.3 13.2-14 13-7.6-.2-13.3-6.1-13-13.5.3-7.1 6-12.1 13.6-12.5Z" fill="#F3D58A" stroke={EMAS_TUA} strokeWidth="2" strokeDasharray="3.2 3.4" strokeLinecap="round" />
      <Simpul skala={0.82} />
      <path d="M13.2 14.2c1.8-2.3 4.3-3.9 7.1-4.5" fill="none" stroke={KREM} strokeWidth="2.6" strokeLinecap="round" opacity=".9" />
    </>
  ),
  KarungSetoran: (
    <>
      <path d="M18.2 7.2c3.4 2.7 8.2 2.8 11.7.2l-2 6.8H20Z" fill={EMAS} {...garis} />
      <path d="M20 14C13.4 17.7 9.7 24.2 10.4 32c.7 7.6 6.4 11.3 13.8 11.1 7.1-.2 12.6-4 13.3-11.2.7-7.7-3.2-14.2-9.6-17.9" fill="#DDEBD2" {...garis} strokeWidth={3} />
      <path d="M15.2 27.2c5.7 2.1 11.9 2.1 17.8-.2M17.4 36.2c4.4 1.5 9 1.5 13.4-.2" fill="none" stroke={G} strokeWidth="2.5" strokeLinecap="round" />
      <Simpul y={25.5} skala={0.48} />
      <path d="M13.5 19.5c-1.4 2.2-2.2 4.7-2.4 7.4" fill="none" stroke={KREM} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  TimbanganKampung: (
    <>
      <path d="M10.5 42.5c9-.8 18.1.4 27-.5" fill="none" {...garis} strokeWidth={3.4} />
      <path d="M24.2 11.5c.2 9.8-.3 19.6.3 29.4" fill="none" {...garis} strokeWidth={3.2} />
      <path d="M8.5 16.5c10.4-.8 20.9.5 31.2-.4" fill="none" {...garis} strokeWidth={3.2} />
      <path d="M11 16.5 5.8 27.5h10.6Z" fill={EMAS} {...garis} strokeWidth={2.6} />
      <path d="M37.2 16.5 31.9 27.5h10.7Z" fill="#BFE3CB" {...garis} strokeWidth={2.6} />
      <path d="M4.8 28.2c4.2 2.7 8.5 2.7 12.7-.1M31 28.2c4.2 2.7 8.5 2.7 12.7-.1" fill="none" stroke={EMAS_TUA} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="24.2" cy="10.2" r="3.4" fill={EMAS} {...garis} strokeWidth={2.5} />
      <circle cx="24.2" cy="10.2" r="1.1" fill={GT} />
      <path d="M17.5 37.5h13.4l2 4.7H15.4Z" fill={G} {...garis} strokeWidth={2.6} />
    </>
  ),
  HadiahKampung: (
    <>
      <path d="M10.2 21.2c9.2-.8 18.5.5 27.7-.4.5 6.4.1 12.8.6 19.2-9.3.9-18.7-.5-28 .4.3-6.4-.5-12.8-.3-19.2Z" fill="#DDEBD2" {...garis} strokeWidth={3} />
      <path d="M7.8 14.2c10.7-.9 21.6.6 32.3-.4.4 2.7.1 5.4.5 8.1-10.8 1-21.7-.6-32.5.4.2-2.7-.4-5.4-.3-8.1Z" fill={EMAS} {...garis} strokeWidth={3} />
      <path d="M24.2 14c.3 8.6-.3 17.2.3 25.8" fill="none" stroke={EMAS_TUA} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M24.1 13.8c-4.8.4-8.4-1.7-8.7-5-.3-3.1 3.3-5 6-3.2 1.9 1.3 2.7 4.3 2.7 8.2Zm.2 0c4.8.4 8.4-1.7 8.7-5 .3-3.1-3.3-5-6-3.2-1.9 1.3-2.7 4.3-2.7 8.2Z" fill={KREM} {...garis} strokeWidth={2.7} />
      <Simpul y={30.5} skala={0.42} />
    </>
  ),
  KartuEktp: (
    <>
      <path d="M6.8 12.3c11.4-1 23 .7 34.4-.4.6 7.9.1 15.8.7 23.7-11.5 1.1-23.2-.7-34.7.4.3-7.9-.6-15.8-.4-23.7Z" fill="#DCEEE8" {...garis} strokeWidth={3} />
      <path d="M6.9 18.1c11.4-1 23 .7 34.4-.4" fill="none" stroke={HIJAU} strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="15.2" cy="26.2" r="3.4" fill={EMAS} {...garis} strokeWidth={2.4} />
      <path d="M10.6 34.2c1.2-2.8 3-4.2 4.8-4.1 1.7.1 3.2 1.6 4.3 4.2" fill={G} {...garis} strokeWidth={2.4} />
      <path d="M24.6 24.2c3.8-.4 7.7.2 11.5-.3M24.7 29.2c3-.3 6 .1 9-.2M24.8 34c2.3-.3 4.6.1 6.9-.2" fill="none" stroke={GT} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M37.8 31.2c1.5 1.2 2.2 3 1.9 5M40.3 29.2c2.2 1.8 3.2 4.5 2.8 7.4" fill="none" stroke={EMAS_TUA} strokeWidth="2.3" strokeLinecap="round" transform="translate(-3 -1)" />
    </>
  ),
  PulsaKampung: (
    <>
      <path d="M16.8 5.8c4.9-.5 9.9.3 14.8-.3.5 11.7.1 23.4.6 35.1-5 .6-10.1-.3-15 .3.2-11.7-.6-23.4-.4-35.1Z" fill="#DCEEE8" {...garis} strokeWidth={3} />
      <path d="M20.8 11h7.2M21.8 36.8h5.2" fill="none" stroke={GT} strokeWidth="2.7" strokeLinecap="round" />
      <path d="M24.5 16.2l-4.6 8.2h5.2l-2.6 7.2 8-10h-5.4l2.8-5.4Z" fill={EMAS} {...garis} strokeWidth={2.4} />
      <path d="M36.2 13.5c2.4 1.8 3.7 4.5 3.5 7.6M38.8 9.8c3.7 2.8 5.6 7 5.3 11.7" fill="none" stroke={G} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="35.2" cy="24.8" r="1.7" fill={EMAS_TUA} />
    </>
  ),
  SembakoKampung: (
    <>
      <path d="M12.2 19.2c7.8-.7 15.7.4 23.5-.4l-2.2 21.1H14.4Z" fill="#F0DCC5" {...garis} strokeWidth={3} />
      <path d="M17.2 19c.8-7.6 3.8-12.2 7.3-12.4 3.4-.2 6.2 4.2 6.8 12" fill="none" {...garis} strokeWidth={3} />
      <path d="M12.5 27.2c7.6-.7 15.3.4 22.9-.4M15.2 34.6c5.8-.5 11.7.3 17.5-.3" fill="none" stroke={COKELAT} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24.2 21.8c.2 4.7-.2 9.4.2 14.1" fill="none" stroke={G} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M24.3 27.2c-3.5.2-6.1-1.8-6.7-5.2 3.5-.2 6.1 1.8 6.7 5.2Zm.1-3.5c.5-3.4 2.8-5.7 6.1-6.2.1 3.5-2.2 5.9-6.1 6.2Z" fill={G} {...garis} strokeWidth={2.3} />
      <circle cx="35.8" cy="15.8" r="5.2" fill={EMAS} {...garis} strokeWidth={2.4} />
      <Simpul x={35.8} y={15.8} skala={0.28} />
    </>
  ),
  PaketSembako: (
    <>
      <path d="M24.2 6.8 40.4 15c.4 6-.1 12 .4 18L24.7 41.8 8.5 33.6c-.4-6 .1-12-.4-18Z" fill="#E8C99B" {...garis} strokeWidth={3} />
      <path d="M8.4 15.8 24.4 23.6l16-8M24.4 23.6c.2 6-.2 12 .3 18" fill="none" stroke={COKELAT} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M16.2 11.2 32.2 19M16.4 32.6c5.2-.5 10.5.3 15.7-.4" fill="none" stroke={KREM} strokeWidth="2.6" strokeLinecap="round" />
      <Simpul y={31.5} skala={0.4} />
    </>
  ),
  UangTunai: (
    <>
      <path d="M7.2 15.2c11.2-1 22.6.7 33.8-.4.5 6.2.1 12.4.6 18.6-11.3 1.1-22.8-.7-34.1.4.3-6.2-.5-12.4-.3-18.6Z" fill="#BFE3CB" {...garis} strokeWidth={3} />
      <path d="M11.2 19.2c8.6-.7 17.3.5 25.9-.3M11.3 29.4c8.6-.7 17.3.5 25.9-.3" fill="none" stroke={G} strokeWidth="2.3" strokeLinecap="round" strokeDasharray="3 3.4" />
      <circle cx="24.4" cy="24.3" r="6.4" fill={KREM} {...garis} strokeWidth={2.6} />
      <Simpul y={24.3} skala={0.34} />
      <circle cx="12.2" cy="24.4" r="1.6" fill={EMAS_TUA} />
      <circle cx="36.6" cy="24.2" r="1.6" fill={EMAS_TUA} />
    </>
  ),
  DompetKas: (
    <>
      <path d="M9.8 13.8c10-.9 20.2.5 30.2-.4.5 8 .1 16 .6 24-10.1 1-20.4-.6-30.5.4.3-8-.5-16-.3-24Z" fill="#DDEBD2" {...garis} strokeWidth={3} />
      <path d="M9.9 18.2c3-3.4 7.2-4.9 11.6-4.5" fill="none" stroke={G} strokeWidth="2.7" strokeLinecap="round" />
      <path d="M27.8 24.2c4-.4 8 .2 12-.3.3 2.8 0 5.6.3 8.4-4 .5-8.1-.2-12.1.3.2-2.8-.3-5.6-.2-8.4Z" fill={KREM} {...garis} strokeWidth={2.7} />
      <circle cx="33.8" cy="28.4" r="2.2" fill={EMAS} {...garis} strokeWidth={2.2} />
      <path d="M15 27.5c2.8-.4 5.7.1 8.5-.3" fill="none" stroke={GT} strokeWidth="2.5" strokeLinecap="round" />
    </>
  ),
  BerasKampung: (
    <>
      <path d="M17.8 8.2c2.9 2.2 6.7 2.3 9.7.2l-1.6 5.4h-6.5Z" fill={EMAS} {...garis} strokeWidth={2.6} />
      <path d="M19.4 13.8C13.8 17 10.7 22.8 11.3 30c.6 7 5.7 10.6 12.7 10.5 6.7-.1 11.8-3.8 12.4-10.6.6-7-2.7-12.7-8.2-16.1" fill={KREM} {...garis} strokeWidth={3} />
      <path d="M24.2 20.2c.2 5.4-.2 10.8.2 16.2" fill="none" stroke={COKELAT} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M24.3 25.2c-3.4.3-6-1.5-6.7-4.8 3.4-.3 6 1.5 6.7 4.8Zm0 0c3.4.3 6-1.5 6.7-4.8-3.4-.3-6 1.5-6.7 4.8ZM24.3 32.2c-3.4.3-6-1.5-6.7-4.8 3.4-.3 6 1.5 6.7 4.8Zm0 0c3.4.3 6-1.5 6.7-4.8-3.4-.3-6 1.5-6.7 4.8Z" fill={EMAS} {...garis} strokeWidth={2.2} />
    </>
  ),
  GulaKampung: (
    <>
      <path d="M16.5 8.5c5-.5 10.1.3 15.1-.3.4 3.4 0 6.8.4 10.2-5.1.6-10.3-.3-15.4.3.2-3.4-.3-6.8-.1-10.2Z" fill={EMAS} {...garis} strokeWidth={2.8} />
      <path d="M14.8 18.5c6.2-.6 12.5.4 18.7-.3.5 7.2.1 14.4.6 21.6-6.3.7-12.7-.4-19 .3.3-7.2-.5-14.4-.3-21.6Z" fill={KREM} {...garis} strokeWidth={3} />
      <path d="M18.5 25.2c3.8-.4 7.7.2 11.5-.3M18.6 31.2c3.8-.4 7.7.2 11.5-.3" fill="none" stroke={G} strokeWidth="2.5" strokeLinecap="round" />
      <Simpul y={28.8} skala={0.38} />
    </>
  ),
  MinyakKampung: (
    <>
      <path d="M20.2 5.8h7.6l-.4 5h-6.8Z" fill={EMAS} {...garis} strokeWidth={2.6} />
      <path d="M20.6 10.8c.2 3.8-3.8 5.2-4 10.4-.2 6.4.1 12.8-.3 19.2 5.4.6 10.9-.3 16.3.3.3-6.5-.1-13 .3-19.5-.2-5-4.2-6.5-4-10.4" fill="#F3D58A" {...garis} strokeWidth={3} />
      <path d="M17.2 25.2c4.8-.5 9.7.3 14.5-.3.3 3.4 0 6.8.3 10.2-4.9.6-9.9-.3-14.8.3.2-3.4-.2-6.8 0-10.2Z" fill={KREM} {...garis} strokeWidth={2.5} />
      <path d="M24.5 27.2c2 2.4 3.2 4.2 3.1 6-.1 1.7-1.5 2.9-3.2 2.8-1.6-.1-2.8-1.4-2.7-3.1.1-1.8 1.3-3.5 2.8-5.7Z" fill={EMAS} stroke={EMAS_TUA} strokeWidth="2" strokeLinejoin="round" />
    </>
  ),
};

function buat(nama: string) {
  function Ikon({ size = 25.5, className, style, color, strokeWidth: _sw, ...sisa }: IkonCiburialProps) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        className={className}
        style={{ flexShrink: 0, ...(color ? { color } : {}), ...style }}
        aria-hidden="true"
        focusable="false"
        {...(sisa as React.SVGProps<SVGSVGElement>)}
      >
        {ISI[nama] ?? ISI.KoinSimpul}
      </svg>
    );
  }
  Ikon.displayName = nama;
  return Ikon;
}

export const KoinSimpul = buat("KoinSimpul");
export const KarungSetoran = buat("KarungSetoran");
export const TimbanganKampung = buat("TimbanganKampung");
export const HadiahKampung = buat("HadiahKampung");
export const KartuEktp = buat("KartuEktp");
export const PulsaKampung = buat("PulsaKampung");
export const SembakoKampung = buat("SembakoKampung");
export const PaketSembako = buat("PaketSembako");
export const UangTunai = buat("UangTunai");
export const DompetKas = buat("DompetKas");
export const BerasKampung = buat("BerasKampung");
export const GulaKampung = buat("GulaKampung");
export const MinyakKampung = buat("MinyakKampung");
