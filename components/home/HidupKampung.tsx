"use client";
import { CalendarDays, Leaf, MapPin, Recycle, Users, Wallet, ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import { Kegiatan, Produk, TabType, Transaksi, fRp } from "./types";
import { FOTO_MASJID, FOTO_MASJID_ALT, FOTO_TANPA_FOTO } from "@/lib/foto-kampung";

const fmtTgl = (s?: string) => {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
};
const fotoKegiatan = (k: Kegiatan) => k.fotos?.find(Boolean) || k.foto || "";
const fotoProduk = (p: Produk) => p.fotos?.find(Boolean) || p.foto || "";

/**
 * Beranda rasa Kiva, jiwa Ciburial: strip angka pucat, kartu cerita
 * putih membulat (foto di atas, pill lokasi, teks rumus manusia,
 * tag kecil, tombol pill hijau), panel masjid foto besar.
 * Data asli dari database; kosong ditampilkan jujur, tanpa karangan.
 */
export default function HidupKampung({
  kegiatan = [], produk = [], transaksi = [], jiwa, sampahKg, onNavigate,
}: {
  kegiatan?: Kegiatan[]; produk?: Produk[]; transaksi?: Transaksi[];
  jiwa: number | null; sampahKg: number | null;
  onNavigate: (t: TabType) => void;
}) {
  const sekarang = Date.now();
  const mendatang = [...kegiatan]
    .filter((k) => new Date(k.tanggal).getTime() >= sekarang - 86400000)
    .sort((a, b) => +new Date(a.tanggal) - +new Date(b.tanggal));
  const kabar = (mendatang.length ? mendatang : kegiatan).slice(0, 3);
  const hasilBumi = produk.slice(0, 3);
  const saldo = transaksi.reduce((s, t) => s + (t.tipe === "masuk" ? t.jumlah : -t.jumlah), 0);

  const angka = [
    { icon: <Users size={20} strokeWidth={1.6} />, nilai: jiwa === null ? "…" : jiwa.toLocaleString("id-ID"), label: "jiwa tercatat" },
    { icon: <Recycle size={20} strokeWidth={1.6} />, nilai: sampahKg === null ? "…" : `${sampahKg.toLocaleString("id-ID")} kg`, label: "bank sampah terkumpul" },
    { icon: <Wallet size={20} strokeWidth={1.6} />, nilai: transaksi.length ? fRp(saldo) : "—", label: "saldo kas terbuka" },
    { icon: <CalendarDays size={20} strokeWidth={1.6} />, nilai: kegiatan.length ? kegiatan.length.toLocaleString("id-ID") : "—", label: "kegiatan tercatat" },
  ];

  return (
    <>
      {/* Strip angka kampung — bukti, bukan janji */}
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

      {/* Hasil bumi warga — kartu cerita */}
      <section className="kiva-seksi">
        <div className="kiva-dalam">
          <div className="kiva-judul-baris">
            <h2 className="fnt">Hasil bumi warga</h2>
            <button type="button" className="kiva-tautan" onClick={() => onNavigate("marketplace")}>
              Semua produk <ArrowRight size={15} />
            </button>
          </div>
          {hasilBumi.length ? (
            <div className="kiva-kartu-grid">
              {hasilBumi.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <article className="kiva-kartu">
                    <div className="kiva-kartu-foto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={fotoProduk(p) || FOTO_TANPA_FOTO} alt={p.nama} loading="lazy" />
                      <span className="kiva-pill-lokasi"><MapPin size={12} /> RW 08, Hanjuang</span>
                    </div>
                    <div className="kiva-kartu-isi">
                      <p className="kiva-rumus"><strong>{p.nama}</strong> dari {p.toko?.nama_toko || "warga Ciburial"}</p>
                      {p.tag ? <span className="kiva-tag">{p.tag}</span> : null}
                      <div className="kiva-kartu-kaki">
                        <b>{fRp(p.harga)}</b>
                        <button type="button" className="kiva-tombol-hijau" onClick={() => onNavigate("marketplace")}>Lihat produk</button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="kiva-kosong">Belum ada produk warga.</p>
          )}
        </div>
      </section>

      {/* Kabar kampung — kartu cerita kegiatan */}
      <section className="kiva-seksi kiva-seksi-pucat">
        <div className="kiva-dalam">
          <div className="kiva-judul-baris">
            <h2 className="fnt">Kabar kampung</h2>
            <button type="button" className="kiva-tautan" onClick={() => onNavigate("kegiatan")}>
              Semua kegiatan <ArrowRight size={15} />
            </button>
          </div>
          {kabar.length ? (
            <div className="kiva-kartu-grid">
              {kabar.map((k, i) => (
                <Reveal key={k.id} delay={i * 70}>
                  <article className="kiva-kartu">
                    <div className="kiva-kartu-foto">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={fotoKegiatan(k) || FOTO_TANPA_FOTO} alt={k.judul} loading="lazy" />
                      <span className="kiva-pill-lokasi"><MapPin size={12} /> RW 08, Hanjuang</span>
                    </div>
                    <div className="kiva-kartu-isi">
                      <p className="kiva-rumus"><strong>{k.judul}</strong></p>
                      <span className="kiva-tag">{fmtTgl(k.tanggal)}</span>
                      <div className="kiva-kartu-kaki">
                        <span className="kiva-kartu-kecil">{k.kategori || "Kegiatan warga"}</span>
                        <button type="button" className="kiva-tombol-hijau" onClick={() => onNavigate("kegiatan")}>Lihat kabar</button>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="kiva-kosong">Belum ada kegiatan tercatat.</p>
          )}
        </div>
      </section>

      {/* Masjid Al Husain — pusat kampung, foto besar kata singkat */}
      <section className="kiva-masjid" aria-label="Masjid Al Husain">
        <div className="kiva-dalam kiva-masjid-dalam">
          <Reveal>
            <div className="kiva-masjid-foto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={FOTO_MASJID} alt={FOTO_MASJID_ALT} loading="lazy" />
              <span className="kiva-pill-lokasi"><MapPin size={12} /> RW 08, Hanjuang</span>
            </div>
          </Reveal>
          <Reveal delay={90}>
            <div className="kiva-masjid-isi">
              <h2 className="fnt">Berawal dari masjid <span className="kiva-coret kiva-coret-emas">Al Husain</span></h2>
              <p>Di sinilah warga berkumpul. Kas dibuka, suara dijaga, kerja bersama dicatat.</p>
              <p className="kiva-masjid-tanda"><Leaf size={16} /> Yang dikerjakan di kampung, tercatat untuk kampung.</p>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
