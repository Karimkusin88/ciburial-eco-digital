"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { Smartphone, Landmark, Lightbulb, AlertCircle, Crypto } from "@/components/ui/IkonTangan";
import { TabType } from "./types";
import IkonArt from "./IkonArt";
import Reveal from "@/components/ui/Reveal";
import { playSound } from "@/lib/sound";
import { SEABANK_REKENING } from "@/lib/konstanta";
import { useBahasa, t as teks } from "@/lib/bahasa";

// Di bawah lipatan: chunk terpisah, tidak ikut JS awal beranda.
const CommunityDashboard = dynamic(() => import("@/components/home/CommunityDashboard"));
const SponsorStrip = dynamic(() => import("@/components/home/SponsorStrip"));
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
    const setShowStory = (_v: boolean) => onTutupStory();
    const [bahasa] = useBahasa();
    return (
        <>
            {/* DENYUT NADI — Live Community Dashboard */}
            <CommunityDashboard />

            {/* FOKUS EMPAT PINTU — dampak, layanan utama, marketplace.
                Delapan layanan tidak lagi dipamerkan sekaligus di
                beranda; daftar lengkapnya hidup di /layanan. */}
            <section className="sec latar-terrazzo" style={{ padding: "clamp(38px,6vw,76px) clamp(14px,3vw,28px) clamp(30px,5vw,58px)", overflowX: "clip" }}>
                <div style={{ maxWidth: 1100, margin: "0 auto" }}>
                    <Reveal>
                        <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
                            {teks(bahasa, "Dampak nyata", "Real impact")}
                        </p>
                        <h2 className="fnt" style={{ margin: "7px 0 20px", fontSize: "clamp(32px,5vw,48px)", fontWeight: 550, lineHeight: 1.08, letterSpacing: "-.025em", color: "var(--warna-utama)" }}>
                            {teks(bahasa, "Yang sudah bekerja", "What is already working")}
                        </h2>
                    </Reveal>

                    <div className="fokus-dampak" style={{ display: "grid", gridTemplateColumns: "1fr", gap: 14 }}>
                        <a
                            href="/?tab=kegiatan"
                            onClick={(e) => { e.preventDefault(); onNavigate("kegiatan"); }}
                            aria-label={teks(bahasa, "Lihat Galeri Kampung Ciburial", "View the Kampung Ciburial Gallery")}
                            style={{
                                position: "relative",
                                display: "block",
                                minHeight: 220,
                                overflow: "hidden",
                                borderRadius: 24,
                                border: "1px solid var(--warna-garis)",
                                backgroundImage: "url('/sawah.jpeg')",
                                backgroundSize: "cover",
                                backgroundPosition: "center",
                                boxShadow: "var(--bayangan-kartu)",
                            }}
                        >
                            <span style={{ position: "absolute", left: 16, bottom: 16, padding: "7px 12px", borderRadius: 99, background: "var(--warna-latar)", color: "var(--warna-utama-pekat)", fontSize: 13, fontWeight: 800 }}>
                                {teks(bahasa, "Kampung Ciburial", "Kampung Ciburial")}
                            </span>
                        </a>
                        <div style={{ display: "grid", gap: 14 }}>
                            {[
                                { angka: teks(bahasa, "7 titik", "7 points"), label: teks(bahasa, "PJU sudah menyala", "street lights already on") },
                                { angka: "171 kg", label: teks(bahasa, "sampah tercatat", "waste recorded") },
                            ].map((fakta) => (
                                <div key={fakta.label} style={{ padding: "20px 22px", borderRadius: 20, background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", boxShadow: "var(--bayangan-kartu)" }}>
                                    <strong className="fnt" style={{ display: "block", fontSize: 32, lineHeight: 1, fontWeight: 600, color: "var(--warna-utama-pekat)" }}>{fakta.angka}</strong>
                                    <span style={{ display: "block", marginTop: 7, fontSize: 14, color: "var(--warna-teks-lembut)" }}>{fakta.label}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div style={{ marginTop: "clamp(42px,7vw,68px)" }}>
                        <Reveal>
                            <p style={{ margin: 0, fontSize: 11, fontWeight: 800, letterSpacing: ".16em", textTransform: "uppercase", color: "var(--warna-aksi)" }}>
                                {teks(bahasa, "Layanan Warga", "Resident Services")}
                            </p>
                            <h2 className="fnt" style={{ margin: "7px 0 20px", fontSize: "clamp(32px,5vw,48px)", fontWeight: 550, lineHeight: 1.08, letterSpacing: "-.025em", color: "var(--warna-utama)" }}>
                                {teks(bahasa, "Yang paling sering dipakai", "Most used services")}
                            </h2>
                        </Reveal>
                        <div className="fokus-layanan" style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 12 }}>
                            {[
                                { title: "Posyandu", titleEn: "Posyandu", desc: "Gizi dan kesehatan balita", descEn: "Toddler nutrition and health", icon: "sehat", link: "/posyandu" },
                                { title: "Ronda", titleEn: "Night Patrol", desc: "Jadwal dan kehadiran regu", descEn: "Roster and attendance", icon: "ronda", link: "/ronda" },
                                { title: "Bank Sampah", titleEn: "Waste Bank", desc: "Setoran dan poin warga", descEn: "Deposits and resident points", icon: "daur", link: "/bank-sampah" },
                                { title: "Ruang Belajar", titleEn: "Learning Space", desc: "Buku, video, dokumen", descEn: "Books, videos, documents", icon: "buku", link: "/learning-hub" },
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
                        .fokus-dampak { grid-template-columns: 1.25fr 1fr !important; }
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
                                <h2 className="fnt" style={{ fontSize: "clamp(26px, 4.5vw, 40px)", fontWeight: 560, color: "#FFFDF8", lineHeight: 1.2, letterSpacing: "-.02em", marginBottom: 24 }}>Dukung Ciburial</h2>

                                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 24 }}>
                                    {[
                                        { id: "midtrans", icon: <Smartphone size={24} strokeWidth={1.5} />, l: "QRIS & E-Wallet" },
                                        { id: "bank", icon: <Landmark size={24} strokeWidth={1.5} />, l: "Transfer Bank", rek: SEABANK_REKENING, an: "Ubay Rahmat H", ket: "SeaBank (901)" },
                                        { id: "evm", icon: <Crypto size={24} strokeWidth={1.5} />, l: "Crypto (EVM)", rek: "0x71723715478b344164e992b49ae1fceb6467888b", an: "EVM Wallet", ket: "ETH, BSC, Polygon, dll" },
                                        { id: "paypal", icon: <img loading="lazy" decoding="async" src="/logo-paypal.png" alt="PayPal" width={24} height={24} style={{ objectFit: "contain" }} />, l: "PayPal" }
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

            {/* SPONSOR — panel hijau Didukung oleh, tepat di atas footer */}
            <SponsorStrip />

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
                                <p style={{ margin: 0 }}>Kami percaya masa depan tidak hanya milik kota besar. Masa depan bisa dibangun dari kampung — oleh mereka yang berani memulai.</p>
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
        </>
    );
}
