"use client";
import { Recycle, Users, Wallet } from "@/components/ui/IkonTangan";
import Reveal from "@/components/ui/Reveal";
import { Transaksi, fRp } from "./types";
import { FOTO_MASJID, FOTO_MASJID_ALT } from "@/lib/foto-kampung";

/**
 * Sisa isi beranda setelah penyederhanaan: strip angka ringkas
 * dan panel masjid satu kalimat. Kartu produk/kabar dikeluarkan —
 * sudah ada di tab Marketplace dan Kegiatan.
 */
export default function HidupKampung({
  transaksi = [], jiwa, sampahKg,
}: {
  transaksi?: Transaksi[];
  jiwa: number | null; sampahKg: number | null;
}) {
  const saldo = transaksi.reduce((s, t) => s + (t.tipe === "masuk" ? t.jumlah : -t.jumlah), 0);

  const angka = [
    { icon: <Users size={20.5} strokeWidth={1.6} />, nilai: jiwa === null ? "…" : jiwa.toLocaleString("id-ID"), label: "jiwa" },
    { icon: <Recycle size={20.5} strokeWidth={1.6} />, nilai: sampahKg === null ? "…" : `${sampahKg.toLocaleString("id-ID")} kg`, label: "bank sampah" },
    { icon: <Wallet size={20.5} strokeWidth={1.6} />, nilai: transaksi.length ? fRp(saldo) : "—", label: "saldo kas" },
  ];

  return (
    <>
      <section aria-label="Angka kampung" className="kiva-angka">
        <div className="kiva-angka-dalam">
          {angka.map((a) => (
            <div key={a.label} className="kiva-angka-item">
              <span className="kiva-angka-ikon">{a.icon}</span>
              <strong>{a.nilai}</strong>
              <small>{a.label}</small>
            </div>
          ))}
        </div>
      </section>

      <section className="kiva-masjid" aria-label="Masjid Al Husain">
        <div className="kiva-dalam kiva-masjid-dalam">
          <Reveal>
            <div className="kiva-masjid-foto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={FOTO_MASJID} alt={FOTO_MASJID_ALT} loading="lazy" />
            </div>
          </Reveal>
          <Reveal delay={90}>
            <div className="kiva-masjid-isi">
              <h2 className="fnt">Masjid Al Husain</h2>
              <p>Tempat warga berkumpul dan bermusyawarah.</p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
