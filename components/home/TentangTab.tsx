"use client";
import { BookOpen, Smartphone, Landmark, Lightbulb, AlertCircle, Coins } from "@/components/ui/IkonTangan";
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


/* Ikon art gambar tangan (model ilustrasi Kiva): garis tangan tidak
   sempurna, isi warna datar sedikit bergeser dari garisnya, palet
   Ciburial hijau/amber/terracotta/sage/krem. Gambar SVG sendiri. */
function IkonArt({ jenis, ukuran = 30 }: { jenis: string; ukuran?: number }) {
    const g = "#178A4C", gt = "#0E4D2E", a = "#E4B95C", t = "#C96F4A", sg = "#7FC79B", kr = "#FFF6E3";
    const garis = { stroke: gt, strokeWidth: 2.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
    const isi: Record<string, React.ReactNode> = {
        tunas: (<><path d="M23.5 43c.8-6 .4-11 1.2-16.5" fill="none" {...garis} /><path d="M24.5 28.5C18 29 11.5 24 10 15.5c7-1 13 3.5 14.5 13Z" fill={sg} {...garis} /><path d="M25 25c1-8 6.5-13 14.5-14 .5 8-5 14-14.5 14Z" fill={g} {...garis} /><path d="M11 44.5c8-1.2 17 .8 25.5-.5" fill="none" stroke={t} strokeWidth="3.4" strokeLinecap="round" /></>),
        daur: (<><path d="M13.5 19.5C17 12 27 9.5 34 14l4.5 4" fill="none" stroke={g} strokeWidth="4.6" strokeLinecap="round" /><path d="M39.5 7.5c.3 3.8.2 7-.5 10.5-3.5-.8-6.8-1-10.2-.8" fill="none" stroke={g} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" /><path d="M34.5 31C31 38.5 21 41 14 36.5L9.5 32.5" fill="none" stroke={a} strokeWidth="4.6" strokeLinecap="round" /><path d="M8.5 42.5c-.3-3.8-.2-7 .5-10.5 3.5.8 6.8 1 10.2.8" fill="none" stroke={a} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" /></>),
        buku: (<><path d="M10.5 9.5c4-1 8.5-.8 12.5.5v31c-4-1.3-8.5-1.5-12.5-.5Z" fill={t} {...garis} /><path d="M25 10c4-1.3 8.5-1.5 12.5-.5v31c-4-1-8.5-.8-12.5.5Z" fill={a} {...garis} /><path d="M14.5 16.5c2 .2 4 0 5.5-.5M14.5 22.5c2 .2 4 0 5.5-.5M28.5 16c2 .5 4 .7 5.5.5M28.5 22c2 .5 4 .7 5.5.5" fill="none" stroke={kr} strokeWidth="2.6" strokeLinecap="round" /></>),
        hati: (<><path d="M24.5 42.5C15 36 8 29.5 8.5 20.5 9 13 16.5 10 21 14c1.8 1.6 3 3.8 3.5 5.5.8-2 2.2-4.2 4.5-5.8 5-3.5 11.5.5 11 7.3-.6 8.8-8 15-15.5 21.5Z" fill={a} {...garis} /><path d="M15 17.5c-1.8 1.2-2.8 3-2.6 5" fill="none" stroke={kr} strokeWidth="2.8" strokeLinecap="round" /></>),
        suara: (<><path d="M9 23.5c10-1 21 .8 30.5-.5v17c-10 1.2-20.5-.6-30.5.5Z" fill={g} {...garis} /><path d="M15.5 22.5c5.5-.8 11.5.4 17-.3" fill="none" {...garis} strokeWidth={3.4} /><path d="M19.5 7c3.2-.6 6.8-.4 10 .3l-1.8 13.5c-2 .6-4.2.5-6.2-.2Z" fill={kr} {...garis} /><path d="M17.5 32.5c1.6 1.8 3 3.2 4.2 4.3 2.8-3 5.8-5.8 8.8-8.3" fill="none" stroke={kr} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" /></>),
        sehat: (<><path d="M24 7.5c9.5-.5 17 7 16.5 16.5C40 33.5 32.5 40.5 23.5 40 14 39.5 7.5 32 8 23 8.5 14 15 8 24 7.5Z" fill={t} {...garis} /><path d="M24.2 15.5c.3 6-.2 12 .3 18M15.5 24.2c6-.3 12 .2 17.5-.3" fill="none" stroke={kr} strokeWidth="5.4" strokeLinecap="round" /></>),
        ronda: (<><path d="M24.5 5.5c4.8 2.4 9.8 4.2 14.8 5.5.5 7.5-.3 14-3.8 19.5-2.8 4.5-6.8 8-11.5 10.5-4.5-2.8-8.3-6.5-10.8-11C10.5 24.5 9.8 18 10.5 11c4.8-1.5 9.5-3.3 14-5.5Z" fill={gt} {...garis} /><path d="M31.5 15c-4.8 1-7.5 5.5-6.5 10 .8 4 4.3 6.8 8.5 7-2.8 2.3-7 2.5-10.2.5-4.5-2.8-5.5-9-2.3-13.3 2.5-3.3 6.8-4.8 10.5-4.2Z" fill={a} /></>),
        zakat: (<><path d="M8.5 29.5c4.5 6.5 10 10 15.8 10.2 5.5.2 11-3.2 15.2-9.7l-3.8-5.8c-3.2 3.8-7 5.8-11.5 5.8s-8.5-2.2-11.8-6Z" fill={t} {...garis} /><path d="M24.5 7.8c4.8.3 8.3 4 8 8.7-.3 4.5-4.2 7.8-8.8 7.5-4.5-.3-7.8-4-7.5-8.5.3-4.5 3.8-8 8.3-7.7Z" fill={a} {...garis} /><path d="M24.3 12c.2 3.5-.2 7 .2 10.5M20.8 14.3c1.5-1.3 5.8-1.2 7 .3M20.8 19.3c1.5-1.3 5.8-1.2 7 .3" fill="none" stroke={gt} strokeWidth="2.2" strokeLinecap="round" /></>),
        aduan: (<><path d="M9 20.5v9.5l22.5 9.5c.8-9 .5-19-.5-28.5Z" fill={a} {...garis} /><path d="M14.5 31.5c.3 2.8.2 5-.3 7.5a4 4 0 0 0 8 .5c.3-2.3.2-4.5-.3-6.8" fill={t} {...garis} /><path d="M37.5 18.5c2.3 4 2.5 9 .3 13.5" fill="none" stroke={g} strokeWidth="3.8" strokeLinecap="round" /></>),
        poin: (<><path d="M18.5 19.5c5.8-.3 10.5 4.2 10.3 10-.2 5.5-4.8 10-10.5 9.8-5.5-.2-9.8-4.8-9.5-10.3.2-5.5 4.2-9.3 9.7-9.5Z" fill={a} {...garis} /><path d="M32.5 7.8c5.8-.3 10.3 4.2 10 9.8-.2 5.5-4.8 9.8-10.3 9.5-5.5-.2-9.5-4.8-9.3-10.3.3-5.3 4-8.8 9.6-9Z" fill={sg} {...garis} /><path d="M32.3 12.3l1.7 3.7 4 .7-3 2.8.8 4-3.6-2-3.5 2 .7-4-3-2.9 4-.6Z" fill={kr} stroke={gt} strokeWidth="1.8" strokeLinejoin="round" /></>),
        kas: (<><path d="M12 8.5c8-1 17 .5 25-.3v32.5c-8.3.8-17-.7-25 .3Z" fill={kr} {...garis} /><path d="M17.5 16.5c4.5-.5 9.5.3 14-.3M17.5 23.5c4.5-.5 9.5.3 14-.3M17.5 30.5c2.8-.3 5.5.2 8-.2" fill="none" stroke={g} strokeWidth="3.2" strokeLinecap="round" /><path d="M33.5 28.5c3.8.2 6.5 3.2 6.3 7-.2 3.5-3.2 6.3-7 6-3.5-.2-6-3.2-5.8-6.8.3-3.5 3-6.5 6.5-6.2Z" fill={a} {...garis} /></>),
        tukar: (<><path d="M9.5 18.5c10-1 20.5.8 30-.5l-3.8 19.5a4.5 4.5 0 0 1-4.5 3.5H17.8a4.5 4.5 0 0 1-4.5-3.8Z" fill={t} {...garis} /><path d="M17.5 18.3c2.3-3.5 4.7-6.8 7.2-9.8 2.3 3.2 4.5 6.5 6.8 9.8" fill="none" {...garis} strokeWidth={3.6} /><path d="M18.5 27.5c4-.5 8.5.3 12.5-.3" fill="none" stroke={kr} strokeWidth="3.6" strokeLinecap="round" /></>),
    };
    return (
        <svg width={ukuran} height={ukuran} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
            {isi[jenis] ?? isi.hati}
        </svg>
    );
}

/* Diagram alur sirkular rasa Kiva: simpul diam di tempat, panah
   melengkung antar simpul tergambar bergantian mengikuti alur
   setor sampah -> jadi poin -> tukar kebutuhan -> kas tercatat,
   foto kampung di tengah berganti halus berkala. Tidak lebay. */
function AlurSirkular() {
    const simpul = [
        { label: "Warga menyetor sampah", ikon: "daur", x: "50%", y: "4%" },
        { label: "Jadi poin", ikon: "poin", x: "96%", y: "50%" },
        { label: "Tukar kebutuhan", ikon: "tukar", x: "50%", y: "96%" },
        { label: "Kas tercatat", ikon: "kas", x: "4%", y: "50%" },
    ];
    const foto = ["/padi.jpeg", "/sawah.jpeg", "/anyaman-bambu.jpg"];
    return (
        <div className="sirkular" role="img" aria-label="Alur berputar: warga menyetor sampah, jadi poin, tukar kebutuhan, kas tercatat, kembali ke warga">
            <svg className="sirkular-svg" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="41" fill="none" stroke="rgba(255,253,248,.35)" strokeWidth="0.7" strokeDasharray="2.4 2.2" />
                {[0, 90, 180, 270].map((deg, i) => (
                    <g key={deg} transform={`rotate(${deg} 50 50)`}>
                        <path className="sirkular-panah" style={{ animationDelay: `${i * 3}s` }} d="M65.4 12 A41 41 0 0 1 88 34.6" fill="none" stroke="#FFE9A8" strokeWidth="1.6" strokeLinecap="round" />
                        <path className="sirkular-mata" style={{ animationDelay: `${i * 3}s` }} d="M84.6 28.6 L89.6 36.4 L81.4 35.2 Z" fill="#FFE9A8" />
                    </g>
                ))}
            </svg>
            {simpul.map((n, i) => (
                <div key={n.label} className="sirkular-simpul" style={{ left: n.x, top: n.y }} aria-hidden="true">
                    <div className="sirkular-simpul-isi" style={{ animationDelay: `${i * 3}s` }}>
                        <div className="sirkular-ikon"><IkonArt jenis={n.ikon} ukuran={34} /></div>
                        <div className="sirkular-kartu">{n.label}</div>
                    </div>
                </div>
            ))}
            <div className="sirkular-tengah" aria-hidden="true">
                {foto.map((src, i) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={src} src={src} alt="" style={{ animationDelay: `${-i * 6}s` }} />
                ))}
            </div>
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
        setLoadingDonasi(true);
        try {
            const res = await fetch("/api/midtrans/tokenize", {
                method: "POST",
                headers: { "Content-type": "application/json" },
                body: JSON.stringify({
                    jenis: "donasi",
                    gross_amount: qty,
                    item_details: [{ id: "dn-custom", price: qty, quantity: 1, name: "Donasi Ciburial Eco-Digital" }]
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
            <section className="hero-section hero-kiva latar-hijau-kiva">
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
                            Eco-Digital Village
                        </h2>

                        <div className="hero-divider" style={{
                            height: 3, width: 64, borderRadius: 99, background: "#E4B95C", margin: "24px 0",
                        }} />

                        <p className="fnt" style={{
                            fontSize: "clamp(16px,2vw,20px)", fontWeight: 500, fontStyle: "italic",
                            color: "rgba(255,253,248,.94)", lineHeight: 1.55, maxWidth: 520, marginBottom: 12,
                        }}>
                            Inovasi Desa Mandiri Berbasis Kearifan Lokal dan Teknologi Tepat Guna
                        </p>
                        <p style={{
                            maxWidth: 520, fontSize: "clamp(13px,1.6vw,15px)", fontWeight: 500,
                            lineHeight: 1.8, color: "rgba(255,253,248,.88)", marginBottom: 24,
                        }}>
                            Memutus rantai ketertinggalan dengan{" "}
                            <strong style={{ color: "#FFE9A8", fontWeight: 700 }}>digitalisasi hasil bumi</strong>,{" "}
                            <strong style={{ color: "#FFE9A8", fontWeight: 700 }}>ekosistem sirkular</strong>, dan{" "}
                            <strong style={{ color: "#FFE9A8", fontWeight: 700 }}>generasi muda yang melek teknologi</strong>.
                        </p>

                        <div className="hero-cta-baris" style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                            <button
                                onClick={() => document.getElementById("content-start")?.scrollIntoView({ behavior: "smooth" })}
                                style={{
                                    minHeight: 48, padding: "13px 30px", fontSize: 12, fontWeight: 800,
                                    letterSpacing: ".08em", textTransform: "uppercase", border: "none",
                                    borderRadius: 99, background: "var(--warna-hijau-kiva-gelap)", color: "#FFFDF8",
                                    cursor: "pointer", boxShadow: "0 8px 22px rgba(8,61,35,.35)",
                                    transition: "transform .25s ease, background .25s ease",
                                }}
                                onMouseEnter={e => { e.currentTarget.style.transform = "translateY(-2px)"; }}
                                onMouseLeave={e => { e.currentTarget.style.transform = "translateY(0)"; }}
                            >
                                Jelajahi
                            </button>
                            <button
                                onClick={() => setShowStory(true)}
                                style={{
                                    minHeight: 48, padding: "13px 30px", fontSize: 12, fontWeight: 800,
                                    letterSpacing: ".08em", textTransform: "uppercase",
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

                    <AlurSirkular />
                </div>
            </section>

            {/* DENYUT NADI — Live Community Dashboard */}
            <CommunityDashboard />

            {/* CIBURIAL SMART HUB — DIGITAL SERVICES */}
            <section className="sec" style={{ padding: "clamp(36px,6vw,80px) clamp(12px,3vw,28px)", background: "linear-gradient(180deg, rgba(228,242,230,0.65) 0%, #FAF6EC 100%)" }}>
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
                                icon: <IkonArt jenis="suara" ukuran={32} />,
                                link: "/voting",
                                color: "#178A4C",
                                tag: "MUSYAWARAH",
                                comingSoon: false
                            },
                            {
                                title: "Posyandu Pintar",
                                desc: "Tracking gizi & kesehatan balita",
                                icon: <IkonArt jenis="sehat" ukuran={32} />,
                                link: "/posyandu",
                                color: "#C4533A",
                                tag: "KESEHATAN",
                                comingSoon: false
                            },
                            {
                                title: "Monitoring Ronda",
                                desc: "Keamanan real-time berbasis E-KTP",
                                icon: <IkonArt jenis="ronda" ukuran={32} />,
                                link: "/ronda",
                                color: "#0E4D2E",
                                tag: "KEAMANAN",
                                comingSoon: false
                            },
                            {
                                title: "Zakat Digital",
                                desc: "Cek kewajiban & hak Zakat",
                                icon: <IkonArt jenis="zakat" ukuran={32} />,
                                link: "/zakat",
                                color: "#A9761F",
                                tag: "DKM / SOSIAL",
                                comingSoon: false
                            },
                            {
                                title: "Layanan Aduan",
                                desc: "Lapor masalah fasilitas publik",
                                icon: <IkonArt jenis="aduan" ukuran={32} />,
                                link: "/pengaduan",
                                color: "#3E6B5E",
                                tag: "RESPONS CEPAT",
                                comingSoon: false
                            },
                            {
                                title: "Tukar Poin",
                                desc: "Mini ATM & dompet reward untuk semua layanan",
                                icon: <IkonArt jenis="poin" ukuran={32} />,
                                link: "/tukar-poin",
                                color: "#A9761F",
                                tag: "ECO-REWARD",
                                comingSoon: false
                            },
                            {
                                title: "Learning Hub",
                                desc: "E-Perpus, Lab Komputer & video pelatihan digital",
                                icon: <IkonArt jenis="buku" ukuran={32} />,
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
                                                width: "clamp(32px, 8vw, 44px)", height: "clamp(32px, 8vw, 44px)", borderRadius: "clamp(6px, 1.5vw, 10px)",
                                                background: `${item.color}10`,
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
                                        { id: "evm", icon: <Coins size={24} strokeWidth={1.5} />, l: "Crypto (EVM)", s: "Donasi via Jaringan Blockchain", rek: "0x71723715478b344164e992b49ae1fceb6467888b", an: "EVM Wallet", ket: "ETH, BSC, Polygon, dll" },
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
            <section className="sec" style={{ position: "relative", zIndex: 3, borderBottom: "1px solid var(--bo)", background: "var(--cw)" }}>
                <div style={{ maxWidth: 1320, margin: "0 auto" }}>
                    <div className="dlc" style={{ marginBottom: "clamp(32px, 5vw, 48px)" }} />
                    <div style={{ textAlign: "center", marginBottom: "clamp(32px, 6vw, 56px)" }}>
                        <h2 className="fnt" style={{ fontSize: "clamp(32px, 5vw, 56px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.15, letterSpacing: "-.02em", marginBottom: 16 }}>
                            Lokasi <span style={{ color: "var(--accent)" }}>Kampung Kami</span>
                        </h2>
                        <p style={{ fontSize: "clamp(13px, 3vw, 15px)", lineHeight: 1.8, color: "var(--ts)", maxWidth: 580, margin: "0 auto" }}>
                            Kunjungi kami di Ciburial Eco-Digital Village dan lihat langsung perkembangan inovasi digital dan lingkungan yang sedang kami bangun secara gotong royong.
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
                                    title="Peta Lokasi Ciburial Eco-Digital Village"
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
                                        <p style={{ fontSize: 11, color: "#6B7280", margin: 0 }}>Rekening Titipan Gotong Royong</p>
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
                                <p style={{ margin: 0 }}><strong>Ciburial Eco-Digital</strong> hadir sebagai jembatan antara kearifan lokal dan teknologi modern — membawa sistem yang transparan, terstruktur, dan berdampak nyata bagi masyarakat.</p>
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
