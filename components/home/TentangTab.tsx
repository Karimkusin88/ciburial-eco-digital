"use client";
import { BookOpen } from "@/components/ui/IkonTangan";
import { TabType } from "./types";
import { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import IkonArt from "./IkonArt";

// Bagian di bawah hero dimuat terpisah (code splitting): JS awal
// beranda hanya hero + diagram, sisanya menyusul sebagai chunk lain.
const TentangBawah = dynamic(() => import("./TentangBawah"), {
    loading: () => <div id="content-start" style={{ minHeight: "80dvh" }} aria-hidden="true" />,
});

function useFotoDiagram(): string[] {
    const [foto, setFoto] = useState<string[]>(["", "", ""]);
    useEffect(() => {
        let hidup = true;
        const muat = () => { import("@/lib/foto-diagram").then((m) => { if (hidup) setFoto([m.FOTO_PJU, m.FOTO_DRAINASE, m.FOTO_SAMPAH]); }).catch(() => {}); };
        const t = setTimeout(muat, 600);
        return () => { hidup = false; clearTimeout(t); };
    }, []);
    return foto;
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
    const fotoDiagram = useFotoDiagram();
    const hasil = [
        { label: "Masyarakat merasakan manfaatnya: PJU", foto: fotoDiagram[0] },
        { label: "Masyarakat merasakan manfaatnya: drainase", foto: fotoDiagram[1] },
        { label: "Masyarakat merasakan manfaatnya: pengolahan sampah", foto: fotoDiagram[2] },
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
                {hasil.map((h, i) => h.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={h.label} src={h.foto} alt="" width={96} height={96} loading="lazy" decoding="async" className="sirkular-ganti-foto" style={{ animationDelay: `${i * 12}s` }} />
                ) : null)}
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
    const fotoDiagram = useFotoDiagram();
    const hasil = [
        { label: "Masyarakat merasakan manfaatnya: PJU", foto: fotoDiagram[0] },
        { label: "Masyarakat merasakan manfaatnya: drainase", foto: fotoDiagram[1] },
        { label: "Masyarakat merasakan manfaatnya: pengolahan sampah", foto: fotoDiagram[2] },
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
                    {hasil.map((h, i) => h.foto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={h.label} src={h.foto} alt="" width={24} height={24} loading="lazy" decoding="async" className="alur-grid-ganti" style={{ animationDelay: `${i * 12}s` }} />
                    ) : null)}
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
    onPaymentSuccess?: (total: number, isMkt: boolean, orderId: string, payType: string) => void;
}

export default function TentangTab({ onNavigate, onPaymentSuccess }: TentangTabProps) {
    const [showStory, setShowStory] = useState(false);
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

            <TentangBawah onNavigate={onNavigate} onPaymentSuccess={onPaymentSuccess} showStory={showStory} onTutupStory={() => setShowStory(false)} />
        </div>
    );
}
