"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import dynamic from "next/dynamic";
import Image from "next/image";
import { QrCode, Landmark, Lightbulb, AlertCircle, Crypto } from "@/components/ui/IkonTangan";
import { TabType } from "./types";
import IkonArt from "./IkonArt";
import Reveal from "@/components/ui/Reveal";
import { playSound } from "@/lib/sound";
import { SEABANK_REKENING } from "@/lib/konstanta";
import { useBahasa, t as teks } from "@/lib/bahasa";

// Di bawah lipatan: chunk terpisah, tidak ikut JS awal beranda.
const CommunityDashboard = dynamic(() => import("@/components/home/CommunityDashboard"));
// Panel Didukung oleh disembunyikan dari publik atas arahan Ubay
// (19 Des 2026) sampai dibuka lagi. Komponen, data, dan admin
// sponsor tetap utuh; untuk menampilkan lagi, aktifkan impor dan
// <SponsorStrip /> di bawah.
// const SponsorStrip = dynamic(() => import("@/components/home/SponsorStrip"));
const FormDonasiMidtrans = dynamic(() => import("./FormDonasiMidtrans"));
const FormDonasiPayPal = dynamic(() => import("./FormDonasiPayPal"));

/* Bagian beranda di bawah hero (strip data, fokus empat pintu, donasi,
   lokasi, popover, modal story). Dimuat sebagai chunk terpisah
   supaya JS awal mobile hanya memuat hero + diagram. */
export default function TentangBawah({ onNavigate, onPaymentSuccess, showStory, onTutupStory }: {
    onNavigate: (t: TabType) => void;
    onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
    showStory: boolean;
    onTutupStory: () => void;
}) {
    const [expandedDonation, setExpandedDonation] = useState<string | null>(null);
    const [selectedDonationMethod, setSelectedDonationMethod] = useState<string | null>(null);
    const [popoverPos, setPopoverPos] = useState({ top: 0, left: 0 });
    const [bahasa] = useBahasa();
    /* Animasi buka/tutup Story: lampu hijau pola kotak menyala acak
       bertahap, foto/nama naik, label & penutup diketik, filosofi
       per kalimat. Tutup memudar + mengecil 200ms sebelum dilepas. */
    const [storyRender, setStoryRender] = useState(false);
    const [storyClosing, setStoryClosing] = useState(false);
    const [labelChars, setLabelChars] = useState(0);
    const [closingChars, setClosingChars] = useState(0);
    const storyLabel = "> Founder & Builder";
    const storyClosingText = teks(bahasa, "Maka terlahirlah Ciburial Eco Digital.", "And so, Ciburial Eco Digital was born.");
    const gerakDikurangi = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    useEffect(() => {
        if (!showStory) { setStoryRender(false); setStoryClosing(false); return; }
        setStoryRender(true);
        setStoryClosing(false);
        const label = "> Founder & Builder";
        const penutup = teks(bahasa, "Maka terlahirlah Ciburial Eco Digital.", "And so, Ciburial Eco Digital was born.");
        if (gerakDikurangi()) { setLabelChars(label.length); setClosingChars(penutup.length); return; }
        setLabelChars(0);
        setClosingChars(0);
        const timers: number[] = [];
        const ketik = (mulai: number, total: number, perKarakter: number, set: (n: number) => void) => {
            for (let i = 1; i <= total; i++) timers.push(window.setTimeout(() => set(i), mulai + i * perKarakter));
        };
        ketik(250, label.length, 24, setLabelChars);
        ketik(1150, penutup.length, 15, setClosingChars);
        return () => timers.forEach((t) => window.clearTimeout(t));
        // bahasa sengaja bukan dependensi: ganti bahasa saat Story terbuka
        // tidak mengulang animasi dari awal.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [showStory]);
    const tutupStory = () => {
        if (storyClosing) return;
        if (gerakDikurangi()) { onTutupStory(); return; }
        setStoryClosing(true);
        window.setTimeout(() => onTutupStory(), 200);
    };
    useEffect(() => {
        if (!showStory) return;
        const bodyOverflow = document.body.style.overflow;
        const htmlOverflow = document.documentElement.style.overflow;
        document.body.style.overflow = "hidden";
        document.documentElement.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = bodyOverflow;
            document.documentElement.style.overflow = htmlOverflow;
        };
    }, [showStory]);
    return (
        <>
            {/* DENYUT NADI — Live Community Dashboard */}
            <CommunityDashboard />

            {/* FOKUS EMPAT PINTU — layanan utama dan marketplace.
                Delapan layanan tidak lagi dipamerkan sekaligus di
                beranda; daftar lengkapnya hidup di /layanan. */}
            <section className="sec latar-terrazzo" style={{ padding: "clamp(38px,6vw,76px) clamp(14px,3vw,28px) clamp(30px,5vw,58px)", overflowX: "clip" }}>
                <div style={{ maxWidth: 1100, margin: "0 auto" }}>
                    <div>
                        <Reveal>
                            <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
                                {teks(bahasa, "Layanan Warga", "Resident Services")}
                            </p>
                            <h2 className="fnt" style={{ margin: "7px 0 20px", fontSize: "clamp(32px,5vw,48px)", fontWeight: 550, lineHeight: 1.08, letterSpacing: "-.025em", color: "var(--warna-utama)" }}>
                                {teks(bahasa, "Empat layanan di depan", "Four services up front")}
                            </h2>
                        </Reveal>
                        <div className="fokus-layanan" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12 }}>
                            {[
                                { title: "Posyandu", titleEn: "Posyandu", desc: "Gizi dan kesehatan balita", descEn: "Toddler nutrition and health", icon: "sehat", link: "/posyandu" },
                                { title: "Ronda", titleEn: "Night Patrol", desc: "Jadwal dan kehadiran regu", descEn: "Roster and attendance", icon: "ronda", link: "/ronda" },
                                { title: "Bank Sampah", titleEn: "Waste Bank", desc: "Setoran dan poin warga", descEn: "Deposits and resident points", icon: "daur", link: "/bank-sampah" },
                                { title: "Ruang Belajar", titleEn: "Learning Space", desc: "Buku, video, contoh surat", descEn: "Books, videos, sample letters", icon: "buku", link: "/learning-hub" },
                            ].map((item, i) => (
                                <a
                                    key={item.link}
                                    href={item.link}
                                    onClick={() => playSound("tap")}
                                    className="fokus-kartu"
                                    style={{
                                        minWidth: 0,
                                        padding: "18px",
                                        borderRadius: 20,
                                        background: "var(--warna-permukaan)",
                                        border: "1px solid var(--warna-garis)",
                                        boxShadow: "var(--bayangan-kartu)",
                                        color: "inherit",
                                        textDecoration: "none",
                                        transition: "transform .25s, box-shadow .25s",
                                    }}
                                >
                                    <span aria-hidden="true" style={{ width: 48, height: 48, display: "grid", placeItems: "center", marginBottom: 13, borderRadius: i % 2 ? "42% 58% 46% 54%" : "56% 44% 58% 42%", background: "var(--warna-permukaan-lembut)" }}>
                                        <IkonArt jenis={item.icon} ukuran={34} />
                                    </span>
                                    <strong style={{ display: "block", fontSize: 16, lineHeight: 1.25, color: "var(--warna-utama)" }}>{teks(bahasa, item.title, item.titleEn)}</strong>
                                    <span style={{ display: "block", marginTop: 5, fontSize: 13, lineHeight: 1.45, color: "var(--warna-teks-lembut)" }}>{teks(bahasa, item.desc, item.descEn)}</span>
                                </a>
                            ))}
                        </div>
                        <a
                            href="/layanan"
                            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, marginTop: 18, padding: "4px 2px", color: "var(--warna-utama-pekat)", fontWeight: 800, textDecoration: "none" }}
                        >
                            <span>{teks(bahasa, "Lihat semua layanan", "See all services")}</span>
                            <span aria-hidden="true">→</span>
                        </a>
                    </div>

                    <div style={{ marginTop: "clamp(42px,7vw,68px)" }}>
                        <Reveal>
                            <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>Marketplace</p>
                            <h2 className="fnt" style={{ margin: "7px 0 20px", fontSize: "clamp(32px,5vw,48px)", fontWeight: 550, lineHeight: 1.08, letterSpacing: "-.025em", color: "var(--warna-utama)" }}>
                                {teks(bahasa, "Hasil warga Ciburial", "Made by Ciburial residents")}
                            </h2>
                        </Reveal>
                        <div className="fokus-marketplace" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12 }}>
                            {[
                                { label: "Hasil Bumi", labelEn: "Farm produce", latar: "#E8F2E6" },
                                { label: "Makanan & Minuman", labelEn: "Food & Drink", latar: "#F7EEDD" },
                                { label: "Kerajinan", labelEn: "Crafts", latar: "#F3E4DC" },
                                { label: "Tanaman Hias", labelEn: "Ornamental Plants", latar: "#E4EEE8" },
                            ].map((kategori) => (
                                <button
                                    key={kategori.label}
                                    type="button"
                                    onClick={() => onNavigate("marketplace")}
                                    className="fokus-kartu"
                                    style={{
                                        minHeight: 96,
                                        padding: "18px",
                                        borderRadius: 20,
                                        border: "1px solid var(--warna-garis)",
                                        background: kategori.latar,
                                        color: "var(--warna-utama)",
                                        fontFamily: "inherit",
                                        fontSize: 15,
                                        fontWeight: 800,
                                        lineHeight: 1.3,
                                        textAlign: "left",
                                        cursor: "pointer",
                                        transition: "transform .25s, box-shadow .25s",
                                    }}
                                >
                                    {teks(bahasa, kategori.label, kategori.labelEn)}
                                    <span aria-hidden="true" style={{ display: "block", marginTop: 18, color: "var(--warna-aksi)" }}>→</span>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
                <style>{`
                    @media (min-width: 768px) {
                        .fokus-layanan { grid-template-columns: repeat(4,minmax(0,1fr)) !important; }
                        .fokus-marketplace { grid-template-columns: repeat(4,minmax(0,1fr)) !important; }
                    }
                    .fokus-kartu:hover { transform: translateY(-3px); box-shadow: var(--bayangan-angkat); }
                    .fokus-kartu:focus-visible { outline: 3px solid var(--warna-aksi-terang); outline-offset: 3px; }
                `}</style>
            </section>


            {/* VISI MISI & STRUKTUR KEPENGURUSAN (Telah dipindah ke halaman /tentang) */}


            {/* TESTIMONI & BERITA SLIDER (Telah dipindah ke halaman Info Harian) */}


            {/* DONASI SPLIT */}
            <section id="dukung-ciburial" className="sec donasi-section" style={{ padding: "0 clamp(12px,3vw,32px) clamp(48px,8vw,104px)", scrollMarginTop: 68 }}>
                <div style={{ maxWidth: 1320, margin: "0 auto" }}>
                    <Reveal>
                        <div style={{ borderRadius: 28, overflow: "hidden", display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 300px),1fr))" }}>
                            <div className="donasi-panel-dark latar-hijau-kiva" style={{ padding: "clamp(32px, 6vw, 60px) clamp(24px, 5vw, 52px)" }}>
                                <div className="dl" />
                                <h2 className="fnt" style={{ fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 560, color: "#FFFDF8", lineHeight: 1.2, letterSpacing: "-.02em", marginBottom: 12 }}>Dukung Ciburial</h2>
                                <p style={{ fontSize: 14, lineHeight: 1.7, color: "rgba(255,253,248,.88)", margin: "0 0 24px", maxWidth: 520 }}>Dukungan dipakai untuk program kampung, tahap ini PJU. Setiap dukungan yang masuk tercatat di buku kas Transparansi.</p>

                                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                                    {[
                                        { id: "midtrans", icon: <QrCode size={26} strokeWidth={1.5} />, l: "QRIS & E-Wallet" },
                                        { id: "bank", icon: <Landmark size={24} strokeWidth={1.5} />, l: "Transfer Bank", rek: SEABANK_REKENING, an: "Ubay Rahmat H", ket: "SeaBank (901)" },
                                        { id: "evm", icon: <Crypto size={24} strokeWidth={1.5} />, l: "Crypto (EVM)", rek: "0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb", an: "EVM Wallet", ket: "ETH, BSC, Polygon, dll" },
                                        { id: "paypal", icon: <img loading="lazy" decoding="async" src="/logo-paypal-simbol.png" alt="PayPal" width={23} height={27} style={{ objectFit: "contain" }} />, l: "PayPal" }
                                    ].map((m, i) => {
                                        const isExp = expandedDonation === m.id;
                                        return (
                                            <div key={i} style={{ borderRadius: 16, overflow: "hidden", border: "1px solid rgba(255,255,255,.12)", transition: "all .3s" }}>
                                                <div
                                                    onClick={() => setExpandedDonation(isExp ? null : m.id)}
                                                    style={{ display: "flex", alignItems: "center", gap: 14, padding: "clamp(12px, 3vw, 16px) clamp(16px, 4vw, 20px)", background: isExp ? "rgba(255,255,255,.15)" : "rgba(255,255,255,.06)", cursor: "pointer", transition: "all .2s" }}
                                                    onMouseEnter={e => { if (!isExp) e.currentTarget.style.background = "rgba(255,255,255,.12)"; }}
                                                    onMouseLeave={e => { if (!isExp) e.currentTarget.style.background = "rgba(255,255,255,.06)"; }}
                                                >
                                                    <span style={{ fontSize: 28 }}>{m.icon}</span>
                                                    <div style={{ flex: 1 }}>
                                                        <div style={{ fontSize: 14, fontWeight: 800, color: "var(--cr)" }}>{m.l}</div>
                                                    </div>
                                                    <span style={{ fontSize: 12, color: "var(--cr)", transform: isExp ? "rotate(180deg)" : "rotate(0)", transition: "transform .3s" }}>▼</span>
                                                </div>

                                                {/* Inline Details */}
                                                {isExp && m.id === "midtrans" && (
                                                    <FormDonasiMidtrans onPaymentSuccess={onPaymentSuccess} />
                                                )}
                                                {isExp && m.id === "paypal" && (
                                                    <FormDonasiPayPal onPaymentSuccess={onPaymentSuccess} />
                                                )}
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
                            <div className="donasi-panel-light" style={{ background: "linear-gradient(135deg,rgba(23,138,76,.05) 0%,rgba(127,199,155,.05) 100%)", padding: "clamp(24px, 5vw, 44px) clamp(24px, 5vw, 52px)", display: "flex", flexDirection: "column", justifyContent: "center" }}>
                                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: ".2em", textTransform: "uppercase", color: "#178A4C", marginBottom: 12 }}>Doa untuk Donatur</div>
                                <p dir="rtl" className="fnt" style={{ fontSize: "clamp(16px,3.5vw,22px)", lineHeight: 1.8, color: "#1C3A2B", fontWeight: 400, marginBottom: 12 }}>
                                    رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ
                                </p>
                                <p style={{ fontSize: 12.5, fontStyle: "italic", lineHeight: 1.7, color: "#5C4A38", marginBottom: 8 }}>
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
                            Kampung Ciburial <span style={{ color: "var(--accent)" }}>di peta</span>
                        </h2>
                        <p style={{ fontSize: "clamp(13px, 3vw, 15px)", lineHeight: 1.8, color: "var(--ts)", maxWidth: 580, margin: "0 auto" }}>
                            Kampung Ciburial, RW 08 Desa Hanjuang, Bungbulang, Garut. Masjid Al Husain pusat ibadah warga; kegiatan kampung berjalan di Balai Warga.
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

            {/* SPONSOR — panel Didukung oleh disembunyikan sementara
                dari publik (arahan Ubay 19 Des 2026). Data/admin tetap. */}
            {/* <SponsorStrip /> */}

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
            {(showStory || storyRender) && createPortal(
                <div className={`story-backdrop${storyClosing ? " story-closing" : ""}`} style={{ position: "fixed", inset: 0, zIndex: 2147483647, overflow: "hidden", overscrollBehavior: "none", touchAction: "none", background: "rgba(28,58,43,.82)", backdropFilter: "blur(12px)", padding: "12px 10px", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <div className={`story-card${storyClosing ? " story-closing" : ""}`} style={{ margin: "0 auto", flexShrink: 0, background: "linear-gradient(135deg,rgba(255,254,249,1) 0%,rgba(232,245,238,1) 100%)", borderRadius: "clamp(16px, 4vw, 24px)", maxWidth: 560, width: "100%", maxHeight: "calc(100dvh - 24px)", overflowY: "auto", overscrollBehavior: "contain", touchAction: "pan-y", border: "1px solid rgba(23,138,76,.2)", boxShadow: "0 24px 64px rgba(28,58,43,.3)", position: "relative" }}>
                        <div aria-hidden="true" className="story-grid" style={{ position: "absolute", top: 0, left: 0, right: 0, height: "clamp(128px, 30vw, 160px)", overflow: "hidden", borderRadius: "clamp(16px, 4vw, 24px) clamp(16px, 4vw, 24px) 0 0", backgroundImage: "url('/story-grid-ubay.jpg')", backgroundSize: "cover", backgroundPosition: "center", backgroundRepeat: "no-repeat", pointerEvents: "none" }}>
                            {/* Sel hitam sejajar pola gambar: berkedip hijau lalu
                                padam acak, jadi lampu menyala bertahap sampai
                                gambar final Ubay tampil persis. */}
                            <div className="story-lamps" style={{ position: "absolute", inset: 0, display: "grid", gridTemplateColumns: "repeat(22, 1fr)", gridTemplateRows: "repeat(7, 1fr)" }}>
                                {Array.from({ length: 22 * 7 }, (_, i) => (
                                    <span key={i} className="story-lamp" style={{ animationDelay: `${(Math.abs(Math.sin(i * 127.1 + 311.7) * 43758.5453) % 1) * 1.15}s` }} />
                                ))}
                            </div>
                        </div>

                        {/* Header / Cover */}
                        <div style={{ height: "clamp(128px, 30vw, 160px)", position: "relative", zIndex: 1, borderRadius: "clamp(16px, 4vw, 24px) clamp(16px, 4vw, 24px) 0 0" }}>
                            <div className="story-photo" style={{ position: "absolute", zIndex: 2, bottom: "clamp(-24px, -6vw, -40px)", left: "clamp(20px, 5vw, 40px)", width: "clamp(50px, 14vw, 80px)", height: "clamp(50px, 14vw, 80px)", borderRadius: "clamp(12px, 3vw, 20px)", background: "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "clamp(30px, 8vw, 50px)", overflow: "hidden", border: "3px solid rgba(255,253,248,.92)", boxShadow: "0 8px 24px rgba(0,0,0,.34)" }}>
                                <Image src="/founder.png" alt="Ubay Rahmat H." fill sizes="(max-width: 768px) 14vw, 80px" style={{ objectFit: "cover", objectPosition: "top" }} onError={(e) => { e.currentTarget.style.display = 'none'; e.currentTarget.parentElement!.innerHTML = '<div style="width:100%;height:100%;background:#7FC79B;display:flex;align-items:center;justify-content:center;color:white;font-size:40px;"><svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-check-circle"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg></div>'; }} />
                            </div>
                        </div>

                        {/* Body */}
                        <div style={{ position: "relative", zIndex: 1, padding: "clamp(42px, 10vw, 52px) clamp(22px, 6vw, 42px) clamp(30px, 7vw, 40px)" }}>
                            <button aria-label="Tutup Story" onClick={tutupStory} style={{ position: "absolute", zIndex: 3, top: 18, right: "clamp(22px, 6vw, 42px)", minWidth: 52, minHeight: 44, padding: "0 10px", borderRadius: 6, background: "transparent", border: "1px solid rgba(23,61,41,.45)", color: "#173D29", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", fontSize: 15, fontWeight: 700, letterSpacing: ".04em", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", transition: "background .2s, color .2s, border-color .2s" }} onMouseEnter={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#178A4C"; e.currentTarget.style.borderColor = "rgba(23,138,76,.82)"; }} onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "#173D29"; e.currentTarget.style.borderColor = "rgba(23,61,41,.45)"; }}>[ x ]</button>
                            <div className="story-name" style={{ display: "flex", alignItems: "center", gap: "clamp(10px, 3vw, 16px)" }}>
                                <div>
                                    <div style={{ fontSize: "clamp(18px, 4.8vw, 21px)", fontWeight: 800, color: "#17251D" }}>Ubay Rahmat H.</div>
                                    <div style={{ position: "relative", fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", fontSize: "clamp(14px, 3.9vw, 16px)", fontWeight: 700, color: "#178A4C", letterSpacing: "-.02em", marginTop: 5 }}>
                                        <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{storyLabel}</span>
                                        <span aria-hidden="true" style={{ visibility: "hidden" }}>{storyLabel}</span>
                                        <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0 }}>{storyLabel.slice(0, labelChars)}</span>
                                    </div>
                                    <a href="mailto:ubayrahmat@iys.works" style={{ display: "inline-block", marginTop: 6, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", fontSize: "clamp(11px, 3.1vw, 13px)", fontWeight: 600, color: "#5C7263", letterSpacing: "-.02em", textDecoration: "none" }}>ubayrahmat@iys.works</a>
                                </div>
                            </div>

                            <div style={{ marginTop: "clamp(22px, 5.5vw, 30px)", color: "#33463A" }}>
                                <p className="fnt story-philosophy" style={{ margin: 0, fontWeight: 500 }}>
                                    <span className="story-sentence">{teks(bahasa, "Saya percaya karya yang baik lahir dari keberanian memulai dan ketekunan menyelesaikannya.", "I believe good work is born from the courage to begin and the perseverance to see it through.")}</span>{" "}
                                    <span className="story-sentence">{teks(bahasa, "Tidak menunggu sempurna, tidak menunggu perintah.", "Not waiting for perfection, not waiting for orders.")}</span>{" "}
                                    <span className="story-sentence">{teks(bahasa, "Dibangun dengan sabar, diuji tanpa kompromi, diperbaiki sampai layak dipakai.", "Built patiently, tested without compromise, and refined until it is worthy of use.")}</span>
                                </p>
                                <p className="story-closing" style={{ position: "relative", margin: "clamp(22px, 5.5vw, 30px) 0 0", paddingRight: 54, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace", fontWeight: 700, letterSpacing: "-.035em", color: "#173D29" }}>
                                    <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)", whiteSpace: "nowrap" }}>{storyClosingText}</span>
                                    <span aria-hidden="true" style={{ visibility: "hidden" }}>{storyClosingText}<span className="story-cursor" /></span>
                                    <span aria-hidden="true" style={{ position: "absolute", left: 0, top: 0, right: 54 }}>{storyClosingText.slice(0, closingChars)}<span className={`story-cursor${closingChars >= storyClosingText.length ? " story-cursor-blink" : closingChars > 0 ? " story-cursor-typing" : ""}`} /></span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>, document.body)}

            <style>{`
 @keyframes storyFadeIn { from { opacity: 0 } to { opacity: 1 } }
 @keyframes storySlideUp { from { opacity: 0; transform: translateY(18px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
 @keyframes storyLampOn { 0% { opacity: 1; background: #04070a; box-shadow: inset 0 0 0 1px rgba(255,255,255,.05); } 42% { opacity: .5; background: #17c964; box-shadow: inset 0 0 6px rgba(84,255,150,.8), 0 0 7px rgba(46,224,110,.45); } 100% { opacity: 0; background: transparent; box-shadow: none; } }
 @keyframes storyRise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
 @keyframes storySentenceIn { from { opacity: 0; filter: blur(5px); } to { opacity: 1; filter: blur(0); } }
 .story-backdrop { animation: storyFadeIn .25s ease backwards; transition: opacity .2s ease; }
 .story-card { animation: storySlideUp .38s cubic-bezier(.22,1,.36,1) backwards; transition: opacity .2s ease, transform .2s ease; }
 .story-backdrop.story-closing { opacity: 0; }
 .story-card.story-closing { opacity: 0; transform: translateY(8px) scale(.97); }
 .story-lamp { display: block; background: #04070a; border-radius: 3px; animation: storyLampOn .32s ease-out forwards; }
 .story-photo { animation: storyRise .5s cubic-bezier(.22,1,.36,1) .15s backwards; }
 .story-name { animation: storyRise .5s cubic-bezier(.22,1,.36,1) .25s backwards; }
 .story-sentence { animation: storySentenceIn .45s ease-out backwards; }
 .story-sentence:nth-child(1) { animation-delay: .55s; }
 .story-sentence:nth-child(2) { animation-delay: .8s; }
 .story-sentence:nth-child(3) { animation-delay: 1.05s; }
 .story-philosophy { font-size: clamp(21px, 5.7vw, 26px) !important; line-height: 1.58 !important; }
 .story-closing { font-size: clamp(18px, 5vw, 25px) !important; line-height: 1.45 !important; }
 .story-cursor { display: inline-block; width: .58em; height: 1em; margin-left: .14em; vertical-align: -.12em; background: #178A4C; opacity: 0; }
 .story-cursor-typing { opacity: 1; }
 .story-cursor-blink { opacity: 1; animation: storyCursorBlink 1.1s steps(1, end) infinite; }
 @keyframes storyCursorBlink { 0%, 45% { opacity: 1; } 46%, 100% { opacity: 0; } }
 @media (prefers-reduced-motion: reduce) {
   .story-backdrop, .story-card, .story-photo, .story-name, .story-sentence { animation: none !important; transition: none !important; }
   .story-lamps { display: none !important; }
   .story-cursor { animation: none; opacity: 1; }
 }
 `}</style>
        </>
    );
}
