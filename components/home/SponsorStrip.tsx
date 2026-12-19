"use client";
import { useEffect, useState } from "react";
import { urlAman } from "@/lib/url-aman";
import { useBahasa, t as teks } from "@/lib/bahasa";

/* Panel sponsor di atas footer (arahan Ubay 17 Des 2026):
   model panel mitra Kiva, putih senada footer. Tulisan
   Didukung oleh di tengah, logo sponsor warna aslinya
   (tidak diputihkan), nama perusahaan kecil di bawah logo.
   Sponsor pertama
   IYS Works tampil bawaan; sponsor berikutnya ditambah admin
   lewat /admin/sponsor (tabel `sponsor`), dimuat malas dari
   /api/sponsor. */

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
        let sudah = false;
        const muat = () => {
            if (sudah) return;
            sudah = true;
            fetch("/api/sponsor")
                .then((r) => r.json())
                .then((d) => {
                    if (hidup && d?.ok && Array.isArray(d.sponsor) && d.sponsor.length > 0) {
                        setSponsor(d.sponsor);
                    }
                })
                .catch(() => { /* bawaan tetap tampil */ });
        };
        // Panel ada di atas footer: ambil data saat mendekati
        // layar saja, jangan berebut jaringan dengan hero.
        const el = document.getElementById("panel-sponsor");
        if (!el || typeof IntersectionObserver === "undefined") {
            const t = setTimeout(muat, 4000);
            return () => { hidup = false; clearTimeout(t); };
        }
        const pengamat = new IntersectionObserver((entri) => {
            if (entri.some((e) => e.isIntersecting)) { muat(); pengamat.disconnect(); }
        }, { rootMargin: "600px" });
        pengamat.observe(el);
        return () => { hidup = false; pengamat.disconnect(); };
    }, []);

    const judul = teks(bahasa, "Didukung oleh", "Supported by");

    return (
        <section
            id="panel-sponsor"
            aria-label={judul}
            style={{
                background: "var(--warna-permukaan)",
                borderTop: "1px solid var(--warna-garis)",
                color: "var(--warna-utama)",
                fontFamily: "var(--font-dm-sans,'DM Sans'),sans-serif",
            }}
        >
            <div style={{
                maxWidth: 1100, margin: "0 auto",
                padding: "clamp(34px,7vw,54px) clamp(18px,5vw,40px) clamp(38px,7vw,58px)",
                textAlign: "center",
            }}>
                <h2
                    className="fnt"
                    style={{
                        margin: "0 0 clamp(14px,4vw,20px)",
                        fontSize: "calc(clamp(17px,4.5vw,21px) + 0.5px)",
                        fontWeight: 560,
                        lineHeight: 1.15,
                        letterSpacing: "-.02em",
                        color: "var(--warna-utama)",
                    }}
                >
                    {judul}
                </h2>
                {/* Sel sama lebar + baris terakhir di tengah: simetris
                    otomatis untuk sponsor berapa pun (arahan Ubay). */}
                <div style={{
                    display: "flex", alignItems: "flex-start", justifyContent: "center",
                    gap: "clamp(20px,6vw,56px)", flexWrap: "wrap",
                }}>
                    {sponsor.map((s) => {
                        const isi = (
                            <>
                                {/* Logo warna aslinya di atas panel putih,
                                    tidak diputihkan (arahan Ubay). */}
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={urlAman(s.logo_url)}
                                    alt={`Logo ${s.nama}`}
                                    width={220}
                                    height={161}
                                    loading="lazy"
                                    decoding="async"
                                    style={{
                                        height: "clamp(40px,11vw,54px)",
                                        width: "auto",
                                        maxWidth: "min(56vw,150px)",
                                        display: "block",
                                        objectFit: "contain",
                                    }}
                                />
                                {s.perusahaan && (
                                    <span style={{
                                        fontSize: 11.5, fontWeight: 600, letterSpacing: ".035em",
                                        color: "var(--warna-teks-lembut)", lineHeight: 1.35,
                                        textAlign: "center",
                                    }}>
                                        {s.perusahaan}
                                    </span>
                                )}
                            </>
                        );
                        const gaya: React.CSSProperties = {
                            display: "flex", flexDirection: "column", alignItems: "center", gap: 9,
                            textDecoration: "none", minHeight: 44, justifyContent: "flex-start",
                            width: 160, maxWidth: "42vw", flex: "0 1 160px",
                        };
                        return s.tautan ? (
                            <a key={s.id ?? s.nama} href={urlAman(s.tautan) || "#"} target="_blank" rel="noreferrer"
                                aria-label={`${s.nama}${s.perusahaan ? ` — ${s.perusahaan}` : ""}`} style={gaya}>
                                {isi}
                            </a>
                        ) : (
                            <span key={s.id ?? s.nama} style={gaya}>{isi}</span>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
