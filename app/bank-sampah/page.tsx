"use client";
// Bank Sampah — halaman publik: papan timbangan, kalkulator poin,
// jenis sampah + tarif, mosaik total, cara setor, panel tukar.
// Data asli dari /api/bank-sampah/ringkasan (agregat, tanpa nama).
// Konversi: 1 poin setara Rp500 (lib/poin.ts), penukaran mengikuti
// katalog hadiah di /tukar-poin. Jadwal/tempat setor tidak dikarang.
import { useEffect, useMemo, useRef, useState } from "react";
import { useBahasa, t, TombolBahasa } from "@/lib/bahasa";
import { RUPIAH_PER_POIN, fmtRupiah, poinKeRupiah } from "@/lib/poin";
import { KarungSetoran, KartuEktp, TimbanganKampung } from "@/components/ui/IkonCiburial";

interface Jenis { nama: string; kategori: string; poinPerKg: number }
interface Ringkasan {
  totKg: number;
  jumlahSetoran: number;
  sampahKg: number[];
  sampahLbl: string[];
  jenis: Jenis[];
}

/* Ikon garis tangan satu keluarga (dari mockup revisi Ubay). */
const IKON: Record<string, React.ReactNode> = {
  botol: <path d="M20 5h8M21 5v6c0 3-5 5-5 11v17c0 3 2 4 4 4h8c2 0 4-1 4-4V22c0-6-5-8-5-11V5M16 27c5 2 11 2 16 0M20 35c3 1 6 1 9 0" />,
  kantong: <path d="M15 17c-2 8-4 17-3 22 1 4 5 5 12 5s11-1 12-5c1-5-1-14-3-22M16 17c2-7 14-7 16 0M17 17h14M18 29c4 2 8 2 12 0" />,
  kardus: <path d="M7 17l17-8 17 8v20L24 45 7 37zM7 17l17 8 17-8M24 25v20M15 13l17 8" />,
  kertas: <path d="M14 5h15l7 8v30H14zM29 5v9h7M19 21h12M19 28h12M19 35h8" />,
  besi: <path d="M10 38L35 10M15 43L40 15M10 38l5 5M35 10l5 5M18 29l5 5M25 21l5 5M12 14l6-6 7 7-6 6z" />,
  kaleng: <path d="M15 9c0-3 18-3 18 0v30c0 3-18 3-18 0zM15 9c0 3 18 3 18 0M15 20c5 2 13 2 18 0M15 32c5 2 13 2 18 0M21 9c2 1 5 1 7 0" />,
  organik: <path d="M35 7C22 8 12 17 11 31c0 7 4 11 10 11 13 0 20-16 19-34-2 0-3 0-5-1zM13 40c5-12 13-21 24-28M20 31c4 0 7 1 9 3M25 22c3 0 6 1 8 3" />,
  elektronik: <path d="M15 5h19v38H15zM20 37h9M20 11h9M24 17l-5 9h6l-3 8 9-11h-6l3-6z" />,
  pilah: <path d="M8 18h13l-2 24H10zM27 18h13l-2 24H29zM7 18h15M26 18h15M14 12c2-4 6-4 7 0M33 12c2-4 6-4 7 0M15 27v8M33 27v8" />,
  daun: <path d="M38 8C24 9 13 18 12 32c0 6 3 9 9 9 12 0 18-14 18-31zM14 38c5-11 12-19 22-26" />,
  panah: <path d="M8 24h30M29 13l11 11-11 11" />,
  aman: <path d="M24 5l15 6v12c0 10-6 16-15 20C15 39 9 33 9 23V11zM17 24l5 5 10-11" />,
};

function Ikon({ nama, className = "bs-ikon" }: { nama: string; className?: string }) {
  if (nama === "poin") return <span className="bs-titik-emas" aria-hidden="true" />;
  if (nama === "karung") return <KarungSetoran className={className} size={35.5} />;
  if (nama === "timbangan") return <TimbanganKampung className={className} size={31.5} />;
  if (nama === "ektp") return <KartuEktp className={className} size={31.5} />;
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" stroke="currentColor"
      strokeWidth={2.15} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {IKON[nama] ?? IKON.daun}
    </svg>
  );
}

interface Visual { ikon: string; warna: string; ink: string; namaEn: string }
const VISUAL: [RegExp, Visual][] = [
  [/botol/i, { ikon: "botol", warna: "#DCEEE8", ink: "#17616A", namaEn: "Plastic bottles" }],
  [/kantong/i, { ikon: "kantong", warna: "#E7F0D8", ink: "#55702F", namaEn: "Plastic bags" }],
  [/kardus/i, { ikon: "kardus", warna: "#F0DCC5", ink: "#85562E", namaEn: "Cardboard" }],
  [/kertas/i, { ikon: "kertas", warna: "#F7E7BD", ink: "#806018", namaEn: "Mixed paper" }],
  [/besi|baja/i, { ikon: "besi", warna: "#F3D8CF", ink: "#8A4632", namaEn: "Iron / steel" }],
  [/kaleng/i, { ikon: "kaleng", warna: "#DDE7F2", ink: "#3E6285", namaEn: "Cans" }],
  [/organik/i, { ikon: "organik", warna: "#DDEBD2", ink: "#3E6B2E", namaEn: "Organic waste" }],
  [/elektronik/i, { ikon: "elektronik", warna: "#E4DEF0", ink: "#554878", namaEn: "Electronics" }],
];
const visualJenis = (nama: string): Visual =>
  VISUAL.find(([re]) => re.test(nama))?.[1] ??
  { ikon: "daun", warna: "#E4F2E6", ink: "#1F6B43", namaEn: nama };

const KAT_EN: Record<string, string> = {
  plastik: "Plastic", kertas: "Paper", logam: "Metal",
  organik: "Organic", elektronik: "Electronics", lainnya: "Other",
};

/* Urutan tampil seperti mockup; jenis baru dari admin menyusul. */
const URUTAN = ["Botol Plastik", "Kantong Plastik", "Kardus", "Kertas Campur",
  "Besi/Baja", "Kaleng", "Sampah Organik", "Elektronik"];

export default function BankSampahPage() {
  const [bahasa] = useBahasa();
  const en = bahasa === "en";
  const [data, setData] = useState<Ringkasan | null>(null);
  const [gagal, setGagal] = useState(false);
  const [pilih, setPilih] = useState(0);
  const [berat, setBerat] = useState(3);
  const [kgTampil, setKgTampil] = useState(0);
  const [poinTampil, setPoinTampil] = useState(0);
  const [koinLedak, setKoinLedak] = useState(0);
  const akarRef = useRef<HTMLDivElement>(null);

  const muat = () => {
    setGagal(false);
    fetch("/api/bank-sampah/ringkasan")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("gagal"))))
      .then(setData)
      .catch(() => setGagal(true));
  };
  useEffect(muat, []);

  const jenis = useMemo(() => {
    const daftar = [...(data?.jenis ?? [])];
    daftar.sort((a, b) => {
      const ia = URUTAN.indexOf(a.nama), ib = URUTAN.indexOf(b.nama);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
    });
    return daftar;
  }, [data]);

  const terpilih = jenis[Math.min(pilih, Math.max(0, jenis.length - 1))];
  const poinHasil = terpilih ? Math.round(berat * terpilih.poinPerKg) : 0;
  const tarifTertinggi = Math.max(0, ...jenis.map((j) => j.poinPerKg));
  const totalKg = data?.totKg ?? 0;
  const titikMosaik = Math.min(600, Math.round(totalKg));
  const kgPerTitik = titikMosaik > 0 ? totalKg / titikMosaik : 1;

  const fmtKg = (n: number) =>
    n.toLocaleString(en ? "en-US" : "id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const fmtAngka = (n: number) => n.toLocaleString(en ? "en-US" : "id-ID");
  const namaJenis = (j: Jenis) => (en ? visualJenis(j.nama).namaEn : j.nama);
  const namaKat = (k: string) =>
    en ? (KAT_EN[k.trim().toLowerCase()] ?? k) : k.charAt(0).toUpperCase() + k.slice(1);

  /* Angka timbangan naik ke total asli. */
  useEffect(() => {
    if (!data) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setKgTampil(data.totKg);
      return;
    }
    let raf = 0;
    const awal = performance.now();
    const langkah = (waktu: number) => {
      const p = Math.min(1, (waktu - awal) / 1500);
      const e = 1 - Math.pow(1 - p, 3);
      setKgTampil(data.totKg * e);
      if (p < 1) raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [data]);

  /* Angka poin kalkulator beranimasi ke nilai baru. */
  const poinDariRef = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      poinDariRef.current = poinHasil;
      setPoinTampil(poinHasil);
      return;
    }
    let raf = 0;
    const dari = poinDariRef.current;
    const awal = performance.now();
    const langkah = (waktu: number) => {
      const p = Math.min(1, (waktu - awal) / 420);
      const e = 1 - Math.pow(1 - p, 3);
      const v = Math.round(dari + (poinHasil - dari) * e);
      poinDariRef.current = v;
      setPoinTampil(v);
      if (p < 1) raf = requestAnimationFrame(langkah);
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [poinHasil]);

  /* Bagian halaman muncul saat scroll. */
  useEffect(() => {
    const akar = akarRef.current;
    if (!akar) return;
    const elemen = akar.querySelectorAll(".bs-muncul");
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        !("IntersectionObserver" in window)) {
      elemen.forEach((el) => el.classList.add("bs-tampak"));
      return;
    }
    const pengamat = new IntersectionObserver((entri) => {
      entri.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add("bs-tampak");
          pengamat.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    elemen.forEach((el) => pengamat.observe(el));
    return () => pengamat.disconnect();
  }, [data]);

  const stripItems: [string, string][] = data ? [
    ["timbangan", t(bahasa, `${fmtKg(totalKg)} kg sudah terkumpul`, `${fmtKg(totalKg)} kg collected so far`)],
    ["karung", t(bahasa, `${fmtAngka(data.jumlahSetoran)} kali setoran tercatat`, `${fmtAngka(data.jumlahSetoran)} deposits recorded`)],
    ["poin", t(bahasa, `1 poin setara ${fmtRupiah(RUPIAH_PER_POIN)}`, `1 point equals ${fmtRupiah(RUPIAH_PER_POIN)}`)],
    ...jenis.slice(0, 3).map((j): [string, string] => [
      visualJenis(j.nama).ikon,
      `${namaJenis(j)} ${fmtAngka(j.poinPerKg)} ${t(bahasa, "poin/kg", "points/kg")} · ${t(bahasa, "setara", "equals")} ${fmtRupiah(poinKeRupiah(j.poinPerKg))}/kg`,
    ]),
    ["daun", t(bahasa, "Pilah dari rumah", "Sort it at home")],
    ["ektp", t(bahasa, "Saldo dicek pakai e-KTP", "Check your balance with your e-KTP")],
  ] : [];

  const ubinHero = ["botol", "kaleng", "kardus", "organik", "elektronik", "besi"];
  const warnaUbin = ["#DCEEE8|#17616A", "#F7E7BD|#806018", "#F0DCC5|#85562E",
    "#DDEBD2|#3E6B2E", "#E4DEF0|#554878", "#F3D8CF|#8A4632"];

  return (
    <div className="bs-akar" ref={akarRef}>
      <style>{GAYA}</style>
      <header className="bs-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-ciburial.svg" alt="" width={34} height={34} />
        <div>
          <div className="bs-nama">{t(bahasa, "Bank Sampah", "Waste Bank")}</div>
          <div className="bs-sub">Karang Taruna Ciburial</div>
        </div>
        <nav>
          <a href="#jenis">{t(bahasa, "Jenis sampah", "Accepted items")}</a>
          <a href="#cara">{t(bahasa, "Cara setor", "How to deposit")}</a>
          <a href="/">{t(bahasa, "Beranda", "Home")}</a>
          <TombolBahasa />
        </nav>
      </header>

      <div className="bs-hero">
        <div className="bs-hero-in">
          <div>
            <div className="bs-eyebrow bs-naik">{t(bahasa, "Pilah · Timbang · Jadi poin", "Sort · Weigh · Earn points")}</div>
            <h1 className="fnt bs-naik bs-jeda1">
              {en ? <>The waste you collect <em>still has value.</em></>
                  : <>Sampah yang kamu kumpulkan <em>masih ada harganya.</em></>}
            </h1>
            <p className="bs-naik bs-jeda2">
              {t(bahasa,
                "Botol, kaleng, kardus, sampai elektronik lama jangan langsung dibuang. Pilah dari rumah, bawa ke pengelola, lalu poinnya masuk ke saldomu. Satu poin setara Rp500.",
                "Bottles, cans, cardboard, even old electronics — don't throw them away yet. Sort them at home, bring them to the manager, and the points land in your balance. One point equals Rp500.")}
            </p>
            <div className="bs-cta bs-naik bs-jeda3">
              <a className="bs-cta-utama" href="#hitung">
                {t(bahasa, "Hitung poinmu", "Estimate your points")} <Ikon nama="panah" />
              </a>
              <a className="bs-cta-kedua" href="#cara">{t(bahasa, "Cara setornya", "How it works")}</a>
            </div>
            <div className="bs-mini-jenis bs-naik bs-jeda3">
              <span className="bs-tumpuk" aria-hidden="true">
                {["botol", "kaleng", "kardus", "elektronik"].map((n) => (
                  <span key={n} className="bs-lingkar"><Ikon nama={n} /></span>
                ))}
              </span>
              <span>{data
                ? t(bahasa, `${jenis.length} jenis diterima sekarang`, `${jenis.length} types accepted now`)
                : t(bahasa, "Memuat jenis sampah…", "Loading accepted items…")}</span>
            </div>
          </div>

          <div className="bs-papan bs-naik bs-jeda2"
            aria-label={data
              ? t(bahasa, `Total setoran ${fmtKg(totalKg)} kilogram dari ${data.jumlahSetoran} setoran`,
                  `Total deposits ${fmtKg(totalKg)} kilograms from ${data.jumlahSetoran} deposits`)
              : t(bahasa, "Memuat total setoran", "Loading deposit totals")}>
            <div className="bs-papan-atas">
              <b>{t(bahasa, "Papan timbangan", "Weighing board")}</b>
              <span className="bs-lencana"><i />{t(bahasa, "Data tercatat", "Recorded data")}</span>
            </div>
            <div className="bs-timbang-scene">
              <div className="bs-karung-wrap">
                <Ikon nama="karung" />
                <span>{t(bahasa, "karung setoran", "deposit sack")}</span>
              </div>
              <div className="bs-skala">
                <div className="bs-jarum" />
                <div className="bs-kg">
                  <strong>{data ? `${fmtKg(kgTampil)} kg` : "… kg"}</strong>
                  <span>{t(bahasa, "sudah terkumpul", "collected so far")}</span>
                </div>
              </div>
              <div className="bs-tumpukan" aria-hidden="true">
                {ubinHero.map((n, i) => {
                  const [bg, ink] = warnaUbin[i].split("|");
                  return (
                    <span key={n} className="bs-ubin" style={{ background: bg, color: ink }}>
                      <Ikon nama={n} />
                    </span>
                  );
                })}
              </div>
            </div>
            <div className="bs-papan-bawah">
              <div><b>{data ? `${fmtAngka(data.jumlahSetoran)}×` : "…"}</b><span>{t(bahasa, "setoran tercatat", "deposits recorded")}</span></div>
              <div><b>{data ? jenis.length : "…"}</b><span>{t(bahasa, "jenis diterima", "types accepted")}</span></div>
              <div><b>{data ? fmtAngka(tarifTertinggi) : "…"}</b><span>{t(bahasa, "poin/kg tertinggi", "highest points/kg")}</span></div>
            </div>
          </div>
        </div>
      </div>

      {data && (
        <div className="bs-strip" aria-hidden="true">
          <div className="bs-strip-track">
            {[0, 1].map((s) => (
              <div key={s} className="bs-strip-set">
                {stripItems.map(([ikon, teks], i) => (
                  <span key={i}><Ikon nama={ikon} />{teks}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      <main className="bs-main">
        {gagal && (
          <div role="alert" className="bs-gagal">
            <p>{t(bahasa, "Data belum bisa dimuat.", "The data could not be loaded.")}</p>
            <button type="button" onClick={muat}>{t(bahasa, "Coba lagi", "Try again")}</button>
          </div>
        )}
        {!data && !gagal && (
          <p className="bs-memuat" role="status">{t(bahasa, "Memuat data…", "Loading data…")}</p>
        )}

        {data && terpilih && (
          <>
            <section id="hitung" className="bs-muncul">
              <div className="bs-judul-row">
                <div>
                  <h2 className="fnt">{t(bahasa, "Kira-kira dapat berapa poin?", "How many points might you get?")}</h2>
                  <p className="bs-lead">
                    {t(bahasa,
                      "Pilih jenis sampahnya, geser beratnya. Tarifnya sama dengan yang dipakai pengelola saat menimbang, dan 1 poin setara Rp500.",
                      "Pick a type, slide the weight. The rates match what the manager uses when weighing, and 1 point equals Rp500.")}
                  </p>
                </div>
                <div className="bs-orna" aria-hidden="true">
                  <span style={{ background: "#DCEEE8", color: "#17616A" }}><Ikon nama="botol" /></span>
                  <span style={{ background: "#F7E7BD", color: "#806018" }}><Ikon nama="karung" /></span>
                  <span style={{ background: "#DDEBD2", color: "#3E6B2E" }}><Ikon nama="timbangan" /></span>
                </div>
              </div>
              <div className="bs-hitung">
                <div className="bs-hitung-grid">
                  <div className="bs-pilih-visual">
                    <div className="bs-pilih-ikon"
                      style={{ color: visualJenis(terpilih.nama).ink, background: visualJenis(terpilih.nama).warna }}>
                      <Ikon nama={visualJenis(terpilih.nama).ikon} />
                    </div>
                    <b>{namaJenis(terpilih)}</b>
                    <span>
                      {fmtAngka(terpilih.poinPerKg)} {t(bahasa, "poin tiap 1 kg", "points per kg")}
                      {" · "}{t(bahasa, "setara", "equals")} {fmtRupiah(poinKeRupiah(terpilih.poinPerKg))}/kg
                    </span>
                  </div>
                  <div>
                    <div className="bs-chips" role="group" aria-label={t(bahasa, "Pilih jenis sampah", "Choose a waste type")}>
                      {jenis.map((j, i) => (
                        <button key={j.nama} type="button"
                          className={`bs-chip${i === pilih ? " bs-aktif" : ""}`}
                          aria-pressed={i === pilih}
                          onClick={() => { setPilih(i); setKoinLedak((n) => n + 1); }}>
                          <Ikon nama={visualJenis(j.nama).ikon} />
                          <span>{namaJenis(j)}</span>
                        </button>
                      ))}
                    </div>
                    <div className="bs-slider-head">
                      <label htmlFor="bs-berat">{t(bahasa, "Berat sampahmu", "Your waste weight")}</label>
                      <span className="bs-berat-lbl">{fmtAngka(berat)} kg</span>
                    </div>
                    <input id="bs-berat" type="range" min={0.5} max={20} step={0.5} value={berat}
                      onChange={(e) => setBerat(parseFloat(e.target.value))}
                      aria-label={t(bahasa, "Berat sampah dalam kilogram", "Waste weight in kilograms")} />
                    <div className="bs-skala-berat" aria-hidden="true">
                      <span>0,5 kg</span><span>5 kg</span><span>10 kg</span><span>20 kg</span>
                    </div>
                    <div className="bs-hasil">
                      <div key={koinLedak} className={`bs-koin-besar${koinLedak ? " bs-ledak" : ""}`} aria-hidden="true">
                        <span className="bs-koin-kilau" />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src="/logo-ciburial.svg" alt="" />
                      </div>
                      <div>
                        <div className="bs-poin fnt">
                          {fmtAngka(poinTampil)} {t(bahasa, "poin", "points")}
                          <span className="bs-setara">
                            {t(bahasa, "setara", "equals")} {fmtRupiah(poinKeRupiah(poinTampil))}
                          </span>
                        </div>
                        <div className="bs-ket">
                          {t(bahasa,
                            `dari ${fmtAngka(berat)} kg ${terpilih.nama}. Nilai tukarnya mengikuti katalog hadiah; poin hanya didapat dari setoran bank sampah.`,
                            `from ${fmtAngka(berat)} kg of ${namaJenis(terpilih)}. Redemption follows the reward catalogue; points come only from waste-bank deposits.`)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <section id="jenis" className="bs-muncul">
              <div className="bs-judul-row">
                <div>
                  <h2 className="fnt">{t(bahasa, "Yang bisa kamu bawa", "What you can bring")}</h2>
                  <p className="bs-lead">
                    {t(bahasa,
                      `${jenis.length} jenis ini diterima sekarang. Makin bernilai bahannya, makin besar poin per kilogramnya.`,
                      `These ${jenis.length} types are accepted now. The more valuable the material, the more points per kilogram.`)}
                  </p>
                </div>
                <div className="bs-orna" aria-hidden="true">
                  <span style={{ background: "#F0DCC5", color: "#85562E" }}><Ikon nama="kardus" /></span>
                  <span style={{ background: "#F3D8CF", color: "#8A4632" }}><Ikon nama="besi" /></span>
                  <span style={{ background: "#E4DEF0", color: "#554878" }}><Ikon nama="elektronik" /></span>
                </div>
              </div>
              {jenis.length === 0 ? (
                <p className="bs-kosong">{t(bahasa, "Daftar jenis sampah belum diisi pengelola.", "The accepted-items list has not been filled in yet.")}</p>
              ) : (
                <div className="bs-jenis-grid">
                  {jenis.map((j) => {
                    const v = visualJenis(j.nama);
                    return (
                      <article key={j.nama} className="bs-kartu"
                        style={{ "--bs-warna": v.warna, "--bs-ink": v.ink,
                          "--bs-lebar": `${tarifTertinggi ? Math.max(8, (j.poinPerKg / tarifTertinggi) * 100) : 8}%` } as React.CSSProperties}>
                        <div className="bs-wadah"><Ikon nama={v.ikon} /></div>
                        <div className="bs-kategori">{namaKat(j.kategori || "Lainnya")}</div>
                        <h3>{namaJenis(j)}</h3>
                        <div className="bs-tarif">
                          <b>{fmtAngka(j.poinPerKg)}</b>
                          <span>{t(bahasa, "poin / kg", "points / kg")}</span>
                        </div>
                        <div className="bs-tarif-rp">
                          {t(bahasa, "setara", "equals")} {fmtRupiah(poinKeRupiah(j.poinPerKg))}/kg
                        </div>
                        <div className="bs-meter" aria-hidden="true"><i /></div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {titikMosaik > 0 && (
              <section className="bs-muncul"
                aria-label={t(bahasa, `Visual ${fmtKg(totalKg)} kilogram sampah terkumpul`,
                  `Visual of ${fmtKg(totalKg)} kilograms collected`)}>
                <div className="bs-mosaik-wrap">
                  <div className="bs-mosaik-copy">
                    <div className="bs-angka fnt">
                      {fmtAngka(titikMosaik)} {t(bahasa, "titik,", "dots,")}<br />{fmtKg(totalKg)} kg.
                    </div>
                    <p>
                      {en ? (
                        <>Each little dot stands for <b>{fmtKg(kgPerTitik)} kg</b> already deposited,
                        across <b>{fmtAngka(data.jumlahSetoran)} deposits</b>, with no names shown.</>
                      ) : (
                        <>Tiap titik kecil ini mewakili <b>{fmtKg(kgPerTitik)} kg sampah</b> yang sudah
                        disetor, dari <b>{fmtAngka(data.jumlahSetoran)} kali setoran</b>, tanpa menampilkan nama siapa pun.</>
                      )}
                    </p>
                  </div>
                  <div className="bs-mosaik" aria-hidden="true">
                    {Array.from({ length: titikMosaik }, (_, i) => (
                      <span key={i} className="bs-titik-kg"
                        style={{ transitionDelay: `${(i % 19) * 22 + Math.floor(i / 19) * 18}ms` }} />
                    ))}
                  </div>
                </div>
              </section>
            )}

            <section id="cara" className="bs-muncul">
              <div className="bs-judul-row">
                <div>
                  <h2 className="fnt">{t(bahasa, "Cara setornya gampang", "Depositing is easy")}</h2>
                  <p className="bs-lead">
                    {t(bahasa, "Tidak perlu daftar dulu. Yang penting sampahnya sudah terpilah dan tidak basah.",
                      "No sign-up needed. Just make sure the waste is sorted and dry.")}
                  </p>
                </div>
                <div className="bs-orna" aria-hidden="true">
                  <span style={{ background: "#DDEBD2", color: "#3E6B2E" }}><Ikon nama="pilah" /></span>
                  <span style={{ background: "#F7E7BD", color: "#806018" }}><Ikon nama="karung" /></span>
                  <span style={{ background: "#DCEEE8", color: "#17616A" }}><Ikon nama="daun" /></span>
                </div>
              </div>
              <div className="bs-langkah">
                {[
                  { warna: "#DDEBD2", ink: "#3E6B2E", utama: "pilah", kecil: ["botol", "organik"],
                    judul: t(bahasa, "Pilah dari rumah", "Sort it at home"),
                    isi: t(bahasa, "Pisahkan plastik, kertas, logam, elektronik, dan organik. Yang kotor atau basah sebaiknya tidak dibawa.",
                      "Separate plastic, paper, metal, electronics, and organics. Very dirty or wet items are better left behind.") },
                  { warna: "#F7E7BD", ink: "#806018", utama: "karung", kecil: ["kardus", "kaleng"],
                    judul: t(bahasa, "Bawa ke pengelola", "Bring it to the manager"),
                    isi: t(bahasa, "Serahkan ke pengelola bank sampah. Jadwal dan tempatnya tanyakan ke pengurus Karang Taruna.",
                      "Hand it over to the waste-bank manager. Ask the Karang Taruna team about the schedule and place.") },
                  { warna: "#DCEEE8", ink: "#17616A", utama: "timbangan", kecil: ["daun", "ektp"],
                    judul: t(bahasa, "Ditimbang, poin masuk", "Weighed, points credited"),
                    isi: t(bahasa, "Beratnya dicatat atas namamu. Poin masuk ke saldo dan bisa dicek dengan e-KTP.",
                      "The weight is recorded under your name. Points go into your balance, checkable with your e-KTP.") },
                ].map((l, i) => (
                  <article key={l.judul}
                    style={{ "--bs-warna": l.warna, "--bs-ink": l.ink } as React.CSSProperties}>
                    <span className="bs-no">{i + 1}</span>
                    <div className="bs-adegan" aria-hidden="true">
                      <Ikon nama={l.utama} className="bs-ikon bs-utama-ikon" />
                      <span className="bs-kecil bs-a"><Ikon nama={l.kecil[0]} /></span>
                      <span className="bs-kecil bs-b"><Ikon nama={l.kecil[1]} /></span>
                    </div>
                    <div><h3>{l.judul}</h3><p>{l.isi}</p></div>
                  </article>
                ))}
              </div>
            </section>

            <section className="bs-muncul">
              <div className="bs-tutup">
                <div>
                  <h2 className="fnt">{t(bahasa, "Poinmu sudah cukup?", "Got enough points?")}</h2>
                  <p>
                    {t(bahasa,
                      "Satu poin setara Rp500. Tempel e-KTP untuk melihat saldo dan menukar poin jadi hadiah dari katalog. Hadiah diambil dari pengurus setelah permintaanmu disetujui.",
                      "One point equals Rp500. Tap your e-KTP to see your balance and exchange points for catalogue rewards. Rewards are collected from the manager once your request is approved.")}
                  </p>
                </div>
                <div className="bs-ektp" aria-hidden="true">
                  <div className="bs-chip-ktp" />
                  <b>{t(bahasa, "Saldo poin", "Point balance")}</b>
                  <span>{t(bahasa, "1 poin setara Rp500 · cek pakai e-KTP", "1 point equals Rp500 · check with e-KTP")}</span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img className="bs-logo-saldo" src="/logo-ciburial.svg" alt="" />
                </div>
                <a href="/tukar-poin">
                  {t(bahasa, "Tukar poin jadi hadiah", "Exchange points for rewards")} <Ikon nama="panah" />
                </a>
              </div>
              <p className="bs-catatan">
                <Ikon nama="aman" />
                <span>
                  {t(bahasa,
                    "Angka di halaman ini jumlah seluruh setoran, tanpa nama siapa pun. Saldo tiap orang hanya bisa dilihat pemiliknya dengan e-KTP.",
                    "The figures here are totals across all deposits, with no names shown. Each balance can only be seen by its owner with an e-KTP.")}
                </span>
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}

const GAYA = `
.bs-akar{min-height:100vh;background:var(--warna-latar);color:var(--warna-teks);overflow-x:hidden}
.bs-ikon{width:1em;height:1em;display:block;flex:0 0 auto}
.bs-header{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:11px;padding:9px clamp(15px,4vw,28px);background:rgba(250,246,236,.95);backdrop-filter:blur(10px);border-bottom:1px solid var(--warna-garis)}
.bs-header img{width:34px;height:34px}
.bs-nama{font-weight:850;color:var(--warna-utama);line-height:1.1}
.bs-sub{font-size:13.5px;color:var(--warna-teks-samar);margin-top:2px}
.bs-header nav{margin-left:auto;display:flex;align-items:center;gap:4px}
.bs-header nav a{color:var(--warna-teks-lembut);text-decoration:none;font-size:14.5px;font-weight:700;min-height:44px;display:flex;align-items:center;padding:0 10px;border-radius:99px}
.bs-header nav a:hover{background:var(--warna-permukaan-lembut);color:var(--warna-utama)}
.bs-gagal{text-align:center;padding:28px 16px;color:var(--warna-bahaya);font-weight:650}
.bs-gagal button{min-height:44px;padding:0 20px;border-radius:99px;border:none;background:var(--warna-aksi);color:#FFFDF8;font-weight:800;cursor:pointer}
.bs-memuat{text-align:center;color:var(--warna-teks-samar);font-size:15.5px;padding:24px 0}
.bs-kosong{color:var(--warna-teks-samar);font-size:15.5px}
.bs-setara{display:block;font-size:calc(clamp(17px,3vw,22px) + 1.5px);color:#FFE09A;margin-top:5px}
.bs-tarif-rp{position:relative;z-index:1;font-size:14px;font-weight:750;color:var(--warna-teks-samar);margin-top:2px}
.bs-karung-wrap .bs-ikon{animation:bs-melayang 4.6s ease-in-out infinite}
.bs-pilih-visual>span:last-child{position:relative}
input[type=range].bs-akar{accent-color:var(--warna-hijau-kiva)}
.bs-akar input[type=range]{width:100%;height:46px;accent-color:var(--warna-hijau-kiva);cursor:pointer}
.bs-akar :focus-visible{outline:3px solid var(--warna-aksen-terang);outline-offset:2px}
/* HERO */
.bs-hero{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(118deg,rgba(23,138,76,.94),rgba(14,77,46,.96)),url('/tekstur-terrazzo.jpg');background-size:auto,520px;color:#FFFDF8;padding:clamp(28px,5vw,52px) clamp(15px,4vw,28px) 34px}
.bs-hero:before{content:"";position:absolute;inset:0;z-index:-1;opacity:.17;background-image:radial-gradient(circle at 12% 20%,#fff 0 2px,transparent 2.5px),radial-gradient(circle at 84% 16%,#E4B95C 0 3px,transparent 3.5px),radial-gradient(circle at 70% 82%,#fff 0 2px,transparent 2.5px),radial-gradient(circle at 28% 88%,#E4B95C 0 2px,transparent 2.5px);background-size:150px 130px,210px 170px,180px 160px,240px 190px}
.bs-hero-in{max-width:1060px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1.08fr) minmax(340px,.92fr);gap:clamp(24px,4vw,48px);align-items:center}
.bs-eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:13.5px;font-weight:850;letter-spacing:.09em;text-transform:uppercase;color:#FFE9AE;margin-bottom:15px}.bs-eyebrow:before{content:"";width:26px;height:2px;background:var(--warna-aksen-terang);border-radius:9px}
.bs-hero h1{font-size:calc(clamp(37px,5.7vw,62px) + 1.5px);font-weight:560;line-height:1.02;margin:0 0 16px;letter-spacing:-.025em;max-width:610px}.bs-hero h1 em{color:#FFE09A;font-style:italic}
.bs-hero p{font-size:18px;line-height:1.65;margin:0 0 22px;color:#EAF4EC;max-width:540px}
.bs-cta{display:flex;gap:10px;flex-wrap:wrap}.bs-cta a{min-height:49px;display:inline-flex;align-items:center;gap:9px;padding:0 21px;border-radius:99px;font-weight:800;font-size:16.5px;text-decoration:none;transition:transform .25s,box-shadow .25s}.bs-cta a:hover{transform:translateY(-2px)}.bs-cta .bs-cta-utama{background:#FFFDF8;color:var(--warna-hijau-kiva-gelap);box-shadow:0 10px 24px rgba(0,0,0,.16)}.bs-cta .bs-cta-kedua{border:1.5px solid rgba(255,253,248,.65);color:#FFFDF8}.bs-cta .bs-ikon{font-size:21.5px}
.bs-mini-jenis{display:flex;align-items:center;gap:7px;margin-top:23px;color:#DCEFE1;font-size:14.5px;font-weight:650}.bs-mini-jenis .bs-tumpuk{display:flex}.bs-mini-jenis .bs-lingkar{width:34px;height:34px;margin-left:-6px;border:2px solid #2C8A57;border-radius:50%;display:grid;place-items:center;background:#FFF3D6;color:#79551A;font-size:20.5px}.bs-mini-jenis .bs-lingkar:first-child{margin-left:0}.bs-mini-jenis .bs-lingkar:nth-child(2){background:#DCEEE8;color:#17616A}.bs-mini-jenis .bs-lingkar:nth-child(3){background:#F3D8CF;color:#8A4632}.bs-mini-jenis .bs-lingkar:nth-child(4){background:#E4DEF0;color:#554878}

.bs-papan{position:relative;background:rgba(255,253,248,.96);color:var(--warna-teks);border-radius:28px;padding:20px;box-shadow:0 24px 55px rgba(4,42,25,.28);transform:rotate(1deg)}
.bs-papan:before{content:"";position:absolute;inset:9px;border:1.5px dashed #D8C9A8;border-radius:21px;pointer-events:none}
.bs-papan-atas{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:10px}.bs-papan-atas b{color:var(--warna-utama);font-size:15.5px}.bs-lencana{display:inline-flex;align-items:center;gap:6px;background:#E8F2DF;color:var(--warna-utama-sedang);font-size:13.5px;font-weight:850;padding:6px 9px;border-radius:99px}.bs-lencana i{width:7px;height:7px;background:var(--warna-hijau-kiva);border-radius:50%;box-shadow:0 0 0 0 rgba(23,138,76,.45);animation:bs-denyut 2.2s infinite}
@keyframes bs-denyut{70%{box-shadow:0 0 0 7px rgba(23,138,76,0)}100%{box-shadow:0 0 0 0 rgba(23,138,76,0)}}
.bs-timbang-scene{position:relative;display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px;min-height:178px;padding:8px 4px 0}
.bs-karung-wrap{text-align:center;color:#7A5A24}.bs-karung-wrap .bs-ikon{font-size:93.5px;margin:auto;filter:drop-shadow(0 9px 8px rgba(80,55,15,.14))}.bs-karung-wrap span{display:block;font-size:13.5px;font-weight:750;color:var(--warna-teks-samar);margin-top:-5px}
.bs-skala{position:relative;width:154px;height:154px;border-radius:50%;background:radial-gradient(circle at 50% 42%,#FFFDF8 0 54%,#F4E9CF 55% 68%,#D8BE82 69% 72%,#FFFDF8 73%);border:1px solid #DEC99B;box-shadow:inset 0 0 0 8px rgba(255,255,255,.55),0 14px 28px rgba(76,55,16,.15);display:grid;place-items:center;text-align:center}
.bs-skala:before,.bs-skala:after{content:"";position:absolute;inset:14px;border-radius:50%;background:repeating-conic-gradient(from -80deg,#B99B5B 0 1.4deg,transparent 1.4deg 16deg);-webkit-mask:radial-gradient(circle,transparent 0 62%,#000 63% 70%,transparent 71%);mask:radial-gradient(circle,transparent 0 62%,#000 63% 70%,transparent 71%);opacity:.75}
.bs-jarum{position:absolute;left:50%;bottom:50%;width:4px;height:58px;border-radius:9px;background:#B44E36;transform-origin:50% 100%;transform:translateX(-50%) rotate(-58deg);animation:bs-jarum 2.6s cubic-bezier(.2,1.45,.35,1) .35s forwards;z-index:2}.bs-jarum:after{content:"";position:absolute;left:50%;bottom:-7px;width:15px;height:15px;border-radius:50%;background:var(--warna-utama);transform:translateX(-50%);border:3px solid #FFFDF8}
@keyframes bs-jarum{0%{transform:translateX(-50%) rotate(-58deg)}68%{transform:translateX(-50%) rotate(43deg)}84%{transform:translateX(-50%) rotate(31deg)}100%{transform:translateX(-50%) rotate(37deg)}}
.bs-kg{position:relative;z-index:3;margin-top:62px}.bs-kg strong{display:block;font-size:32.5px;line-height:1;color:var(--warna-utama);font-weight:650;white-space:nowrap}.bs-kg>span{display:block;font-size:13px;color:var(--warna-teks-samar);font-weight:750;margin-top:4px}
.tumpukan{display:grid;grid-template-columns:repeat(3,42px);gap:7px;justify-content:center;align-content:end;padding-bottom:13px}.bs-ubin{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;font-size:26.5px;box-shadow:0 6px 13px rgba(31,61,41,.12);animation:bs-melayang 3.8s ease-in-out infinite}.bs-ubin:nth-child(2n){animation-delay:-1.3s}.bs-ubin:nth-child(3n){animation-delay:-2.2s}
@keyframes bs-melayang{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-5px) rotate(1.5deg)}}
.bs-papan-bawah{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:14px}.bs-papan-bawah div{background:var(--warna-latar);border:1px solid var(--warna-garis);border-radius:15px;padding:10px;text-align:center}.bs-papan-bawah b{display:block;color:var(--warna-utama);font-size:18.5px}.bs-papan-bawah span{font-size:13px;color:var(--warna-teks-samar);font-weight:700}

/* STRIP */
.bs-strip{overflow:hidden;background:#10281C;color:#FFF7DF;border-bottom:1px solid rgba(255,255,255,.08)}
.bs-strip-track{display:flex;width:max-content;animation:bs-jalan 34s linear infinite}.bs-strip:hover .bs-strip-track{animation-play-state:paused}
.bs-strip-set{display:flex;align-items:center;gap:30px;padding:11px 15px 11px 30px;white-space:nowrap;font-size:15px;font-weight:750}.bs-strip-set span{display:inline-flex;align-items:center;gap:8px}.bs-strip-set .bs-ikon{font-size:20.5px;color:var(--warna-aksen-terang)}
@keyframes bs-jalan{to{transform:translateX(-50%)}}

.bs-main{max-width:1060px;margin:0 auto;padding:clamp(30px,4.5vw,48px) clamp(15px,4vw,28px) 64px}
.bs-main section{margin-bottom:52px}.bs-judul-row{display:flex;align-items:end;justify-content:space-between;gap:20px;margin-bottom:18px}
.bs-main h2{font-size:calc(clamp(27px,3.8vw,38px) + 1.5px);font-weight:560;color:var(--warna-utama);line-height:1.12;margin:0 0 8px;letter-spacing:-.02em}.bs-lead{color:var(--warna-teks-lembut);line-height:1.65;margin:0;max-width:650px}
.bs-orna{display:flex;gap:6px;padding-bottom:5px}.bs-orna span{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;font-size:24.5px;transform:rotate(-3deg)}.bs-orna span:nth-child(2){transform:rotate(3deg) translateY(3px)}.bs-orna span:nth-child(3){transform:rotate(-1deg)}

/* KALKULATOR */
.bs-hitung{position:relative;overflow:hidden;background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:28px;padding:clamp(18px,3vw,28px);box-shadow:0 18px 42px rgba(64,52,25,.08)}
.bs-hitung:before{content:"";position:absolute;right:-52px;top:-52px;width:190px;height:190px;border-radius:50%;background:radial-gradient(circle,#F5E3B5 0 32%,#EAF2DC 33% 58%,transparent 59%);opacity:.85}
.bs-hitung-grid{position:relative;display:grid;grid-template-columns:190px 1fr;gap:28px;align-items:stretch}
.bs-pilih-visual{border-radius:22px;background:linear-gradient(160deg,#EAF3E1,#FFF3D6);border:1px solid #E3D5B4;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px 14px;min-height:250px;overflow:hidden;position:relative}
.bs-pilih-visual:before{content:"";position:absolute;inset:0;background-image:radial-gradient(#C8A75E 1.2px,transparent 1.7px);background-size:17px 17px;opacity:.18}
.bs-pilih-ikon{position:relative;width:104px;height:104px;border-radius:36% 64% 58% 42%/48% 40% 60% 52%;background:#FFFDF8;color:var(--warna-utama-sedang);display:grid;place-items:center;font-size:69.5px;box-shadow:0 14px 28px rgba(65,82,38,.15);animation:bs-melayang 4.5s ease-in-out infinite;transition:color .25s,transform .25s}
.bs-pilih-visual b{position:relative;margin-top:15px;color:var(--warna-utama);font-size:19.5px}.bs-pilih-visual span{position:relative;color:var(--warna-teks-samar);font-size:14.5px;font-weight:700;margin-top:3px}
.bs-titik-emas{width:9px;height:9px;border-radius:50%;background:var(--warna-aksen-terang);display:inline-block;flex:0 0 auto}
.bs-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:24px}.bs-chip{min-height:46px;padding:6px 13px 6px 8px;border-radius:99px;border:1.5px solid var(--warna-garis);background:var(--warna-latar);font:inherit;font-size:15px;font-weight:750;color:var(--warna-teks-lembut);cursor:pointer;display:inline-flex;align-items:center;gap:7px;transition:transform .2s,background .2s,color .2s,border-color .2s}.bs-chip .bs-ikon{font-size:24.5px}.bs-chip:hover{transform:translateY(-2px)}.bs-chip.bs-aktif{background:var(--warna-hijau-kiva);border-color:var(--warna-hijau-kiva);color:#FFFDF8;box-shadow:0 8px 18px rgba(23,138,76,.22)}
.bs-slider-head{display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:4px}.bs-slider-head label{font-weight:800;color:var(--warna-utama)}.bs-berat{background:#EAF3E1;color:var(--warna-utama-sedang);border-radius:99px;padding:7px 12px;font-weight:850;white-space:nowrap}
.bs-skala-berat{display:flex;justify-content:space-between;color:var(--warna-teks-samar);font-size:13.5px;font-weight:700;margin-top:-5px}
.bs-hasil{position:relative;display:flex;align-items:center;gap:17px;margin-top:19px;padding:18px;border-radius:20px;background:linear-gradient(110deg,#173D29,#1F6B43);color:#FFFDF8;overflow:hidden}.bs-hasil:after{content:"";position:absolute;right:-24px;bottom:-48px;width:150px;height:150px;border-radius:50%;border:24px solid rgba(228,185,92,.18)}
.bs-koin-besar{position:relative;z-index:1;width:96px;height:96px;flex:0 0 auto;border-radius:50%;background:radial-gradient(circle at 32% 28%,#FFE9A8,#E4B95C 55%,#C9973A);border:6px solid #F6DC9A;box-shadow:0 16px 32px rgba(122,84,20,.28),inset 0 0 0 3px #B9822E;display:flex;align-items:center;justify-content:center;overflow:hidden;animation:bs-koin-melayang 5s ease-in-out infinite}.bs-koin-besar img{width:60px;height:60px;position:relative;z-index:1}.bs-koin-kilau{position:absolute;top:-20%;bottom:-20%;left:-45%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:skewX(-18deg);animation:bs-kilau 1.25s ease .45s 1 both;z-index:2;pointer-events:none}@keyframes bs-koin-melayang{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-6px) rotate(2deg)}}@keyframes bs-kilau{to{left:115%}}
.bs-koin-besar.bs-ledak{animation:bs-ledak .45s cubic-bezier(.2,1.6,.4,1)}@keyframes bs-ledak{40%{transform:scale(1.16) rotate(9deg)}}
.bs-hasil .bs-poin{position:relative;z-index:1;font-size:calc(clamp(38px,6vw,56px) + 1.5px);font-weight:600;line-height:1}.bs-hasil .bs-ket{position:relative;z-index:1;color:#DCEFE1;font-size:15.5px;line-height:1.55}

/* JENIS */
.bs-jenis-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:13px}
.bs-kartu{position:relative;overflow:hidden;background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:22px;padding:17px;min-height:174px;transition:transform .28s,box-shadow .28s}.bs-kartu:hover{transform:translateY(-5px) rotate(-.4deg);box-shadow:0 17px 34px rgba(64,52,25,.13)}
.bs-kartu:before{content:"";position:absolute;right:-28px;top:-28px;width:92px;height:92px;border-radius:50%;background:var(--bs-warna);opacity:.72}.bs-kartu:after{content:"";position:absolute;right:13px;bottom:12px;width:28px;height:28px;border-radius:50%;background-image:radial-gradient(#B99B5B 1.3px,transparent 1.8px);background-size:8px 8px;opacity:.32}
.bs-kartu .bs-wadah{position:relative;z-index:1;width:58px;height:58px;border-radius:19px;background:var(--bs-warna);color:var(--bs-ink);display:grid;place-items:center;font-size:39.5px;margin-bottom:14px;transition:transform .3s}.bs-kartu:hover .bs-wadah{transform:rotate(-5deg) scale(1.06)}
.bs-kartu h3{position:relative;z-index:1;margin:0 0 4px;font-size:18px;color:var(--warna-utama)}.bs-kartu .bs-kategori{position:relative;z-index:1;font-size:13.5px;text-transform:uppercase;letter-spacing:.07em;font-weight:850;color:var(--warna-teks-samar)}
.bs-kartu .bs-tarif{position:relative;z-index:1;display:flex;align-items:baseline;gap:5px;margin-top:13px;color:var(--warna-utama-sedang)}.bs-kartu .bs-tarif b{font-size:26.5px}.bs-kartu .bs-tarif span{font-size:14px;font-weight:750;color:var(--warna-teks-samar)}
.bs-meter{position:relative;z-index:1;height:6px;border-radius:99px;background:#EFE7D3;margin-top:10px;overflow:hidden}.bs-meter i{display:block;height:100%;width:0;border-radius:inherit;background:linear-gradient(90deg,var(--warna-hijau-kiva),var(--warna-aksen-terang));transition:width 1s cubic-bezier(.2,.8,.2,1) .15s}.bs-tampak .bs-meter i{width:var(--bs-lebar)}

/* MOSAIK 171 */
.bs-mosaik-wrap{display:grid;grid-template-columns:.82fr 1.18fr;gap:26px;align-items:center;background:linear-gradient(120deg,#FFF8E8,#EEF5E4);border:1px solid var(--warna-garis);border-radius:28px;padding:clamp(20px,3.5vw,32px);overflow:hidden;position:relative}
.bs-mosaik-wrap:before{content:"";position:absolute;left:-45px;bottom:-70px;width:190px;height:190px;border-radius:50%;background:rgba(228,185,92,.22)}
.bs-mosaik-copy{position:relative}.bs-mosaik-copy .bs-angka{font-size:calc(clamp(52px,7vw,78px) + 1.5px);line-height:.95;color:var(--warna-utama);font-weight:600}.bs-mosaik-copy p{color:var(--warna-teks-lembut);line-height:1.65;margin:12px 0 0}.bs-mosaik-copy b{color:var(--warna-utama-sedang)}
.bs-mosaik{position:relative;display:grid;grid-template-columns:repeat(19,1fr);gap:5px}.bs-titik-kg{aspect-ratio:1;border-radius:38% 62% 55% 45%/48% 42% 58% 52%;background:#8DBA79;opacity:0;transform:scale(.25) rotate(-25deg);transition:opacity .35s,transform .45s cubic-bezier(.2,1.5,.4,1)}.bs-titik-kg:nth-child(7n){background:var(--warna-aksen-terang)}.bs-titik-kg:nth-child(11n){background:#65A98A}.bs-titik-kg:nth-child(17n){background:#D99A72}.bs-tampak .bs-titik-kg{opacity:1;transform:scale(1) rotate(0)}

/* LANGKAH */
.bs-langkah{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.bs-langkah article{position:relative;overflow:hidden;background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:24px;padding:20px;transition:transform .28s,box-shadow .28s}.bs-langkah article:hover{transform:translateY(-4px);box-shadow:0 16px 32px rgba(64,52,25,.11)}
.bs-adegan{height:112px;border-radius:18px;background:var(--bs-warna);position:relative;overflow:hidden;margin-bottom:17px}.bs-adegan:before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(23,61,41,.18) 1.2px,transparent 1.7px);background-size:16px 16px;opacity:.35}
.bs-adegan .bs-utama-ikon{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);font-size:73.5px;color:var(--bs-ink);animation:bs-melayang 4.2s ease-in-out infinite}.bs-adegan .bs-kecil{position:absolute;width:38px;height:38px;border-radius:13px;background:rgba(255,253,248,.88);display:grid;place-items:center;font-size:26.5px;color:var(--bs-ink);box-shadow:0 7px 15px rgba(50,50,30,.12);animation:bs-melayang 3.6s ease-in-out infinite}.bs-adegan .bs-kecil.bs-bs-a{left:15px;top:14px}.bs-adegan .bs-kecil.bs-b{right:15px;bottom:13px;animation-delay:-1.7s}
.bs-no{position:absolute;right:15px;top:15px;z-index:2;width:34px;height:34px;border-radius:50%;background:var(--warna-utama);color:#FFF7DF;display:grid;place-items:center;font-weight:900;box-shadow:0 7px 16px rgba(23,61,41,.2)}
.bs-langkah h3{margin:0 0 7px;font-size:19.5px;color:var(--warna-utama)}.bs-langkah p{margin:0;font-size:16px;line-height:1.65;color:var(--warna-teks-lembut)}

/* PENUTUP */
.bs-tutup{position:relative;overflow:hidden;background:linear-gradient(118deg,rgba(23,61,41,.97),rgba(16,40,28,.97)),url('/tekstur-terrazzo.jpg');background-size:auto,520px;border-radius:28px;color:#FFFDF8;padding:clamp(24px,4vw,38px);display:grid;grid-template-columns:1fr auto;gap:24px;align-items:center}
.bs-tutup .bs-main h2{color:#FFFDF8;margin-bottom:7px}.bs-tutup p{margin:0;color:#DCEFE1;line-height:1.65;max-width:590px}
.bs-ektp{position:relative;width:210px;height:132px;border-radius:18px;background:linear-gradient(135deg,#FFF3D6,#DCEEE8);color:var(--warna-utama);padding:16px;transform:rotate(3deg);box-shadow:0 18px 34px rgba(0,0,0,.25);transition:transform .35s}.bs-tutup:hover .bs-ektp{transform:rotate(0) translateY(-4px)}
.bs-ektp .bs-chip-ktp{width:38px;height:28px;border-radius:7px;background:linear-gradient(135deg,#E4B95C,#C08A2D);margin-bottom:18px}.bs-ektp b{display:block;font-size:16.5px}.bs-ektp span{font-size:13.5px;color:var(--warna-teks-lembut)}.bs-logo-saldo{position:absolute;right:14px;bottom:13px;width:42px;height:42px}
.bs-tutup a{grid-column:1/-1;justify-self:start;min-height:52px;display:inline-flex;align-items:center;gap:9px;padding:0 25px;border-radius:99px;background:var(--warna-aksen-terang);color:#10281C;font-weight:900;text-decoration:none;transition:transform .25s}.bs-tutup a:hover{transform:translateY(-2px)}
.bs-catatan{display:flex;gap:9px;align-items:flex-start;font-size:14.5px;color:var(--warna-teks-samar);line-height:1.6;margin-top:15px}.bs-catatan .bs-ikon{font-size:20.5px;flex:0 0 auto;color:var(--warna-utama-sedang);margin-top:1px}

/* REVEAL */
.bs-muncul{opacity:0;transform:translateY(24px);transition:opacity .7s ease,transform .7s cubic-bezier(.2,.8,.2,1)}.bs-muncul.bs-tampak{opacity:1;transform:none}.bs-jeda1{transition-delay:.08s}.bs-jeda2{transition-delay:.16s}.bs-jeda3{transition-delay:.24s}
.bs-naik{animation:bs-naik .75s cubic-bezier(.2,.8,.2,1) both}.bs-naik.bs-jeda1{animation-delay:.1s}.bs-naik.bs-jeda2{animation-delay:.2s}.bs-naik.bs-jeda3{animation-delay:.32s}
@keyframes bs-naik{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:none}}

@media(max-width:820px){
 .bs-hero-in{grid-template-columns:1fr}.bs-papan{max-width:560px}.bs-jenis-grid{grid-template-columns:repeat(2,1fr)}.bs-langkah{grid-template-columns:1fr}.bs-langkah article{display:grid;grid-template-columns:150px 1fr;gap:18px;align-items:center}.bs-adegan{height:132px;margin:0}.bs-mosaik-wrap{grid-template-columns:1fr}.bs-hitung-grid{grid-template-columns:150px 1fr;gap:18px}
}
@media(max-width:560px){
 .bs-header nav a:not(:nth-last-child(2)){display:none}.bs-hero{padding-top:25px}.bs-hero h1{font-size:40.5px}.bs-hero p{font-size:17px}.bs-cta a{flex:1;justify-content:center;padding:0 13px}
 .bs-papan{padding:16px;border-radius:24px}.bs-timbang-scene{grid-template-columns:78px 1fr 78px;min-height:158px;gap:2px}.bs-karung-wrap .bs-ikon{font-size:69.5px}.bs-skala{width:138px;height:138px}.bs-kg strong{font-size:30.5px}.bs-jarum{height:50px}.tumpukan{grid-template-columns:repeat(2,36px);gap:6px}.bs-ubin{width:36px;height:36px;font-size:23.5px;border-radius:12px}.bs-ubin:nth-child(n+5){display:none}
 .bs-papan-bawah div{padding:9px 4px}.bs-papan-bawah b{font-size:16.5px}.bs-papan-bawah span{font-size:12px}
 .bs-judul-row{align-items:start}.bs-orna{display:none}.bs-main section{margin-bottom:42px}
 .bs-hitung{padding:16px;border-radius:24px}.bs-hitung-grid{grid-template-columns:1fr;gap:16px}.bs-pilih-visual{min-height:154px;display:grid;grid-template-columns:96px 1fr;grid-template-rows:auto auto;column-gap:16px;text-align:left;justify-content:start;padding:16px}.bs-pilih-ikon{width:88px;height:88px;font-size:59.5px;grid-row:1/3}.bs-pilih-visual b{grid-column:2;align-self:end;margin:0;font-size:20.5px}.bs-pilih-visual>span:last-child{grid-column:2;align-self:start;margin:2px 0 12px}
 .bs-chips{gap:7px}.bs-chip{min-height:44px;padding:5px 11px 5px 7px;font-size:14.5px}.bs-chip .bs-ikon{font-size:22.5px}
 .bs-hasil{gap:13px;padding:16px}.bs-koin-besar{width:78px;height:78px;border-width:5px}.bs-koin-besar img{width:49px;height:49px}.bs-hasil .bs-poin{font-size:41.5px}
 .bs-jenis-grid{gap:10px}.bs-kartu{min-height:158px;padding:14px;border-radius:19px}.bs-kartu .bs-wadah{width:50px;height:50px;font-size:34.5px;margin-bottom:11px}.bs-kartu h3{font-size:16.5px}.bs-kartu .bs-tarif b{font-size:23.5px}
 .bs-mosaik{gap:4px}.bs-mosaik-wrap{padding:20px;border-radius:24px}
 .bs-langkah article{grid-template-columns:112px 1fr;gap:14px;padding:14px;border-radius:21px}.bs-langkah .bs-no{left:22px;top:22px;right:auto;width:30px;height:30px}.bs-adegan{height:118px;border-radius:16px}.bs-adegan .bs-utama-ikon{font-size:59.5px}.bs-adegan .bs-kecil{width:31px;height:31px;font-size:21.5px}.bs-adegan .bs-kecil.bs-bs-a{left:8px;top:8px}.bs-adegan .bs-kecil.bs-b{right:8px;bottom:8px}.bs-langkah h3{font-size:18px}.bs-langkah p{font-size:15px;line-height:1.55}
 .bs-tutup{grid-template-columns:1fr}.bs-ektp{width:190px;height:120px}.bs-tutup a{width:100%;justify-content:center}
}
`;
