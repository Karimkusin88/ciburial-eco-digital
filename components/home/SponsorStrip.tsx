"use client";
import { useEffect, useState } from "react";
import { useBahasa, t as teks } from "@/lib/bahasa";

/* Strip sponsor di dashboard utama (arahan Ubay 17 Des 2026):
   kecil dan ramping di bawah strip data kampung, tidak mengganggu
   beranda yang sudah disetujui. Sponsor pertama IYS Works tampil
   bawaan; sponsor berikutnya ditambah admin lewat /admin/sponsor
   (tabel `sponsor`), dimuat malas dari /api/sponsor. */

export interface Sponsor {
    id?: string;
    nama: string;
    perusahaan: string;
    logo_url: string;
    tautan: string;
}

const SPONSOR_BAWAAN: Sponsor[] = [{
    nama: "IYS Works",
    perusahaan: "PT Intikarya Yasa Sejahtera",
    logo_url: "/sponsor-iys-works.png",
    tautan: "https://www.iys.works",
}];

export default function SponsorStrip() {
    const [bahasa] = useBahasa();
    const [sponsor, setSponsor] = useState<Sponsor[]>(SPONSOR_BAWAAN);

    useEffect(() => {
        let hidup = true;
        const muat = () => {
            fetch("/api/sponsor")
                .then((r) => r.json())
                .then((d) => {
                    if (hidup && d?.ok && Array.isArray(d.sponsor) && d.sponsor.length > 0) {
                        setSponsor(d.sponsor);
                    }
                })
                .catch(() => { /* bawaan tetap tampil */ });
        };
        const t = setTimeout(muat, 1200);
        return () => { hidup = false; clearTimeout(t); };
    }, []);

    return (
        <section
            aria-label={teks(bahasa, "Didukung oleh", "Supported by")}
            style={{
                background: "var(--warna-permukaan-lembut)",
                borderBottom: "1px solid var(--bo)",
                fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
            }}
        >
            <div style={{
                maxWidth: 1100, margin: "0 auto",
                padding: "10px clamp(12px,3vw,32px) 12px",
                display: "flex", alignItems: "center", justifyContent: "center",
                gap: "clamp(14px,4vw,36px)", flexWrap: "wrap",
            }}>
                <span style={{
                    fontSize: 10, fontWeight: 800, letterSpacing: ".16em",
                    textTransform: "uppercase", color: "var(--warna-teks-samar)",
                    whiteSpace: "nowrap",
                }}>
                    {teks(bahasa, "Didukung oleh", "Supported by")}
                </span>
                {sponsor.map((s) => {
                    const isi = (
                        <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                                src={s.logo_url}
                                alt={`Logo ${s.nama}`}
                                width={220}
                                height={161}
                                loading="lazy"
                                decoding="async"
                                style={{ height: 42, width: "auto", display: "block", objectFit: "contain" }}
                            />
                            {s.perusahaan && (
                                <span style={{
                                    fontSize: 9.5, fontWeight: 600, letterSpacing: ".04em",
                                    color: "var(--warna-teks-samar)", lineHeight: 1.2, textAlign: "center",
                                }}>
                                    {s.perusahaan}
                                </span>
                            )}
                        </>
                    );
                    const gaya: React.CSSProperties = {
                        display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
                        textDecoration: "none", minHeight: 44, justifyContent: "center",
                    };
                    return s.tautan ? (
                        <a key={s.id ?? s.nama} href={s.tautan} target="_blank" rel="noreferrer"
                            aria-label={`${s.nama}${s.perusahaan ? ` — ${s.perusahaan}` : ""}`} style={gaya}>
                            {isi}
                        </a>
                    ) : (
                        <span key={s.id ?? s.nama} style={gaya}>{isi}</span>
                    );
                })}
            </div>
        </section>
    );
}
