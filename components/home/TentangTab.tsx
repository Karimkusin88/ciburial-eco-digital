"use client";
import { BookOpen, Smartphone, Landmark, Lightbulb, AlertCircle, Coins, Crypto } from "@/components/ui/IkonTangan";
import Image from "next/image";
import { TabType, Testimoni } from "./types";
import { useState, useEffect } from "react";
import { supabase, isSupabaseReady } from "@/lib/supabase";

import CommunityDashboard from "@/components/home/CommunityDashboard";
import { Transaksi } from "./types";
import Reveal from "@/components/ui/Reveal";
import Counter from "@/components/ui/Counter";
import { playSound } from "@/lib/sound";
import { SEABANK_REKENING, DONASI_MINIMUM } from "@/lib/konstanta";
import { FOTO_PJU, FOTO_DRAINASE, FOTO_SAMPAH } from "@/lib/foto-diagram";


/* Ikon art gambar tangan model Kiva, disempurnakan 15 Des 2026:
   bentuk asimetris, ketebalan gores bervariasi, warna datar
   sedikit meleset dari garis ala cetak tangan, coretan kecil
   tidak beraturan. Bukan vektor rapi, bukan generate. */
function IkonArt({ jenis, ukuran = 30 }: { jenis: string; ukuran?: number }) {
    const g = "#2E7D4F", gt = "#0E4D2E", a = "#C9A961", kr = "#FFF6E3", sg = "#8FD0A8", tr = "#C9A961";
    const garis = { stroke: gt, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    const putar: Record<string, number> = { poin: -3, kas: 2.5, hati: -2, suara: -2.5, sehat: 2, ronda: -1.5, zakat: 2, aduan: -3, buku: 1.5, tunas: -2, daur: 2, tukar: -2, masjid: 1 };
    const isi: Record<string, React.ReactNode> = {
        /* Koin di atas telapak tangan terbuka: donatur memberi */
        poin: (<>
            <path d="M24.6 5.8c6.8-.7 12.4 4.6 12.1 11.2-.3 6.4-5.9 11.3-12.5 10.9C17.7 27.5 13 22.4 13.6 16.1 14.1 10.3 18.3 6.4 24.6 5.8Z" fill={a} {...garis} strokeWidth={3.4} />
            <path d="M24.7 22.6c-3.4-2.5-5.7-4.8-5.5-7.5.2-2.4 2.6-3.7 4.3-2.4.8.6 1.3 1.4 1.6 2.2.3-.9 1-1.7 2-2.3 1.9-1.1 4.1.3 3.9 2.6-.3 3.2-2.8 5.6-6.3 7.4Z" fill={kr} stroke={gt} strokeWidth="2" strokeLinejoin="round" />
            <path d="M7.5 33.5c4.8 5.6 10.4 8.4 16.8 8.1 6.1-.3 11.6-3.4 15.9-8.7-5.2 1.6-10.4 2.2-15.7 1.9-5.6-.3-11.2-.8-17-1.3Z" fill={g} {...garis} strokeWidth={3.2} />
            <path d="M12.6 35.4c1.2 1.5 2.9 2.7 5 3.4M19.5 37.6c1.6.8 3.4 1.2 5.3 1.2M28.6 38c2.2-.3 4.3-1.1 6.2-2.3" fill="none" stroke={kr} strokeWidth="2.3" strokeLinecap="round" />
        </>),
        /* Buku kas miring, jilid spiral, coretan tangan */
        kas: (<>
            <path d="M15.5 7.8c6.9-1.1 13.8.2 20.7-.9 1 10.6.4 21.5 1.3 32.1-6.9 1.2-13.9-.3-20.8 1-1-10.7-.3-21.5-1.2-32.2Z" fill={kr} {...garis} strokeWidth={3.3} />
            <path d="M15.8 8.2c.9 10.6.2 21.4 1.1 32" fill="none" stroke={tr} strokeWidth="4.6" strokeLinecap="round" />
            <path d="M21.5 16.2c3.8-.5 7.7.1 11.4-.5M21.7 22.8c3.9-.4 7.6.2 11.3-.4M21.9 29.4c2.6-.3 5.2.1 7.8-.3" fill="none" stroke={g} strokeWidth="3.1" strokeLinecap="round" />
            <path d="M30.8 33.6l2.1 2.4 4-4.7" fill="none" {...garis} strokeWidth={2.8} />
            <circle cx="15.6" cy="14" r="1.7" fill={gt} /><circle cx="16.1" cy="21.5" r="1.7" fill={gt} /><circle cx="16.4" cy="29" r="1.7" fill={gt} />
        </>),
        /* Hati tidak simetris + percik tak sama panjang */
        hati: (<>
            <path d="M24.8 40.6C16.9 34.8 11.6 29.6 11.9 22.4c.2-5.4 5.4-8.2 9.1-5.4 1.6 1.2 2.7 3 3.3 4.7.7-1.9 2.1-3.8 4.2-5 4.1-2.3 8.7.6 8.2 5.6-.6 7-5.9 12.3-11.9 18.3Z" fill={a} {...garis} strokeWidth={3.4} />
            <path d="M17.5 22.8c.6-2.6 2.6-4.4 5-4.7" fill="none" stroke={kr} strokeWidth="2.6" strokeLinecap="round" />
            <path d="M12.8 11.5l-2.6-3.4M23.6 9.2l.4-4.6M34.6 11l2.9-3.1M40.8 17.5l3.8-1.4" fill="none" {...garis} strokeWidth={2.7} />
        </>),
        /* Kotak suara + kertas miring dicentang coret */
        suara: (<>
            <path d="M20.5 23.8l1.6-13.2c4.6-.7 9.3.2 13.8-.6l-1.2 13.6" fill={kr} {...garis} strokeWidth={3.1} />
            <path d="M24.8 16.9l2.6 2.9 4.6-5.4" fill="none" stroke={g} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M9.8 24.6c9.6-1.1 19.4.4 29-1-.4 5.9.2 11.9-.5 17.8-9.5 1.2-19.3-.4-28.8.9.5-5.9-.1-11.8.3-17.7Z" fill={g} {...garis} strokeWidth={3.3} />
            <path d="M17.2 32.4c4.9-.5 9.9.2 14.8-.5" fill="none" stroke={kr} strokeWidth="3.2" strokeLinecap="round" />
        </>),
        /* Wajah balita pipi merona + tanda sehat */
        sehat: (<>
            <path d="M24.5 7.6c8.2-.8 15.2 5.4 14.8 13.6-.4 7.9-6.8 13.9-15 13.6-8-.3-14.1-6.4-13.8-14.2C10.8 12.9 16.6 8.3 24.5 7.6Z" fill={kr} {...garis} strokeWidth={3.3} />
            <path d="M24.3 8.2c.7-2.9 3.4-4.4 6-3.6" fill="none" {...garis} strokeWidth={2.8} />
            <circle cx="18.2" cy="20.6" r="1.9" fill={gt} /><circle cx="30.4" cy="20.2" r="1.9" fill={gt} />
            <path d="M20.2 27.6c2.7 1.9 5.9 1.9 8.4-.2" fill="none" {...garis} strokeWidth={2.9} />
            <circle cx="14.8" cy="25.6" r="2.9" fill={tr} opacity=".55" /><circle cx="34.2" cy="25.1" r="2.7" fill={tr} opacity=".55" />
            <path d="M36.5 33.5h6.8M39.9 30.2v6.7" stroke={g} strokeWidth="4" strokeLinecap="round" fill="none" />
        </>),
        /* Perisai ronda + bulan sabit miring */
        ronda: (<>
            <path d="M24.7 5.9c4.7 2.6 9.6 4.5 14.6 5.9.7 7.6-.2 14.2-3.9 19.8-2.9 4.4-7 7.9-11.7 10.3-4.4-2.9-8.1-6.7-10.5-11.3-2.6-5.1-3.4-11.6-2.6-18.8 4.9-1.6 9.6-3.6 14.1-5.9Z" fill={g} {...garis} strokeWidth={3.3} />
            <path d="M30.6 15.6c-4.2.8-7 4.4-6.2 8.8.7 4 4.2 6.6 8.2 6.4-2.7 2.4-6.9 2.5-10 .2-4.2-3.2-4.9-9.5-1.8-13.4 2.4-3 6.2-4 9.8-2Z" fill={a} />
            <circle cx="33.8" cy="14.6" r="1.8" fill={kr} />
        </>),
        /* Koin zakat di atas dua tangan menengadah */
        zakat: (<>
            <path d="M24.4 5.4c5.4-.6 10.2 3.8 10 9.3-.2 5.3-4.9 9.5-10.4 9.2-5.3-.3-9.3-4.6-8.9-9.9.4-4.9 4.2-8.2 9.3-8.6Z" fill={a} {...garis} strokeWidth={3.3} />
            <path d="M24.3 10.4c.2 3.2-.2 6.3.2 9.5" fill="none" {...garis} strokeWidth={2.7} />
            <path d="M6.8 30.8c5.2 6.4 11 9.8 17.6 9.7 6.4-.1 12.1-3.7 16.9-10.2-5.6 1.9-11.2 2.7-16.9 2.5-5.9-.2-11.8-.9-17.6-2Z" fill={g} {...garis} strokeWidth={3.2} />
            <path d="M12.5 27.5l-2.8-3M36.8 26.8l3.2-2.7" fill="none" {...garis} strokeWidth={2.6} />
        </>),
        /* Megafon miring + gelombang suara tak sama */
        aduan: (<>
            <path d="M9.6 21.4c.2 2.6.1 5.3.4 7.9 6.8 2.4 13.6 5.1 20.3 8.2.4-8.3.2-16.7.9-25-7.1 3.1-14.3 5.9-21.6 8.9Z" fill={a} {...garis} strokeWidth={3.3} />
            <path d="M14.8 30.2c.4 2.8.6 5.6 1.1 8.4.3 1.9 2.1 3 3.9 2.6 1.7-.4 2.7-2.1 2.3-3.9l-1.2-5.4" fill="none" {...garis} strokeWidth={3} />
            <path d="M36.4 18.6c2.3 3.7 2.4 8 .4 11.9M40.6 15.2c3.4 5.2 3.6 11.4.7 16.9" fill="none" stroke={g} strokeWidth="3.5" strokeLinecap="round" />
        </>),
        /* Buku terbuka, halaman bergelombang, coretan baris */
        buku: (<>
            <path d="M10.6 12.4c4.2-1.2 9.4-1.2 13.6.8.3 7.9-.2 15.9.4 23.8-4.3-1.9-9.4-2-13.7-.9.4-7.9-.2-15.8-.3-23.7Z" fill={kr} {...garis} strokeWidth={3.2} />
            <path d="M37.6 11.8c-4.3-1-9.4-.8-13.4 1.4.3 7.9-.2 15.9.4 23.8 4.2-2.1 9.3-2.4 13.6-1.4-.5-7.9.1-15.9-.6-23.8Z" fill={a} {...garis} strokeWidth={3.2} />
            <path d="M15.2 19.4c2.3-.5 4.7-.3 7 .3M15.4 25.6c2.3-.4 4.6-.2 6.9.4M29.4 19.6c2.2-.6 4.5-.6 6.8-.1" fill="none" stroke={g} strokeWidth="2.7" strokeLinecap="round" />
            <path d="M33.8 36.2l.4 6.4-3-2.2-2.7 2.5-.3-6.5" fill={tr} {...garis} strokeWidth={2.5} />
        </>),
        tunas: (<>
            <path d="M24.4 42.4c-.3-5.9-.1-10.2.9-15.3" fill="none" {...garis} strokeWidth={3.2} />
            <path d="M25.4 28.6c-6.2.4-11.6-3.6-12.9-10.7 6.2-.3 11.5 3.8 12.9 10.7Z" fill={g} {...garis} strokeWidth={3.1} />
            <path d="M25.6 25.4c.7-7.2 5.7-11.8 12.4-12.2.3 7.2-4.9 11.9-12.4 12.2Z" fill={a} {...garis} strokeWidth={3.1} />
            <path d="M15.5 42.8c5.7-.7 11.6.3 17.3-.6" fill="none" stroke={tr} strokeWidth="3.4" strokeLinecap="round" />
        </>),
        daur: (<>
            <path d="M13.8 20.6C17.3 13.9 27.2 11 34.3 14.8l4.2 3.4" fill="none" stroke={g} strokeWidth="4.7" strokeLinecap="round" />
            <path d="M39.2 8.6c.1 3.6-.3 6.9-1.2 10.2-3.4-.9-6.8-1.3-10.3-1.2" fill="none" stroke={g} strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M34.6 28.9c-3.4 6.8-13.1 9.9-20.3 6.2l-4.3-3.3" fill="none" stroke={a} strokeWidth="4.7" strokeLinecap="round" />
            <path d="M9.2 41.8c-.2-3.6.2-6.9 1-10.2 3.4.8 6.9 1.1 10.4 1" fill="none" stroke={a} strokeWidth="4.3" strokeLinecap="round" strokeLinejoin="round" />
        </>),
        tukar: (<>
            <path d="M9.8 20.6c9.7-1.1 19.5.3 29.2-1-.7 6-.9 12.1-1.9 18.1-8.6 1-17.3-.3-25.9.8-.6-6-.9-12-1.4-17.9Z" fill={a} {...garis} strokeWidth={3.3} />
            <path d="M17.8 20.4c1.3-5.3 3.3-8.6 6.1-10.8 2.7 2.1 4.7 5.3 6.3 10.4" fill="none" {...garis} strokeWidth={3.1} />
            <path d="M16.5 28.4c5-.6 10.2.2 15.2-.5" fill="none" stroke={kr} strokeWidth="3" strokeLinecap="round" />
        </>),
        masjid: (<>
            <path d="M24.4 6.4c1.2 3.1 7.3 5.2 7.2 10.3-4.8.5-9.7-.2-14.5.4-.3-5.2 5.9-7.5 7.3-10.7Z" fill={g} {...garis} strokeWidth={3.2} />
            <path d="M24.4 6.2c.1-1.4.1-2.7.3-4" fill="none" {...garis} strokeWidth={2.7} />
            <circle cx="24.8" cy="3" r="1.6" fill={a} />
            <path d="M12.8 40.4c.3-6 .1-12.1.6-18.1 7.3-.7 14.7.3 22-.6.4 6.1.2 12.2.7 18.3" fill={kr} {...garis} strokeWidth={3.2} />
            <path d="M19.8 40.4c.2-2.4.1-4.8.4-7.2.3-3.2 7.9-3.4 8.2-.2.2 2.4.1 4.9.4 7.3" fill={a} {...garis} strokeWidth={3} />
            <path d="M7.8 40.8c10.8-.9 21.7.4 32.5-.6" fill="none" {...garis} strokeWidth={3.2} />
        </>),
    };
    const idFilter = `gores-${jenis}`;
    return (
        <svg width={ukuran} height={ukuran} viewBox="0 0 48 48" aria-hidden="true" focusable="false" style={{ transform: `rotate(${putar[jenis] ?? 0}deg)`, overflow: "visible" }}>
            <defs>
                <filter id={idFilter} x="-18%" y="-18%" width="136%" height="136%">
                    <feTurbulence type="fractalNoise" baseFrequency="0.06" numOctaves="2" seed="7" result="n" />
                    <feDisplacementMap in="SourceGraphic" in2="n" scale="1.5" />
                </filter>
            </defs>
            <g filter={`url(#${idFilter})`}>{isi[jenis] ?? isi.hati}</g>
        </svg>
    );
}

/* Diagram alur mengikuti geometri Kiva (bedah 14 Des 2026):
   4 kartu label di titik mata angin, simetri cermin vertikal,
   3 ikon stiker putih + foto bulat di dalam cincin tak terlihat,
   panah melengkung pendek tebal hijau pucat muncul bergantian
   searah jarum jam. Teratur tapi organik, simpul diam. */
function AlurSirkular() {
    /* Alur donatur model Kiva (arahan Ubay 15 Des 2026):
       donatur memberi, pengelolaan transparan dan terukur,
       masyarakat mendapat manfaat berupa PJU/drainase/
       pengolahan sampah bergiliran di bawah, laporan terbuka.
       Animasi menyelesaikan 1 putaran penuh dulu, baru foto
       dan label bawah berganti ke hasil berikutnya. */
    const simpul = [
        { label: "Donatur Berkontribusi", ikon: "poin", labelX: "50%", labelY: "10%", ikonX: "50%", ikonY: "28%", lebar: "36%" },
        { label: "Pengelolaan transparan dan terukur", ikon: "kas", labelX: "85%", labelY: "45%", ikonX: "66%", ikonY: "45%", lebar: "28%" },
        { label: "Laporan terbuka", ikon: "hati", labelX: "15%", labelY: "45%", ikonX: "34%", ikonY: "45%", lebar: "28%" },
    ];
    const hasil = [
        { label: "Masyarakat merasakan manfaatnya: PJU", foto: FOTO_PJU },
        { label: "Masyarakat merasakan manfaatnya: drainase", foto: FOTO_DRAINASE },
        { label: "Masyarakat merasakan manfaatnya: pengolahan sampah", foto: FOTO_SAMPAH },
    ];
    /* Panah = busur cincin radius 20 berpusat (50,46), celah di
       tiap simpul, kepala panah segitiga searah garis singgung.
       Tiap panah SATU path utuh (bentuk): outline badan busur
       selebar 3.4 menyatu dengan kepala panah, satu fill,
       opasitas rata — tidak ada dua bentuk semi-transparan
       bertumpuk, jadi tidak ada shadow di sambungan.
       Animasi menggambar memakai mask (d/mata = goresan mask),
       bentuk panahnya sendiri tetap satu. */
    const panah = [
        { d: "M61.5 29.6 A20 20 0 0 1 68.1 37.5", mata: "69.2,40.4 71.3,36.4 65.2,39.2", bentuk: "M62.46 28.23 A21.7 21.7 0 0 1 69.64 36.78 L71.30 36.40 L69.20 40.40 L65.20 39.20 L66.56 38.22 A18.3 18.3 0 0 0 60.51 31.02 A1.7 1.7 0 0 1 62.46 28.23 Z" },
        { d: "M68.1 54.5 A20 20 0 0 1 61.5 62.4", mata: "58.8,64.0 63.0,65.3 59.3,59.8", bentuk: "M69.64 55.22 A21.7 21.7 0 0 1 62.46 63.77 L63.00 65.30 L58.80 64.00 L59.30 59.80 L60.51 60.98 A18.3 18.3 0 0 0 66.56 53.78 A1.7 1.7 0 0 1 69.64 55.22 Z" },
        { d: "M38.5 62.4 A20 20 0 0 1 31.9 54.5", mata: "30.8,51.6 28.7,55.6 34.8,52.8", bentuk: "M37.54 63.77 A21.7 21.7 0 0 1 30.36 55.22 L28.70 55.60 L30.80 51.60 L34.80 52.80 L33.44 53.78 A18.3 18.3 0 0 0 39.49 60.98 A1.7 1.7 0 0 1 37.54 63.77 Z" },
        { d: "M31.9 37.5 A20 20 0 0 1 38.5 29.6", mata: "41.2,28.0 37.0,26.7 40.7,32.2", bentuk: "M30.36 36.78 A21.7 21.7 0 0 1 37.54 28.23 L37.00 26.70 L41.20 28.00 L40.70 32.20 L39.49 31.02 A18.3 18.3 0 0 0 33.44 38.22 A1.7 1.7 0 0 1 30.36 36.78 Z" },
    ];
    return (
        <div className="sirkular" role="img" aria-label="Alur bantuan kampung: Donatur Berkontribusi, Pengelolaan transparan dan terukur, Masyarakat merasakan manfaatnya berupa PJU, drainase, dan pengolahan sampah, Laporan terbuka">
            <svg className="sirkular-svg" viewBox="0 0 100 100" aria-hidden="true">
                <defs>
                    {panah.map((p, i) => (
                        <mask key={p.d} id={`sirkular-mask-${i}`} maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">
                            <rect x="0" y="0" width="100" height="100" fill="black" />
                            <path className="sirkular-panah" style={{ animationDelay: `${i * 3}s` }} d={p.d} pathLength={100} fill="none" stroke="#fff" strokeWidth="4.4" strokeLinecap="round" />
                            <path className="sirkular-mata" style={{ animationDelay: `${i * 3}s` }} d={`M${p.mata.split(" ").join(" L")} Z`} fill="#fff" stroke="#fff" strokeWidth="2.4" strokeLinejoin="round" />
                        </mask>
                    ))}
                </defs>
                {panah.map((p, i) => (
                    <path key={p.d} className="sirkular-panah-utuh" d={p.bentuk} fill="#DFF6E6" mask={`url(#sirkular-mask-${i})`} />
                ))}
            </svg>
            {simpul.map((n, i) => (
                <div key={n.label} aria-hidden="true">
                    <div className="sirkular-simpul" style={{ left: n.labelX, top: n.labelY, width: n.lebar }}>
                        <div className="sirkular-simpul-isi" style={{ animationDelay: `${i * 3}s` }}>
                            <div className="sirkular-kartu">{n.label}</div>
                        </div>
                    </div>
                    {n.ikon && (
                        <div className="sirkular-simpul" style={{ left: n.ikonX, top: n.ikonY }}>
                            <div className="sirkular-simpul-isi" style={{ animationDelay: `${i * 3}s` }}>
                                <div className="sirkular-ikon" style={{ transform: `rotate(${[-2.5, 2, -1.5][i]}deg)`, borderRadius: ["62% 38% 58% 42% / 44% 62% 38% 56%", "40% 60% 45% 55% / 60% 42% 58% 40%", "55% 45% 64% 36% / 42% 58% 42% 58%"][i] }}><IkonArt jenis={n.ikon} ukuran={54} /></div>
                            </div>
                        </div>
                    )}
                </div>
            ))}
            {/* Bawah berganti sesudah animasi menyelesaikan 1 putaran
                penuh (12 detik), baru foto + label hasil berikutnya. */}
            <div className="sirkular-simpul" style={{ left: "50%", top: "90%", width: "52%" }} aria-hidden="true">
                <div className="sirkular-bawah">
                    {hasil.map((h, i) => (
                        <div key={h.label} className="sirkular-kartu sirkular-ganti" style={{ animationDelay: `${i * 12}s` }}>{h.label}</div>
                    ))}
                </div>
            </div>
            <div className="sirkular-tengah" aria-hidden="true">
                {hasil.map((h, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={h.foto} src={h.foto} alt="" className="sirkular-ganti-foto" style={{ animationDelay: `${i * 12}s` }} />
                ))}
            </div>
        </div>
    );
}


/* Diagram versi HP (arahan Ubay 15 Des 2026): grid 2x2 ringkas,
   urutan searah jarum jam — Donatur Berkontribusi (kiri atas) ->
   Pengelolaan transparan dan terukur (kanan atas) -> Masyarakat
   merasakan manfaatnya (kanan bawah, foto + label bergiliran
   PJU/drainase/pengolahan sampah) -> Laporan terbuka (kiri
   bawah). Panah kecil di celah antar kartu. Lingkaran tetap
   dipakai di desktop. */
function AlurGrid() {
    const hasil = [
        { label: "Masyarakat merasakan manfaatnya: PJU", foto: FOTO_PJU },
        { label: "Masyarakat merasakan manfaatnya: drainase", foto: FOTO_DRAINASE },
        { label: "Masyarakat merasakan manfaatnya: pengolahan sampah", foto: FOTO_SAMPAH },
    ];
    const panah = (arah: string) => (
        <span className={`alur-grid-panah alur-grid-panah-${arah}`} aria-hidden="true">
            <svg width="12" height="12" viewBox="0 0 18 18" fill="none">
                <path d="M2.5 9c4-.5 8 .4 12-.2M10.5 4c1.5 1.8 3 3.4 4.6 5-1.7 1.5-3.3 3-4.8 4.6" stroke="#DFF6E6" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
        </span>
    );
    return (
        <div className="alur-grid" role="img" aria-label="Alur bantuan kampung: Donatur Berkontribusi, Pengelolaan transparan dan terukur, Masyarakat merasakan manfaatnya berupa PJU, drainase, dan pengolahan sampah, Laporan terbuka">
            <div className="alur-grid-kartu">
                <span className="alur-grid-ikon" style={{ transform: "rotate(-2.5deg)", borderRadius: "62% 38% 58% 42% / 44% 62% 38% 56%" }}><IkonArt jenis="poin" ukuran={18} /></span>
                <span>Donatur Berkontribusi</span>
            </div>
            <div className="alur-grid-kartu">
                <span className="alur-grid-ikon" style={{ transform: "rotate(2deg)", borderRadius: "40% 60% 45% 55% / 60% 42% 58% 40%" }}><IkonArt jenis="kas" ukuran={18} /></span>
                <span>Pengelolaan transparan dan terukur</span>
            </div>
            <div className="alur-grid-kartu">
                <span className="alur-grid-ikon" style={{ transform: "rotate(-1.5deg)", borderRadius: "55% 45% 64% 36% / 42% 58% 42% 58%" }}><IkonArt jenis="hati" ukuran={18} /></span>
                <span>Laporan terbuka</span>
            </div>
            <div className="alur-grid-kartu">
                <span className="alur-grid-foto" aria-hidden="true">
                    {hasil.map((h, i) => (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={h.foto} src={h.foto} alt="" className="alur-grid-ganti" style={{ animationDelay: `${i * 12}s` }} />
                    ))}
                </span>
                <span className="alur-grid-label-ganti" aria-hidden="true">
                    {hasil.map((h, i) => (
                        <span key={h.label} className="alur-grid-ganti" style={{ animationDelay: `${i * 12}s` }}>{h.label}</span>
                    ))}
                </span>
            </div>
            {panah("kanan")}
            {panah("bawah")}
            {panah("kiri")}
            {panah("atas")}
        </div>
    );
}

interface TentangTabProps {
    onNavigate: (t: TabType) => void;
    testimoni?: Testimoni[];
    transaksi?: Transaksi[];
    onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
}

// Array struktur organisasi telah dipindah ke app/tentang/page.tsx


export default function TentangTab({ onNavigate, testimoni = [], onPaymentSuccess }: TentangTabProps) {
    const [loadingDonasi, setLoadingDonasi] = useState(false);
    const [totalJiwa, setTotalJiwa] = useState<number | null>(null);
    const [pengurusDb, setPengurusDb] = useState<any[]>([]);
    const [showStory, setShowStory] = useState(false);
    const [expandedDonation, setExpandedDonation] = useState<string | null>(null);
    const [selectedDonationMethod, setSelectedDonationMethod] = useState<string | null>(null);
    const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });

    useEffect(() => {
        if (!isSupabaseReady()) return;
        (async () => {
            // Total jiwa dari agregat server; browser tidak menyentuh tabel warga.
            const ringkasan = await fetch("/api/komunitas/ringkasan").then((r) => r.json()).catch(() => null);
            if (ringkasan?.ok) setTotalJiwa(ringkasan.jiwa || 0);

            const pgRes = await supabase.from("pengurus_desa").select("*").order("urutan", { ascending: true });
            if (pgRes.data && pgRes.data.length > 0) {
                setPengurusDb(pgRes.data);
            }
        })();
    }, []);

    const bayarDonasi = async () => {
        const raw = window.prompt(`Berapa nominal donasi yang ingin disalurkan? (Contoh: 50000)\nMinimal: Rp ${DONASI_MINIMUM.toLocaleString("id-ID")}`, "50000");
        if (!raw) return;
        const qty = parseInt(raw.replace(/[^0-9]/g, ''), 10);
        if (isNaN(qty) || qty < DONASI_MINIMUM) {
            alert(`Nominal tidak valid atau kurang dari minimal Rp ${DONASI_MINIMUM.toLocaleString("id-ID")}`);
            return;
        }
        const nama = window.prompt("Nama donatur untuk dicatat di buku kas Transparansi.\nKosongkan bila ingin anonim (tampil sebagai Hamba Allah).", "");
        if (nama === null) return;
        setLoadingDonasi(true);
        try {
            const res = await fetch("/api/midtrans/tokenize", {
                method: "POST",
                headers: { "Content-type": "application/json" },
                body: JSON.stringify({
                    jenis: "donasi",
                    gross_amount: qty,
                    nama: nama.trim(),
                })
            });
            const data = await res.json();
            if (data.token && (window as any).snap) {
                (window as any).snap.pay(data.token, {
                    onSuccess: function (r: any) {
                        alert("Donasi sukses diterima! Dana langsung terdata di transparansi.");
                        if (onPaymentSuccess) onPaymentSuccess(qty, false, data.order_id || r.order_id || "", r.payment_type || "Midtrans");
                    },
                    onPending: function (r: any) { alert("Menunggu status pembayaran donasi."); },
                    onError: function (r: any) { alert("Pembayaran gagal."); }
                });
            } else {
                alert("Server Midtrans belum nyambung! Cek .env di Settings Vercel. (Pesan sistem: " + (data.error || "Missing Token") + ")");
            }
        } catch (e) {
            alert("Error.");
        }
        setLoadingDonasi(false);
    };

    return (
        <div className="pi">

            {/* HERO — hijau Kiva bertekstur, serif hangat, alur sirkular */}
            <section className="hero-section hero-kiva latar-hijau-kiva px-6">
                <div className="hero-kiva-grid">
                    <div className="hero-content hero-kiva-teks">
                        <h1 className="fnt hero-title" style={{
                            fontWeight: 480, lineHeight: 1.02, color: "#FFFDF8", letterSpacing: "-.01em",
                            marginBottom: 4, fontSize: "clamp(44px,6vw,76px)",
                        }}>
                            Ciburial
                        </h1>
                        <h2 className="fnt hero-sub" style={{
                            fontWeight: 480, fontStyle: "italic", color: "#DFF3E4", letterSpacing: "-.01em",
                            marginBottom: 0, fontSize: "clamp(24px,3.4vw,38px)", lineHeight: 1.1,
                        }}>
                            Eco Digital
                        </h2>

                        <div className="hero-divider" style={{
                            height: 3, width: 64, borderRadius: 99, background: "#E4B95C", margin: "24px 0",
                        }} />

                        <p className="fnt hero-tagline mt-4 text-lg md:text-xl" style={{
                            fontWeight: 600, fontStyle: "italic",
                            color: "#E4B95C", lineHeight: 1.55, maxWidth: 520, marginBottom: 0,
                        }}>
                            Transparan. Terukur. Berdampak.
                        </p>
                        <p className="hero-desc mt-5 max-w-xs mx-auto text-base leading-relaxed md:max-w-[520px] md:mx-0" style={{
                            fontWeight: 500,
                            color: "#FFFDF8", marginBottom: 0,
                        }}>
                            Teknologi, lingkungan, dan kolaborasi dalam satu sistem terpadu. Dirancang dengan standar, dijalankan dengan integritas.
                        </p>

                        <div className="hero-cta-baris mt-8" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            <button className="hero-cta-btn"
                                onClick={() => document.getElementById("content-start")?.scrollIntoView({ behavior: "smooth" })}
                                style={{
                                    minHeight: 48, padding: "13px 30px", fontSize: 15, fontWeight: 700, border: "none",
                                    borderRadius: 99, background: "var(--warna-hijau-kiva-gelap)", color: "#FFFDF8",
                                    cursor: "pointer", boxShadow: "0 8px 22px rgba(8,61,35,.35)",
                                    transition: "transform .25s ease, background .25s ease",
                                }}
                                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                            >
                                Jelajahi
                            </button>
                            <button className="hero-cta-btn"
                                onClick={() => setShowStory(true)}
                                style={{
                                    minHeight: 48, padding: "13px 30px", fontSize: 15, fontWeight: 700,
                                    border: "1.5px solid rgba(255,253,248,.7)", borderRadius: 99,
                                    background: "transparent", color: "#FFFDF8", cursor: "pointer",
                                    display: "inline-flex", alignItems: "center", gap: 7,
                                    transition: "transform .25s ease, background .25s ease",
                                }}
                                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; e.currentTarget.style.background = "rgba(255,253,248,.14)"; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; e.currentTarget.style.background = "transparent"; }}
                            >
                                <BookOpen size={15} /> Story
                            </button>
                        </div>
                    </div>

                    <div className="mt-12 md:mt-0">
                        <div className="hidden md:block"><AlurSirkular /></div>
                        <div className="md:hidden"><AlurGrid /></div>
                    </div>
                </div>
            </section>

            {/* DENYUT NADI — Live Community Dashboard */}
            <CommunityDashboard />

            {/* CIBURIAL SMART HUB — DIGITAL SERVICES */}
            <section className="sec latar-terrazzo" style={{ padding: "clamp(36px,6vw,80px) clamp(12px,3vw,28px)" }}>
                <div style={{ maxWidth: 1320, margin: "0 auto" }}>
                    <Reveal>
                        <div style={{ textAlign: "center", marginBottom: 32 }}>
                            <span className="badge-heroic" style={{ padding: "5px 12px", fontSize: 9, borderRadius: 99, background: "rgba(23,138,76,0.1)", color: "#178A4C", border: "1px solid rgba(23,138,76,0.2)", fontWeight: 800, letterSpacing: "0.08em" }}>DIGITAL TRANSFORMATION</span>
                            <h2 className="fnt" style={{ fontSize: "clamp(26px,4.5vw,40px)", fontWeight: 560, color: "#173D29", marginTop: 12, marginBottom: 8, letterSpacing: "-.02em" }}>Ciburial Smart Hub</h2>
                            <p style={{ color: "#5C4A38", fontSize: "clamp(12px,2.5vw,14px)", maxWidth: 500, margin: "0 auto", fontWeight: 500, lineHeight: 1.6 }}>Pusat kendali dan layanan warga berbasis teknologi.</p>
                        </div>
                    </Reveal>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 160px), 1fr))", gap: "clamp(8px, 2vw, 18px)", maxWidth: 1200 }} className="grid-2x3-hub">
                        {[
                            {
                                title: "E-Voting",
                                desc: "Musyawarah digital & aman",
                                icon: <IkonArt jenis="suara" ukuran={36} />,
                                link: "/voting",
                                color: "#178A4C",
                                tag: "MUSYAWARAH",
                                comingSoon: false
                            },
                            {
                                title: "Posyandu Pintar",
                                desc: "Tracking gizi & kesehatan balita",
                                icon: <IkonArt jenis="sehat" ukuran={36} />,
                                link: "/posyandu",
                                color: "#C4533A",
                                tag: "KESEHATAN",
                                comingSoon: false
                            },
                            {
                                title: "Monitoring Ronda",
                                desc: "Keamanan real-time berbasis E-KTP",
                                icon: <IkonArt jenis="ronda" ukuran={36} />,
                                link: "/ronda",
                                color: "#0E4D2E",
                                tag: "KEAMANAN",
                                comingSoon: false
                            },
                            {
                                title: "Zakat Digital",
                                desc: "Cek kewajiban & hak Zakat",
                                icon: <IkonArt jenis="zakat" ukuran={36} />,
                                link: "/zakat",
                                color: "#A9761F",
                                tag: "DKM / SOSIAL",
                                comingSoon: false
                            },
                            {
                                title: "Layanan Aduan",
                                desc: "Lapor masalah fasilitas publik",
                                icon: <IkonArt jenis="aduan" ukuran={36} />,
                                link: "/pengaduan",
                                color: "#3E6B5E",
                                tag: "RESPONS CEPAT",
                                comingSoon: false
                            },
                            {
                                title: "Tukar Poin",
                                desc: "Mini ATM & dompet reward untuk semua layanan",
                                icon: <IkonArt jenis="tukar" ukuran={36} />,
                                link: "/tukar-poin",
                                color: "#A9761F",
                                tag: "ECO-REWARD",
                                comingSoon: false
                            },
                            {
                                title: "Bank Sampah",
                                desc: "Setor sampah terpilah, jadi poin warga",
                                icon: <IkonArt jenis="daur" ukuran={36} />,
                                link: "/bank-sampah",
                                color: "#2E7D4F",
                                tag: "LINGKUNGAN",
                                comingSoon: false
                            },
                            {
                                title: "Learning Hub",
                                desc: "E-Perpus, Lab Komputer & video pelatihan digital",
                                icon: <IkonArt jenis="buku" ukuran={36} />,
                                link: "/learning-hub",
                                color: "#3E6B5E",
                                tag: "PENDIDIKAN",
                                comingSoon: false
                            }
                        ].map((item, i) => (
                            <Reveal key={i} delay={i * 50} direction="up">
                                <a 
                                    href={item.link} 
                                    onClick={() => playSound("tap")}
                                    style={{ textDecoration: "none", color: "inherit", pointerEvents: item.comingSoon ? "none" : "auto", display: "block", height: "100%" }} 
                                    className="hub-card-link"
                                >
                                    <div className="card-heroic" style={{
                                        height: "100%",
                                        padding: "clamp(10px, 2.5vw, 24px) clamp(8px, 2.5vw, 20px)",
                                        background: item.comingSoon ? "linear-gradient(135deg,rgba(250,248,243,.5),rgba(232,245,238,.3))" : "white",
                                        border: `1.5px solid ${item.comingSoon ? "rgba(155,125,76,.2)" : "rgba(0,0,0,0.04)"}`,
                                        display: "flex",
                                        flexDirection: "column",
                                        gap: "clamp(6px, 1.5vw, 12px)",
                                        transition: "all 0.4s cubic-bezier(0.22, 1, 0.36, 1)",
                                        position: "relative",
                                        overflow: "hidden",
                                        opacity: item.comingSoon ? 0.7 : 1,
                                        borderRadius: "clamp(10px, 2vw, 14px)"
                                    }}>
                                        {/* Decorative Gradient Background on Hover */}
                                        <div className="hover-gradient" style={{
                                            position: "absolute",
                                            top: 0, left: 0, width: "100%", height: "3px",
                                            background: `linear-gradient(90deg, transparent, ${item.color}, transparent)`,
                                            opacity: 0.6
                                        }} />

                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 4 }}>
                                            <div style={{
                                                width: "clamp(44px, 10vw, 58px)", height: "clamp(44px, 10vw, 58px)", borderRadius: ["62% 38% 58% 42% / 44% 62% 38% 56%", "40% 60% 45% 55% / 60% 42% 58% 40%", "55% 45% 64% 36% / 42% 58% 42% 58%", "47% 53% 43% 57% / 55% 46% 54% 45%"][i % 4], transform: `rotate(${[-2, 1.6, -1.2, 2.2][i % 4]}deg)`,
                                                background: "#F7EEDD",
                                                display: "flex", alignItems: "center", justifyContent: "center",
                                                boxShadow: `0 6px 16px ${item.color}15`,
                                                color: item.color,
                                                flexShrink: 0
                                            }}>
                                                <span style={{ display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                    {item.icon}
                                                </span>
                                            </div>
                                            {item.comingSoon ? (
                                                <span style={{ fontSize: "clamp(6px, 1.5vw, 7px)", fontWeight: 900, letterSpacing: "0.08em", color: item.color, background: `${item.color}15`, padding: "clamp(2px, 0.5vw, 4px) clamp(4px, 1vw, 8px)", borderRadius: 5, border: `1.5px solid ${item.color}40`, textTransform: "uppercase", flexShrink: 0 }}>Soon</span>
                                            ) : (
                                                <span style={{ fontSize: "clamp(6px, 1.5vw, 7px)", fontWeight: 900, letterSpacing: "0.08em", color: item.color, background: `${item.color}08`, padding: "clamp(2px, 0.5vw, 3px) clamp(4px, 1vw, 8px)", borderRadius: 5, border: `1px solid ${item.color}20`, flexShrink: 0, whiteSpace: "nowrap" }}>{item.tag}</span>
                                            )}
                                        </div>

                                        <div style={{ minHeight: 0 }}>
                                            <h3 style={{ fontSize: "clamp(12px, 3vw, 14px)", fontWeight: 700, color: "#1C3A2B", marginBottom: 2, lineHeight: 1.2 }}>{item.title}</h3>
                                            <p style={{ fontSize: "clamp(10px, 2.5vw, 11px)", color: "#5C4A38", lineHeight: 1.4, fontWeight: 500 }}>{item.desc}</p>
                                        </div>

                                        {!item.comingSoon && (
                                            <div style={{ marginTop: "auto", display: "flex", alignItems: "center", gap: 4, color: item.color, fontSize: "clamp(8px, 2vw, 10px)", fontWeight: 700, letterSpacing: "0.04em" }}>
                                                BUKA <span style={{ transition: "transform 0.3s" }} className="arrow">→</span>
                                            </div>
                                        )}
                                    </div>
                                </a>
                            </Reveal>
                        ))}
                    </div>
                </div>
                <style>{`
 @media (max-width: 768px) {
 .grid-2x3-hub {
 grid-template-columns: repeat(2, 1fr) !important;
 gap: 8px !important;
 }
 .grid-2x3-hub .card-heroic {
 padding: 12px 10px !important;
 }
 }
 @media (max-width: 400px) {
 .grid-2x3-hub {
 grid-template-columns: repeat(2, 1fr) !important;
 gap: 6px !important;
 }
 }
 .hub-card-link:hover .card-heroic {
 transform: translateY(-8px);
 box-shadow: 0 20px 40px rgba(0,0,0,0.08);
 border-color: rgba(23,138,76,0.2);
 }
 .hub-card-link:hover .arrow {
 transform: translateX(4px);
 }
 `}</style>
            </section>


            {/* VISI MISI & STRUKTUR KEPENGURUSAN (Telah dipindah ke halaman /tentang) */}


            {/* TESTIMONI & BERITA SLIDER (Telah dipindah ke halaman Info Harian) */}


            {/* DONASI SPLIT */}
            <section className="sec donasi-section" style={{ padding: "0 clamp(12px,3vw,32px) clamp(48px,8vw,104px)" }}>
                <div style={{ maxWidth: 1320, margin: "0 auto" }}>
                    <Reveal>
                        <div style={{ borderRadius: 28, overflow: "hidden", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 300px),1fr))" }}>
                            <div className="donasi-panel-dark latar-hijau-kiva" style={{ padding: "clamp(32px, 6vw, 60px) clamp(24px, 5vw, 52px)" }}>
                                <div className="dl" />
                                <h2 className="fnt" style={{ fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 560, color: "#FFFDF8", lineHeight: 1.2, letterSpacing: "-.02em", marginBottom: 14 }}>Donasi Kemakmuran<br />Kampung Ciburial</h2>
                                <p style={{ fontSize: "clamp(12px,2.5vw,13px)", lineHeight: 1.75, color: "rgba(255,253,248,.9)", marginBottom: 28 }}>
                                    Dukung inisiatif Balai Warga, Smart Farming, Learning Hub, Smart PJU, dan Internet Desa untuk masa depan Ciburial.
                                </p>

                                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                                    {[
                                        { id: "midtrans", icon: <Smartphone size={24} strokeWidth={1.5} />, l: "QRIS & E-Wallet", s: "Donasi Instan via Midtrans" },
                                        { id: "bank", icon: <Landmark size={24} strokeWidth={1.5} />, l: "Transfer Bank", s: "Rekening Titipan Gotong Royong", rek: SEABANK_REKENING, an: "Ubay Rahmat H", ket: "SeaBank (901)" },
                                        { id: "evm", icon: <Crypto size={24} strokeWidth={1.5} />, l: "Crypto (EVM)", s: "Donasi via Jaringan Blockchain", rek: "0x71723715478b344164e992b49ae1fceb6467888b", an: "EVM Wallet", ket: "ETH, BSC, Polygon, dll" },
                                        { id: "paypal", icon: <img src="https://upload.wikimedia.org/wikipedia/commons/a/a4/Paypal_2014_logo.png" alt="PayPal" width={24} height={24} style={{ objectFit: "contain" }} />, l: "PayPal", s: "Donasi Internasional", rek: "@ciburialecodigital", an: "Akun PayPal Resmi", ket: "Worldwide" }
                                    ].map((m, i) => {
                                        const isExp = expandedDonation === m.id;
                                        return (
                                            <div key={i} style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", transition: "all .3s" }}>
                                                <div
                                                    onClick={() => {
                                                        if (m.id === "midtrans") bayarDonasi();
                                                        else setExpandedDonation(isExp ? null : m.id);
                                                    }}
                                                    style={{ display: "flex", alignItems: "center", gap: 14, padding: "clamp(12px, 3vw, 16px) clamp(16px, 4vw, 20px)", background: isExp ? "rgba(255,255,255,.15)" : "rgba(255,255,255,.06)", cursor: "pointer", transition: "all .2s" }}
                                                    onMouseEnter={e => { if (!isExp) e.currentTarget.style.background = "rgba(255,255,255,.12)"; }}
                                                    onMouseLeave={e => { if (!isExp) e.currentTarget.style.background = "rgba(255,255,255,.06)"; }}
                                                >
                                                    <span style={{ fontSize: 28 }}>{m.icon}</span>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontSize: 14, fontWeight: 800, color: "var(--cr)" }}>{m.l}</div>
                                                        <div style={{ fontSize: 11, color: "rgba(255,253,248,.9)" }}>{m.s}</div>
                                                    </div>
                                                    {m.id !== "midtrans" && (
                                                        <span style={{ fontSize: 12, color: "var(--cr)", transform: isExp ? "rotate(180deg)" : "rotate(0)", transition: "transform .3s" }}>▼</span>
                                                    )}
                                                </div>

                                                {/* Inline Details */}
                                                {isExp && m.rek && (
                                                    <div style={{ background: "white", padding: "clamp(16px, 4vw, 20px)", color: "#000" }}>
                                                        <div style={{ background: "#F3EDDD", padding: "clamp(12px, 3vw, 16px)", borderRadius: 12, border: "1px solid #E6DCC8" }}>
                                                            <div style={{ fontSize: 9, fontWeight: 800, color: "#147A42", marginBottom: 4 }}>{m.id === "bank" ? "NOMOR REKENING" : "WALLET ADDRESS"}</div>
                                                            <div style={{ fontSize: m.id === "bank" ? 22 : 11, fontWeight: 900, fontFamily: "monospace", wordBreak: "break-all", color: "#000" }}>{m.rek}</div>
                                                            <div style={{ fontSize: 9, fontWeight: 800, color: "#71806F", marginTop: 10, marginBottom: 2 }}>{m.id === "bank" ? "ATAS NAMA" : "NETWORK"}</div>
                                                            <div style={{ fontSize: 14, fontWeight: 700, color: "#000" }}>{m.an}</div>
                                                        </div>
                                                        <div style={{ marginTop: 12, fontSize: 11, color: "#0E4D2E", background: "#E4F2E6", padding: "8px 12px", borderRadius: 8, border: "1px solid #BFE6CC", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                            <span> {m.ket}</span>
                                                            <button
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    navigator.clipboard.writeText(m.rek!);
                                                                    alert(" Copied!");
                                                                }}
                                                                style={{ background: "#178A4C", border: "none", color: "white", padding: "4px 10px", borderRadius: 6, fontSize: 10, fontWeight: 700, cursor: "pointer" }}
                                                            >
                                                                SALIN
                                                            </button>
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                                <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
                                    <button onClick={() => onNavigate("transparansi")} style={{ padding: "11px 22px", borderRadius: 99, fontSize: 11, fontWeight: 700, letterSpacing: ".09em", textTransform: "uppercase", border: "1.5px solid rgba(127,199,155,.4)", background: "rgba(127,199,155,.15)", color: "var(--cr)", cursor: "pointer", transition: "all .2s" }}
                                        onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(127,199,155,.25)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(127,199,155,.6)"; }}
                                        onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = "rgba(127,199,155,.15)"; (e.currentTarget as HTMLButtonElement).style.borderColor = "rgba(127,199,155,.4)"; }}
                                    >
                                        Lihat Transparansi Dana →
                                    </button>
                                </div>
                            </div>
                            <div className="donasi-panel-light" style={{ background: "linear-gradient(135deg,rgba(23,138,76,.05) 0%,rgba(127,199,155,.05) 100%)", padding: "clamp(32px, 6vw, 60px) clamp(24px, 5vw, 52px)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".2em", textTransform: "uppercase", color: "#178A4C", marginBottom: 20 }}>Doa untuk Donatur</div>
                                <p dir="rtl" className="fnt" style={{ fontSize: "clamp(18px,4vw,27px)", lineHeight: 1.9, color: "#1C3A2B", fontWeight: 400, marginBottom: 22 }}>
                                    رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ
                                </p>
                                <p style={{ fontSize: 13, fontStyle: "italic", lineHeight: 1.85, color: "#5C4A38", marginBottom: 14 }}>
                                    &quot;Ya Tuhan kami, berilah mereka kebaikan di dunia dan di akhirat, serta lindungilah dari siksa neraka.&quot;
                                </p>
                                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "#178A4C", opacity: .65 }}>QS. Al-Baqarah: 201</span>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* LOKASI KAMPUNG SECTION */}
            <section className="sec latar-terrazzo" style={{ position: "relative", zIndex: 3, borderBottom: "1px solid var(--bo)" }}>
                <div style={{ maxWidth: 1320, margin: "0 auto" }}>
                    <div className="dlc" style={{ marginBottom: "clamp(32px, 5vw, 48px)" }} />
                    <div style={{ textAlign: "center", marginBottom: "clamp(32px, 6vw, 56px)" }}>
                        <h2 className="fnt" style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.15, letterSpacing: "-.02em", marginBottom: 16 }}>
                            Lokasi <span style={{ color: "var(--accent)" }}>Kampung Kami</span>
                        </h2>
                        <p style={{ fontSize: "clamp(13px, 3vw, 15px)", lineHeight: 1.8, color: "var(--ts)", maxWidth: 580, margin: "0 auto" }}>
                            Kunjungi kami di Ciburial Eco Digital dan lihat langsung perkembangan inovasi digital dan lingkungan yang sedang kami bangun secara gotong royong.
                        </p>
                    </div>

                    <Reveal>
                        <div style={{ borderRadius: 28, overflow: "hidden", border: "1px solid var(--bo)", background: "var(--cr)", padding: 8 }}>
                            <div style={{ borderRadius: 20, overflow: "hidden", height: "clamp(300px, 50vh, 500px)", position: "relative", background: "#E6DCC8" }}>
                                <iframe 
                                    src="https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d1978.0147851712545!2d107.5959689!3d-7.4619804!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e6621005a35f463%3A0xe17822ac9dd7c049!2sKp%20ciburial!5e0!3m2!1sid!2sid!4v1781097649864!5m2!1sid!2sid" 
                                    width="100%" 
                                    height="100%" 
                                    style={{ border: 0, display: "block" }} 
                                    allowFullScreen 
                                    loading="lazy" 
                                    referrerPolicy="no-referrer-when-downgrade"
                                    title="Peta Lokasi Ciburial Eco Digital"
                                ></iframe>
                            </div>
                        </div>
                    </Reveal>
                </div>
            </section>

            {/* DONASI DETAIL POPOVER */}
            {selectedDonationMethod && (
                <div
                    style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, zIndex: 10000, background: "rgba(0,0,0,0.15)", backdropFilter: "blur(2px)" }}
                    onClick={() => setSelectedDonationMethod(null)}
                >
                    <div
                        style={{
                            position: "fixed",
                            top: Math.max(10, Math.min(popoverPos.top || 100, window.innerHeight - 320)),
                            left: Math.max(10, Math.min(popoverPos.left || 20, window.innerWidth - 360)),
                            width: "min(340px, 92vw)",
                            maxHeight: "80vh",
                            overflowY: "auto",
                            background: "#FFFFFF",
                            borderRadius: "20px",
                            border: "2px solid #178A4C",
                            boxShadow: "0 25px 50px -12px rgba(0,0,0,0.4)",
                            padding: "24px",
                            zIndex: 10001,
                            color: "#17251D",
                            visibility: selectedDonationMethod ? "visible" : "hidden",
                            opacity: selectedDonationMethod ? 1 : 0,
                            transition: "opacity 0.3s ease"
                        }}
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close Button */}
                        <button
                            onClick={() => setSelectedDonationMethod(null)}
                            style={{ position: "absolute", top: 12, right: 12, width: 28, height: 28, borderRadius: "50%", background: "#E4F2E6", border: "1px solid #E4F2E6", color: "#0E4D2E", fontSize: 14, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: "bold" }}
                        >
                            X
                        </button>

                        {/* Render Berdasarkan ID Metode */}
                        {selectedDonationMethod === "bank" ? (
                            <div style={{ textAlign: "left" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                                    <span style={{ fontSize: 32 }}><Landmark size={32} strokeWidth={1.5} /></span>
                                    <div>
                                        <h3 style={{ fontSize: 18, fontWeight: 800, color: "#1C3A2B", margin: 0 }}>Transfer Bank</h3>
                                        <p style={{ fontSize: 11, color: "#4E5B52", margin: 0 }}>Rekening Titipan Gotong Royong</p>
                                    </div>
                                </div>

                                <div style={{ background: "#FFFDF8", border: "1.5px solid #E6DCC8", borderRadius: 12, padding: 16, marginBottom: 16 }}>
                                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "#147A42", marginBottom: 6 }}>Nomor Rekening (SeaBank)</div>
                                    <div style={{ fontSize: 18, fontWeight: 800, color: "#17251D", fontFamily: "monospace", letterSpacing: "1.5px" }}>{SEABANK_REKENING}</div>

                                    <div style={{ height: "1px", background: "#E6DCC8", margin: "12px 0" }}></div>

                                    <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", color: "#71806F", marginBottom: 4 }}>Atas Nama</div>
                                    <div style={{ fontSize: 14, fontWeight: 700, color: "#17251D" }}>Ubay Rahmat H</div>
                                </div>

                                <div style={{ fontSize: 11, color: "#0E4D2E", background: "#E4F2E6", border: "1px solid #BFE6CC", borderRadius: 8, padding: 10, display: "flex", gap: 8, alignItems: "center" }}>
                                    <span><Lightbulb size={16} strokeWidth={1.5} /></span>
                                    <span>SeaBank (Kode: 901) • Transfer sesama/e-wallet gratis.</span>
                                </div>
                            </div>
                        ) : (
                            <div style={{ padding: "clamp(16px, 4vw, 20px)", textAlign: "center", color: "#6B4A3A", background: "#FAE9E2", borderRadius: 12, border: "1px solid #F3D9CC" }}>
                                <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 8 }}><AlertCircle size={14} style={{ display: "inline", marginRight: 4 }} /> Invalid Method</div>
                                <div style={{ fontSize: 11, color: "#9A7A68" }}>Method: <code style={{ background: "#FAE9E2", padding: "2px 6px", borderRadius: 4 }}>{selectedDonationMethod}</code></div>
                                <div style={{ fontSize: 10, marginTop: 8, color: "#A58B6D" }}>Expected: "bank"</div>
                            </div>
                        )}
                    </div>

                    <style>{`
 @media (max-width: 768px) {
 /* Mobile responsive adjustments handled inline */
 }
 `}</style>
                </div>
            )}
            {/* STORY MODAL */}
            {showStory && (
                <div style={{ position: "fixed", inset: 0, zIndex: 9999, overflowY: "auto", background: "rgba(28,58,43,.7)", backdropFilter: "blur(12px)", padding: "clamp(20px, 5vw, 80px) clamp(12px, 3vw, 20px)", animation: "storyFadeIn .3s ease", display: "block" }}>
                    <div style={{ margin: "0 auto", flexShrink: 0, background: "linear-gradient(135deg,rgba(255,254,249,1) 0%,rgba(232,245,238,1) 100%)", borderRadius: "clamp(16px, 4vw, 24px)", maxWidth: 500, width: "100%", border: "1px solid rgba(23,138,76,.2)", boxShadow: "0 24px 64px rgba(28,58,43,.3)", position: "relative", animation: "storySlideUp .4s cubic-bezier(.22,1,.36,1)" }}>

                        {/* Header / Cover */}
                        <div style={{ height: "clamp(100px, 20vw, 160px)", background: "linear-gradient(135deg,#1C3A2B 0%,#178A4C 100%)", position: "relative", borderRadius: "clamp(16px, 4vw, 24px) clamp(16px, 4vw, 24px) 0 0" }}>
                            <div style={{ position: "absolute", top: "clamp(12px, 3vw, 20px)", right: "clamp(12px, 3vw, 20px)" }}>
                                <button onClick={() => setShowStory(false)} style={{ width: "clamp(28px, 7vw, 36px)", height: "clamp(28px, 7vw, 36px)", borderRadius: "50%", background: "rgba(255,255,255,.2)", border: "none", color: "white", fontSize: "clamp(14px, 3.5vw, 18px)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(4px)", transition: "background .2s" }} onMouseEnter={e => e.currentTarget.style.background = "rgba(255,255,255,.4)"} onMouseLeave={e => e.currentTarget.style.background = "rgba(255,255,255,.2)"}>X</button>
                            </div>
                            <div style={{ position: "absolute", bottom: "clamp(-24px, -6vw, -40px)", left: "clamp(20px, 5vw, 40px)", width: "clamp(50px, 14vw, 80px)", height: "clamp(50px, 14vw, 80px)", borderRadius: "clamp(12px, 3vw, 20px)", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "clamp(30px, 8vw, 50px)", overflow: "hidden", border: "3px solid #FFFDF8", boxShadow: "0 8px 24px rgba(28,58,43,.15)" }}>
                                <Image src="/founder.png" alt="Ubay Rahmat H." fill sizes="(max-width: 768px) 14vw, 80px" style={{ objectFit: "cover", objectPosition: "top" }} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<div style="width:100%;height:100%;background:#7FC79B;display:flex;align-items:center;justify-content:center;color:white;font-size:40px;"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg></div>'; }} />
                            </div>
                        </div>

                        {/* Body */}
                        <div style={{ padding: "clamp(28px, 7vw, 50px) clamp(16px, 4vw, 40px) clamp(20px, 5vw, 40px)" }}>
                            <div style={{ fontSize: "clamp(9px, 2.5vw, 11px)", fontWeight: 700, letterSpacing: ".15em", textTransform: "uppercase", color: "#178A4C", marginBottom: "clamp(4px, 1.5vw, 8px)" }}>The Origin Story</div>
                            <h3 className="fnt" style={{ fontSize: "clamp(20px, 5vw, 32px)", fontWeight: 560, color: "#173D29", lineHeight: 1.2, letterSpacing: "-.02em", marginBottom: "clamp(14px, 4vw, 24px)" }}>Dari Pelosok Garut Menuju Masa Depan</h3>

                            <div style={{ fontSize: "clamp(11px, 3vw, 14px)", lineHeight: 1.7, color: "#5C4A38", display: "flex", flexDirection: "column", gap: "clamp(10px, 3vw, 16px)" }}>
                                <p style={{ margin: 0 }}>Semua berawal dari satu pertanyaan sederhana: kenapa potensi lokal yang begitu besar justru tertinggal oleh perkembangan zaman?</p>
                                <p style={{ margin: 0 }}>Kami tidak menunggu jawaban. Kami mulai membangun.</p>
                                <p style={{ margin: 0 }}><strong>Ciburial Eco Digital</strong> hadir sebagai jembatan antara kearifan lokal dan teknologi modern — membawa sistem yang transparan, terstruktur, dan berdampak nyata bagi masyarakat.</p>
                                <p style={{ margin: 0 }}>Kami percaya masa depan tidak hanya milik kota besar. Masa depan bisa dibangun dari desa — oleh mereka yang berani memulai.</p>
                                <div style={{ background: "linear-gradient(135deg,rgba(23,138,76,.08),rgba(23,138,76,.03))", padding: "clamp(10px, 3vw, 16px) clamp(12px, 3.5vw, 20px)", borderRadius: "clamp(8px, 2vw, 12px)", borderLeft: "3px solid #178A4C", fontStyle: "italic", fontWeight: 500, color: "#1C3A2B", marginTop: "clamp(4px, 1.5vw, 8px)" }}>
                                    &ldquo;Start small. Build real. Create impact.&rdquo;
                                </div>
                            </div>

                            <div style={{ marginTop: "clamp(16px, 5vw, 32px)", display: "flex", alignItems: "center", gap: "clamp(10px, 3vw, 16px)", borderTop: "1px solid rgba(23,138,76,.1)", paddingTop: "clamp(14px, 4vw, 24px)" }}>
                                <div>
                                    <div style={{ fontSize: "clamp(12px, 3.5vw, 15px)", fontWeight: 800, color: "#17251D" }}>Ubay Rahmat H.</div>
                                    <div style={{ fontSize: "clamp(9px, 2.5vw, 11px)", fontWeight: 700, color: "#178A4C", letterSpacing: ".05em", textTransform: "uppercase", marginTop: 2 }}>Founder & Builder</div>
                                </div>
                                <div style={{ marginLeft: "auto" }}>
                                    <span className="fnt" style={{ fontSize: "clamp(20px, 6vw, 32px)", color: "rgba(184,148,63,.4)", fontStyle: "italic", fontWeight: 200, letterSpacing: "-.02em" }}>Ciburial</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
 @keyframes storyFadeIn { from { opacity: 0 } to { opacity: 1 } }
 @keyframes storySlideUp { from { opacity: 0; transform: translateY(30px) scale(0.95); } to { opacity: 1; transform: translateY(0) scale(1); } }
 `}</style>
        </div>
    );
}
