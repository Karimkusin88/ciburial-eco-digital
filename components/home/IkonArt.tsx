/* Ikon art gambar tangan model Kiva, disempurnakan 15 Des 2026.
   Dipakai hero (diagram) dan bagian bawah beranda; file sendiri
   supaya bagian bawah bisa dimuat terpisah dari JS awal. */
export default function IkonArt({ jenis, ukuran = 31.5 }: { jenis: string; ukuran?: number }) {
    const g = "#2E7D4F", gt = "#0E4D2E", a = "#C9A961", kr = "#FFF6E3", sg = "#8FD0A8", tr = "#C9A961";
    const garis = { stroke: gt, strokeWidth: 3, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    const putar: Record<string, number> = { poin: -3, kas: 2.5, hati: -2, suara: -2.5, sehat: 2, ronda: -1.5, zakat: 2, aduan: -3, buku: 1.5, tunas: -2, daur: 2, tukar: -2, masjid: 1 };
    const isi: Record<string, React.ReactNode> = {
        /* Koin di atas telapak tangan terbuka: donatur memberi */
        poin: (<>
            <path d="M24.6 5.8c6.8-.7 12.4 4.6 12.1 11.2-.3 6.4-5.9 11.3-12.5 10.9C17.7 27.5 13 22.4 13.6 16.1 14.1 10.3 18.3 6.4 24.6 5.8Z" fill={a} {...garis} strokeWidth={3.4} />
            <g fill={gt}>
              <path d="M31.5 18.7a7.4 7.4 0 0 1-5.7 5.7l-.5-2.5a4.9 4.9 0 0 0 3.6-3.1Z" />
              <path d="M22.3 24.4a7.4 7.4 0 0 1-5.7-5.7l2.5-.5a4.9 4.9 0 0 0 3.1 3.6Z" />
              <path d="M16.6 15.2a7.4 7.4 0 0 1 5.7-5.7l.5 2.5a4.9 4.9 0 0 0-3.6 3.1Z" />
              <path d="M25.8 9.5a7.4 7.4 0 0 1 5.7 5.7l-2.5.5a4.9 4.9 0 0 0-3.1-3.6Z" />
            </g>
            <circle cx="24.1" cy="16.9" r="1.5" fill="#E4B95C" />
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
            <g fill={gt}><path d="M30.6 17.2a6.3 6.3 0 0 1-4.9 4.9l-.4-2.1a4.2 4.2 0 0 0 3-2.7Z"/><path d="M22.7 22.1a6.3 6.3 0 0 1-4.9-4.9l2.1-.4a4.2 4.2 0 0 0 2.7 3Z"/><path d="M17.8 14.2a6.3 6.3 0 0 1 4.9-4.9l.4 2.1a4.2 4.2 0 0 0-3 2.7Z"/><path d="M25.7 9.3a6.3 6.3 0 0 1 4.9 4.9l-2.1.4a4.2 4.2 0 0 0-2.7-3Z"/></g><circle cx="24.2" cy="15.7" r="1.2" fill="#E4B95C"/>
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
            <path d="M10.4 21.4c9.1-.8 18.3.5 27.4-.4.5 6.3.1 12.6.6 18.9-9.2.9-18.5-.5-27.7.4.3-6.3-.5-12.6-.3-18.9Z" fill="#DDEBD2" {...garis} strokeWidth={3.3} />
            <path d="M8 14.4c10.6-.9 21.3.6 31.9-.4.4 2.7.1 5.3.5 8-10.7 1-21.4-.6-32.1.4.2-2.7-.4-5.3-.3-8Z" fill={a} {...garis} strokeWidth={3.3} />
            <path d="M24.1 14.2c.3 8.5-.3 17 .3 25.5" fill="none" stroke="#B9822E" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M24 14c-4.7.4-8.3-1.7-8.6-4.9-.3-3.1 3.3-4.9 5.9-3.1 1.9 1.3 2.7 4.2 2.7 8Zm.2 0c4.7.4 8.3-1.7 8.6-4.9.3-3.1-3.3-4.9-5.9-3.1-1.9 1.3-2.7 4.2-2.7 8Z" fill={kr} {...garis} strokeWidth={3} />
            <g fill={gt}>
              <path d="M30.7 32.3a6.6 6.6 0 0 1-5.1 5.1l-.5-2.2a4.4 4.4 0 0 0 3.2-2.8Z" />
              <path d="M22.4 37.4a6.6 6.6 0 0 1-5.1-5.1l2.2-.5a4.4 4.4 0 0 0 2.8 3.2Z" />
              <path d="M17.3 29.1a6.6 6.6 0 0 1 5.1-5.1l.5 2.2a4.4 4.4 0 0 0-3.2 2.8Z" />
              <path d="M25.6 24a6.6 6.6 0 0 1 5.1 5.1l-2.2.5a4.4 4.4 0 0 0-2.8-3.2Z" />
            </g>
            <circle cx="24" cy="30.7" r="1.3" fill="#E4B95C" />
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

