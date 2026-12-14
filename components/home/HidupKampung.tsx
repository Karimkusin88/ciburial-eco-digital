"use client";
import { CalendarDays, Leaf, Recycle, Users, Wallet, ArrowRight, MapPin } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import Counter from "@/components/ui/Counter";
import { Kegiatan, Produk, TabType, Transaksi, fRp } from "./types";

const fmtTgl = (s?: string) => {
  if (!s) return "";
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta" });
};
const fotoKegiatan = (k: Kegiatan) => k.fotos?.find(Boolean) || k.foto || "";
const fotoProduk = (p: Produk) => p.fotos?.find(Boolean) || p.foto || "";

export default function HidupKampung({
  kegiatan = [], produk = [], transaksi = [], jiwa, sampahKg, onNavigate,
}: {
  kegiatan?: Kegiatan[]; produk?: Produk[]; transaksi?: Transaksi[];
  jiwa: number | null; sampahKg: number | null;
  onNavigate: (t: TabType) => void;
}) {
  const hariIni = new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Jakarta",
  });
  const sekarang = Date.now();
  const mendatang = [...kegiatan]
    .filter((k) => new Date(k.tanggal).getTime() >= sekarang - 86400000)
    .sort((a, b) => +new Date(a.tanggal) - +new Date(b.tanggal));
  const kabar = (mendatang.length ? mendatang : kegiatan).slice(0, 3);
  const hasilBumi = produk.slice(0, 4);
  const saldo = transaksi.reduce((s, t) => s + (t.tipe === "masuk" ? t.jumlah : -t.jumlah), 0);

  const denyut = [
    { icon: <CalendarDays size={18} strokeWidth={1.6} />, label: hariIni, nilai: kabar[0] ? kabar[0].judul : "Belum ada agenda tercatat", sub: kabar[0] ? fmtTgl(kabar[0].tanggal) : "Agenda warga akan tampil di sini" },
    { icon: <Users size={18} strokeWidth={1.6} />, label: "Warga tercatat", nilai: jiwa === null ? "Memuat…" : `${jiwa} jiwa`, sub: "RW 08, Desa Hanjuang" },
    { icon: <Recycle size={18} strokeWidth={1.6} />, label: "Bank sampah", nilai: sampahKg === null ? "Memuat…" : `${sampahKg.toLocaleString("id-ID")} kg terkumpul`, sub: "Setoran warga tercatat" },
    { icon: <Wallet size={18} strokeWidth={1.6} />, label: "Kas terbuka", nilai: transaksi.length ? fRp(saldo) : "Belum ada catatan", sub: "Saldo dari catatan kas warga" },
  ];

  return (
    <>
      {/* Strip hari ini: kehidupan kampung yang sedang berjalan */}
      <section aria-label="Hari ini di Ciburial" className="hidup-strip">
        <div className="hidup-strip-dalam">
          {denyut.map((d, i) => (
            <Reveal key={d.label} delay={i * 70}>
              <div className="hidup-denyut">
                <span className="hidup-denyut-ikon">{d.icon}</span>
                <span className="hidup-denyut-teks">
                  <small>{d.label}</small>
                  <strong>{d.nilai}</strong>
                  <em>{d.sub}</em>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Kabar + hasil bumi: ritme editorial, bukan kartu seragam */}
      <section className="hidup-kabar">
        <div className="hidup-kabar-dalam">
          <Reveal>
            <div className="hidup-judul-baris">
              <div>
                <h2 className="fnt">Kabar dari kampung</h2>
                <p>Kegiatan warga yang akan datang dan yang baru berjalan.</p>
              </div>
              <button type="button" className="hidup-tautan" onClick={() => onNavigate("kegiatan")}>
                Semua kegiatan <ArrowRight size={15} />
              </button>
            </div>
          </Reveal>

          {kabar.length ? (
            <div className="hidup-kabar-grid">
              {kabar.map((k, i) => (
                <Reveal key={k.id} delay={i * 80} className={i === 0 ? "hidup-kabar-utama" : ""}>
                  <article className="hidup-kartu-kabar">
                    {fotoKegiatan(k) ? (
                      // Foto kegiatan asli dari database warga
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fotoKegiatan(k)} alt={k.judul} loading="lazy" />
                    ) : (
                      <div className="hidup-kabar-tanpa-foto" aria-hidden="true">
                        <Leaf size={30} strokeWidth={1.3} />
                      </div>
                    )}
                    <div className="hidup-kabar-isi">
                      <time>{fmtTgl(k.tanggal)}</time>
                      <h3>{k.judul}</h3>
                      {k.deskripsi ? <p>{k.deskripsi}</p> : null}
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="hidup-kosong">Belum ada kegiatan yang tercatat. Begitu pengurus mencatat agenda warga, kabarnya tampil di sini.</p>
          )}

          <Reveal>
            <div className="hidup-judul-baris hidup-judul-baris-atas">
              <div>
                <h2 className="fnt">Hasil bumi warga</h2>
                <p>Yang dibuat dan ditanam tetangga sendiri, dijual apa adanya.</p>
              </div>
              <button type="button" className="hidup-tautan" onClick={() => onNavigate("marketplace")}>
                Lihat marketplace <ArrowRight size={15} />
              </button>
            </div>
          </Reveal>

          {hasilBumi.length ? (
            <div className="hidup-produk-rel">
              {hasilBumi.map((p, i) => (
                <Reveal key={p.id} delay={i * 70}>
                  <button type="button" className="hidup-produk" onClick={() => onNavigate("marketplace")}>
                    {fotoProduk(p) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={fotoProduk(p)} alt={p.nama} loading="lazy" />
                    ) : (
                      <span className="hidup-produk-tanpa-foto" aria-hidden="true"><Leaf size={26} strokeWidth={1.3} /></span>
                    )}
                    <span className="hidup-produk-isi">
                      <strong>{p.nama}</strong>
                      <small>{p.toko?.nama_toko || "Warga Ciburial"}</small>
                      <b>{fRp(p.harga)}</b>
                    </span>
                  </button>
                </Reveal>
              ))}
            </div>
          ) : (
            <p className="hidup-kosong">Belum ada produk warga yang tampil. Produk pertama dari tetangga akan muncul di sini.</p>
          )}
        </div>
      </section>

      {/* Pita foto sawah + suara kampung */}
      <section className="hidup-pita" aria-label="Suara kampung">
        <div className="hidup-pita-foto" aria-hidden="true" />
        <Reveal>
          <figure className="hidup-pita-isi">
            <MapPin size={18} strokeWidth={1.6} />
            <blockquote className="fnt">
              Yang dikerjakan di kampung, tercatat untuk kampung. Kas dibuka, suara dijaga, tetangga saling menopang.
            </blockquote>
            <figcaption>RW 08 · Desa Hanjuang · Bungbulang, Garut — berpusat di masjid Al Husain</figcaption>
          </figure>
        </Reveal>
      </section>
    </>
  );
}

export function AngkaHidup({ nilai, suffix = "" }: { nilai: number; suffix?: string }) {
  return <Counter value={nilai} suffix={suffix} duration={1200} />;
}
