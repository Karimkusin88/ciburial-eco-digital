"use client";
import { useState } from "react";
import { ALOKASI, Transaksi } from "./types";
import { fRp } from "./types";
import { SEABANK_REKENING } from "@/lib/konstanta";
import FormDonasiMidtrans from "./FormDonasiMidtrans";
import FormDonasiPayPal from "./FormDonasiPayPal";
import { useBahasa } from "@/lib/bahasa";
import { DOMAIN_TAMPIL } from "@/lib/domain";
import { FileText, BookOpen, Target, Lightbulb, PenTool, Landmark, Wheat, Zap, ShoppingCart, Coins, Crypto, Heart, QrCode, Search, MapPin, Globe } from "@/components/ui/IkonTangan";

interface ProposalTabProps {
  transaksi: Transaksi[];
}

export default function ProposalTab({ transaksi }: ProposalTabProps) {
  const [bahasa] = useBahasa();
  const [propOpen, setPropOpen] = useState<number | null>(null);
  const [formDonasiTerbuka, setFormDonasiTerbuka] = useState(false);
  const [formPayPalTerbuka, setFormPayPalTerbuka] = useState(false);

  const sections = [
    {
      title: "Surat Pengantar", icon: <FileText size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ fontSize: 15.5, lineHeight: 1.9, color: "var(--ts)" }}>
          <div style={{ padding: "clamp(12px, 3vw, 16px) clamp(16px, 4vw, 20px)", background: "var(--cr)", borderRadius: 12, border: "1px solid var(--bo)", marginBottom: 20 }}>
            <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--tm)", letterSpacing: ".08em", marginBottom: 4 }}>Nomor: 01/CBM/III/2026 &nbsp;|&nbsp; Hal: Permohonan Dukungan & Kolaborasi</div>
            <div style={{ fontSize: 12.5, color: "var(--tm)" }}>Lampiran: 1 (Satu) Berkas Proposal</div>
          </div>
          <p style={{ marginBottom: 14 }}>Kepada Yth, <strong>[Instansi / Perusahaan / Donatur]</strong> di Tempat. Dengan hormat,</p>
          <p style={{ marginBottom: 14 }}>Puji syukur ke hadirat Tuhan Yang Maha Esa atas segala limpahan rahmat-Nya. Bersama surat ini, kami dari Karang Taruna Ciburial bermaksud menyampaikan proposal program <strong>"Ciburial Eco Digital"</strong>.</p>
          <p style={{ marginBottom: 28 }}>Ciburial Eco Digital adalah program digital Karang Taruna Ciburial di Kampung Ciburial RW 08, Desa Hanjuang, Bungbulang, Garut. Tahap pertama yang sedang kami kerjakan adalah pemasangan 20 titik PJU; rinciannya ada di Bab VI. Pengerjaannya swadaya oleh pemuda kampung, dukungan yang kami mohon adalah untuk belanja materialnya. Setiap dukungan yang masuk tercatat terbuka di halaman Transparansi website kami.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 180px),1fr))", gap: "clamp(8px, 2vw, 12px)" }}>
            {[
              { role: "Ketua Karang Taruna Ciburial", name: "— Soon —", label: "Tanda Tangan & Stempel" },
              { role: "Ketua DKM Ciburial", name: "Bpk. Pupu Apipudin", label: "Mengetahui / Menyetujui" },
              { role: "Ketua RW Kp. Ciburial", name: "Bpk. Enang", label: "Mengetahui / Menyetujui" },
            ].map((s, i) => (
              <div key={i} style={{ padding: "clamp(12px, 3vw, 16px)", background: "var(--cr)", borderRadius: 12, border: "1px solid var(--bo)", textAlign: "center" }}>
                <div style={{ fontSize: 11.5, fontWeight: 700, color: "var(--tm)", letterSpacing: ".07em", textTransform: "uppercase", marginBottom: 40 }}>{s.label}</div>
                <div style={{ borderTop: "1px solid var(--bo)", paddingTop: 12 }}>
                  <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--tp)" }}>{s.name}</div>
                  <div style={{ fontSize: 12.5, color: "var(--go)", fontWeight: 600, marginTop: 3 }}>{s.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )
    },
    {
      title: "Bab I — Latar Belakang", icon: <BookOpen size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ fontSize: 15.5, lineHeight: 1.9, color: "var(--ts)" }}>
          <p style={{ marginBottom: 16 }}>Kampung Ciburial ada di RW 08 Desa Hanjuang, Bungbulang, Garut. Warga bertani dan beternak, tapi hasil kebun belum terjual langsung dan jalan kampung belum terang semua — itu sebabnya tahap pertama program ini adalah PJU.</p>
          <p style={{ marginBottom: 16 }}>Karang Taruna Ciburial menjalankan Ciburial Eco Digital untuk mengurus itu satu per satu: hasil warga dijual di Marketplace, sampah ditimbang di bank sampah, anak-anak belajar di Ruang Belajar, dan uang program dicatat terbuka di Transparansi.</p>
          <p>Tujuannya sederhana: warga bisa maju tanpa harus meninggalkan kampung dan nilai yang dijaga bersama.</p>
        </div>
      )
    },
    {
      title: "Bab II — Tujuan Program", icon: <Target size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: "clamp(8px, 2vw, 10px)" }}>
          {[
            { n: "01", t: "Program warga", d: "Kegiatan keagamaan dan sosial warga dicatat dan diumumkan lewat website, supaya jadwalnya tidak hanya beredar dari mulut ke mulut." },
            { n: "02", t: "Jalan ke masjid terang", d: "Memasang PJU di jalan yang dilalui warga menuju Masjid Al Husain. Tahap 1 sebanyak 20 titik." },
            { n: "03", t: "Anak-anak belajar", d: "Ruang Belajar dan perpustakaan kampung untuk anak dan pemuda: buku, video pelajaran, dan komputer." },
            { n: "04", t: "Hasil warga terjual", d: "Hasil kebun dan barang warga dijual di Marketplace Ciburial, diantar kurir kampung atau ekspedisi." },
          ].map((item, i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: "clamp(12px, 3vw, 16px) clamp(14px, 4vw, 18px)", background: "var(--cr)", borderRadius: 12, border: "1px solid var(--bo)" }}>
              <span className="fnt" style={{ fontSize: 13.5, fontWeight: 700, color: "var(--go)", minWidth: 22 }}>{item.n}</span>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--tp)", marginBottom: 4 }}>{item.t}</div>
                <div style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--ts)" }}>{item.d}</div>
              </div>
            </div>
          ))}
        </div>
      )
    },
    {
      title: "Bab III — Visi & Misi", icon: <Lightbulb size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ fontSize: 15.5, lineHeight: 1.9, color: "var(--ts)" }}>
          <p style={{ marginBottom: 12 }}>Anak dan pemuda Ciburial punya tempat belajar di kampung sendiri.</p>
          <p style={{ marginBottom: 12 }}>Hasil kebun, ternak, dan produk warga bisa dijual langsung lewat Marketplace.</p>
          <p>Uang program dicatat di buku kas Transparansi yang terbuka untuk umum.</p>
        </div>
      )
    },
    {
      title: "Bab IV — Program yang Dikerjakan", icon: <PenTool size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {[
            { icon: <Landmark size={21.5} strokeWidth={1.5} color="currentColor" />, t: "Balai Warga dan Ruang Belajar", d: "Balai Warga dipakai untuk pengajian pemuda, perpustakaan kampung, dan kelas teknologi; Masjid Al Husain tetap pusat ibadah." },
            { icon: <Wheat size={21.5} strokeWidth={1.5} color="currentColor" />, t: "Pertanian dan Pengelolaan Sampah", d: "Sayur dan ternak warga dikelola bersama. Kotoran hewan jadi pupuk kompos, sampah plastik dipilah lewat bank sampah." },
            { icon: <Zap size={21.5} strokeWidth={1.5} color="currentColor" />, t: "PJU dan ronda kampung", d: "PJU dipasang bertahap, mulai 20 titik di RT 01 dan RT 02. Jadwal ronda dan kehadiran regu dicatat di halaman Ronda." },
            { icon: <ShoppingCart size={21.5} strokeWidth={1.5} color="currentColor" />, t: "Marketplace Ciburial", d: "Tempat warga menjual produk warga, hasil panen, dan produk ternak, diantar kurir kampung atau ekspedisi." },
            { icon: <Coins size={21.5} strokeWidth={1.5} color="currentColor" />, t: "Dana Dukungan Terbuka", d: "Dukungan warga dicatat terbuka. Bisa lewat QRIS atau transfer, lalu terlihat di laporan Transparansi Dana." },
          ].map((p, i) => (
            <div key={i} style={{ display: "flex", gap: 14, padding: "clamp(12px, 3vw, 15px) clamp(14px, 4vw, 18px)", background: "var(--cr)", borderRadius: 12, border: "1px solid var(--bo)", alignItems: "flex-start" }}>
              <span style={{ fontSize: 23.5, minWidth: 28 }}>{p.icon}</span>
              <div>
                <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--tp)", marginBottom: 3 }}>{p.t}</div>
                <div style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--ts)" }}>{p.d}</div>
              </div>
            </div>
          ))}
        </div>
      )
    },
    {
      title: "Bab V — Tata Kelola & Struktur Kepengurusan", icon: <Landmark size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          {[
            {
              group: "A. Dewan Pelindung & Penasihat", items: [
                "Tokoh Agama: [Hasil Voting]",
                "Kepala Kewilayahan: Bpk. Enang (Ketua RW)",
                "Koordinator: Ketua RT 01 (Sarip Hidayat), RT 02 (Oneng), RT 03 (Mumun)",
              ]
            },
            {
              group: "B. Pengawas Dana", items: [
                "Pengawas Dana Dukungan: Bpk. Pupu Apipudin",
              ]
            },
            {
              group: "C. Tim Pelaksana Program (Karang Taruna Ciburial)", items: [
                "Ketua Pelaksana : [Hasil Voting]",
                "Sekretaris & Administrasi: [Hasil Voting]",
                "Bendahara Program: [Hasil Voting]",
              ]
            },
            {
              group: "D. 4 Divisi Operasional", items: [
                "Keagamaan dan dana sosial — pengajian, santunan, tanggap bencana",
                "Bangunan dan lingkungan kampung — balai warga, lampu jalan, saluran air",
                "Pertanian dan usaha warga — kebun, bank sampah, lapak jualan",
                "Website dan publikasi — website kampung, internet warga, laporan dana",
              ]
            },
          ].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--go)", letterSpacing: ".07em", textTransform: "uppercase", marginBottom: 10 }}>{s.group}</div>
              <div style={{ display: "flex", flexDirection: "column", gap: "clamp(4px, 1vw, 6px)" }}>
                {s.items.map((item, j) => (
                  <div key={j} style={{ padding: "clamp(8px, 2vw, 10px) clamp(12px, 3vw, 16px)", background: "var(--cr)", borderRadius: 10, border: "1px solid var(--bo)", fontSize: 14.5, color: "var(--ts)" }}>{item}</div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )
    },
    {
      title: "Bab VI — RAB Tahap 1 (Target Rp 12.955.000)", icon: <Coins size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <p style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--ts)", marginBottom: 8 }}>
            Tahap 1 memasang 20 titik PJU, mulai dari RT 01 dan RT 02. Kalau tahap ini beres dan dananya cukup, pemasangan dilanjutkan ke titik berikutnya di kampung.
          </p>
          <p style={{ fontSize: 14.5, lineHeight: 1.7, color: "var(--ts)", marginBottom: 8, padding: "clamp(8px, 2vw, 12px) clamp(12px, 3vw, 16px)", background: "rgba(184,148,63,.07)", borderRadius: 10, border: "1px solid rgba(184,148,63,.18)" }}>
            <Lightbulb size={15.5} style={{ display: "inline", marginRight: 4 }} /> <strong>Catatan:</strong> Pemasangan dan kelistrikannya dikerjakan sendiri oleh pemuda kampung. Dukungan dana dipakai untuk belanja material.
          </p>
          <div style={{ padding: "clamp(12px, 3vw, 16px)", background: "var(--cr)", borderRadius: 13, border: "1px solid var(--bo)", marginBottom: 4 }}>
            <div style={{ fontSize: 15.5, fontWeight: 700, color: "var(--tp)", marginBottom: 12 }}>💡 Rincian Anggaran Material (20 Titik PJU - Tahap 1):</div>
            <ul style={{ fontSize: 14.5, lineHeight: 1.8, color: "var(--ts)", paddingLeft: 20, margin: 0 }}>
              <li><strong>20 Tiang PJU Stainless</strong> = Rp 6.920.000</li>
              <li><strong>20 pcs Lampu PJU Cobra 50Watt</strong> = Rp 2.100.000</li>
              <li><strong>Kabel Twisted SR 2x10mm (500 meter)</strong> = Rp 2.900.000</li>
              <li><strong>Semen & Pasir (untuk pondasi)</strong> = Rp 500.000</li>
              <li><strong>Cetakan PJU</strong> = Rp 385.000</li>
              <li><strong>Cat & Material Pendukung</strong> = Rp 150.000</li>
            </ul>
          </div>
          <div style={{ padding: "clamp(12px, 3vw, 16px) clamp(16px, 4vw, 22px)", background: "var(--fo)", borderRadius: 14, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 14.5, fontWeight: 700, color: "var(--cr)" }}>TOTAL KEBUTUHAN TAHAP 1</span>
            <div style={{ textAlign: "right" }}>
              <span className="fnt" style={{ fontSize: 23.5, fontWeight: 600, color: "var(--gl)" }}>Rp 12.955.000</span>
              <div style={{ fontSize: 12.5, color: "rgba(250,248,243,.45)" }}>Dua Belas Juta Sembilan Ratus Lima Puluh Lima Ribu Rupiah</div>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "Bab VII — Penyaluran Dana & Penutup", icon: <Heart size={21.5} strokeWidth={1.5} color="currentColor" />,
      content: (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%, 200px),1fr))", gap: "clamp(8px, 2vw, 12px)", marginBottom: 24 }}>
            {[
              { id: "bank", icon: <Landmark size={25.5} strokeWidth={1.5} />, t: "Transfer Bank", detail: `No. Rek: ${SEABANK_REKENING}\nA.n: Ubay Rahmat H`, copyText: SEABANK_REKENING },
              { id: "evm", icon: <Crypto size={25.5} strokeWidth={1.5} />, t: "Crypto (EVM)", detail: "0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb", copyText: "0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb" },
              { id: "paypal", icon: <img src="/logo-paypal-simbol.png" alt="PayPal" width={23} height={27} style={{ objectFit: "contain" }} />, t: "PayPal", detail: formPayPalTerbuka ? "ISI NAMA & NOMINAL US$ DI BAWAH" : "KLIK UNTUK ISI NAMA & NOMINAL US$" },
              { id: "midtrans", icon: <QrCode size={27.5} strokeWidth={1.5} />, t: "QRIS & E-Wallet", detail: formDonasiTerbuka ? "ISI NAMA & NOMINAL DI BAWAH" : "KLIK UNTUK ISI NAMA & NOMINAL" },
            ].map((m, i) => (
              <div key={i} onClick={m.id === "midtrans" ? () => setFormDonasiTerbuka(!formDonasiTerbuka) : m.id === "paypal" ? () => setFormPayPalTerbuka(!formPayPalTerbuka) : undefined} style={{ padding: "clamp(14px, 4vw, 18px)", background: "var(--fo)", borderRadius: 14, cursor: m.id === "midtrans" || m.id === "paypal" ? "pointer" : "default", transition: "background .2s" }}
                onMouseEnter={e => m.id === "midtrans" || m.id === "paypal" ? (e.currentTarget.style.background = "var(--cd)") : undefined}
                onMouseLeave={e => m.id === "midtrans" || m.id === "paypal" ? (e.currentTarget.style.background = "var(--fo)") : undefined}
              >
                <div style={{ fontSize: 25.5, marginBottom: 8 }}>{m.icon}</div>
                <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--cr)", marginBottom: 4 }}>{m.t}</div>

                {m.detail && (
                  <div style={{ fontSize: 12.5, color: m.id === "midtrans" || m.id === "paypal" ? "var(--gl)" : "rgba(250,248,243,.35)", fontWeight: m.id === "midtrans" || m.id === "paypal" ? 700 : 400, marginTop: 9, whiteSpace: "pre-line", wordBreak: "break-all" }}>
                    {m.detail}
                  </div>
                )}
                {m.copyText && (
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      navigator.clipboard.writeText(m.copyText!);
                      alert("Disalin: " + m.copyText);
                    }}
                    style={{ marginTop: 8, background: "rgba(255,255,255,.15)", border: "none", color: "var(--cr)", padding: "4px 10px", borderRadius: 6, fontSize: 11.5, fontWeight: 700, cursor: "pointer", display: "inline-block" }}
                  >
                    SALIN
                  </button>
                )}
              </div>
            ))}
          </div>
          {formDonasiTerbuka && (
            <div style={{ borderRadius: 14, overflow: "hidden", border: "1.5px solid var(--bo)", marginBottom: 24 }}>
              <FormDonasiMidtrans />
            </div>
          )}
          {formPayPalTerbuka && (
            <div style={{ borderRadius: 14, overflow: "hidden", border: "1.5px solid var(--bo)", marginBottom: 24 }}>
              <FormDonasiPayPal />
            </div>
          )}
          <p style={{ fontSize: 15.5, lineHeight: 1.9, color: "var(--ts)", marginBottom: 24 }}>
            Dukungan yang masuk bisa dicek sendiri di halaman Transparansi. Terima kasih sudah membaca proposal ini.
          </p>
          <div style={{ padding: "clamp(16px, 4vw, 20px) clamp(18px, 4vw, 26px)", background: "var(--ea)", borderRadius: 18 }}>
            <p dir="rtl" className="fnt" style={{ fontSize: "calc(clamp(15px,2.5vw,19px) + 1.5px)", lineHeight: 1.8, color: "var(--cr)", marginBottom: 8 }}>
              رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ
            </p>
            <p style={{ fontSize: 14.5, fontStyle: "italic", color: "rgba(250,248,243,.55)", lineHeight: 1.8 }}>
              "Ya Tuhan kami, berilah mereka kebaikan di dunia dan di akhirat, dan lindungilah dari siksa neraka."
              <span style={{ fontStyle: "normal", fontWeight: 700, color: "var(--gl)" }}> — QS. Al-Baqarah: 201</span>
            </p>
          </div>
          <div style={{ marginTop: 22, textAlign: "right" }}>
            <div style={{ fontSize: 14.5, fontWeight: 700, color: "var(--tp)" }}>Hormat Kami,</div>
            <div className="fnt" style={{ fontSize: 23.5, fontWeight: 600, color: "var(--fo)", fontStyle: "italic" }}>Karang Taruna Ciburial</div>
          </div>
        </div>
      )
    },
  ];

  return (
    <div className="pi" style={{ paddingTop: "clamp(48px,8vw,106px)", paddingBottom: "clamp(48px,8vw,106px)" }}>
      <div style={{ maxWidth: 900, margin: "0 auto", padding: "0 clamp(16px,3vw,28px)" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div className="dl dlc" />
          <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: ".2em", textTransform: "uppercase", color: "var(--go)", marginBottom: 14 }}>Dokumen Resmi — No. 01/CBM/III/2026</div>
          <h1 className="fnt" style={{ fontSize: "calc(clamp(30px,5vw,58px) + 1.5px)", fontWeight: 300, color: "var(--fo)", lineHeight: 1.05, letterSpacing: "-.025em", marginBottom: 10 }}>
            {bahasa === "en" ? <>Program Proposal</> : <>Proposal Program</>}
          </h1>
        </div>

        {/* Info strip */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, justifyContent: "center", marginBottom: 44 }}>
          {[{ icon: <Search size={25.5} strokeWidth={1.5} />, l: DOMAIN_TAMPIL }, { icon: <FileText size={17.5} strokeWidth={1.5} />, l: "halo@ciburial.org" }, { icon: <MapPin size={17.5} strokeWidth={1.5} />, l: "Garut, Jawa Barat 44165" }].map((item, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 8, padding: "clamp(6px, 2vw, 9px) clamp(12px, 3vw, 18px)", background: "var(--cw)", border: "1px solid var(--bo)", borderRadius: 99 }}>
              <span>{item.icon}</span><span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--ts)" }}>{item.l}</span>
            </div>
          ))}
        </div>

        {/* Accordion sections */}
        {sections.map((section, i) => (
          <div key={i} style={{ marginBottom: 8 }}>
            <button
              onClick={() => setPropOpen(propOpen === i ? null : i)}
              style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", padding: "clamp(16px, 4vw, 20px) clamp(16px, 4vw, 26px)", background: propOpen === i ? "var(--fo)" : "var(--cw)", border: "1px solid var(--bo)", borderRadius: propOpen === i ? "18px 18px 0 0" : 18, cursor: "pointer", transition: "background .25s,border-radius .25s", textAlign: "left" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 21.5 }}>{section.icon}</span>
                <span style={{ fontSize: 16.5, fontWeight: 700, color: propOpen === i ? "var(--cr)" : "var(--tp)" }}>{section.title}</span>
              </div>
              <span style={{ fontSize: 21.5, color: propOpen === i ? "var(--gl)" : "var(--tm)", transition: "transform .3s", transform: propOpen === i ? "rotate(45deg)" : "rotate(0)", display: "block" }}>+</span>
            </button>
            <div className={`ac ${propOpen === i ? "op" : ""}`} style={{ border: "1px solid var(--bo)", borderTop: "none", borderRadius: "0 0 18px 18px", padding: propOpen === i ? "clamp(16px, 4vw, 26px)" : "0 clamp(16px, 4vw, 26px)", background: "var(--cw)" }}>
              {section.content}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
