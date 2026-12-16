"use client";
import SelipanInfo from "@/components/SelipanInfo";
// Bank Sampah — halaman publik: total setoran warga, jenis sampah
// yang diterima beserta poinnya, dan tautan tukar poin. Pencatatan
// setoran tetap di admin; halaman ini hanya menampilkan agregat.
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Recycle } from "@/components/ui/IkonTangan";

interface Jenis { nama: string; kategori: string; poinPerKg: number }
interface Ringkasan {
  totKg: number;
  jumlahSetoran: number;
  sampahKg: number[];
  sampahLbl: string[];
  jenis: Jenis[];
}

const fmtKg = (n: number) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export default function BankSampahPage() {
  const [data, setData] = useState<Ringkasan | null>(null);
  const [gagal, setGagal] = useState(false);

  useEffect(() => {
    fetch("/api/bank-sampah/ringkasan")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("gagal"))))
      .then(setData)
      .catch(() => setGagal(true));
  }, []);

  const maks = Math.max(1, ...(data?.sampahKg ?? [1]));
  const perKategori = new Map<string, Jenis[]>();
  for (const j of data?.jenis ?? []) {
    const k = (j.kategori || "Lainnya").trim() || "Lainnya";
    perKategori.set(k, [...(perKategori.get(k) ?? []), j]);
  }

  return (
    <div className="latar-terrazzo" style={{ minHeight: "100vh" }}>
      <header style={{
        borderBottom: "1px solid var(--warna-garis)",
        padding: "10px clamp(16px, 4vw, 20px)", position: "sticky", top: 0, zIndex: 10,
        display: "flex", alignItems: "center", gap: 12,
        background: "var(--warna-latar)",
      }}>
        <a href="/" style={{ color: "var(--warna-teks-lembut)", textDecoration: "none", fontSize: 13, fontWeight: 600, display: "flex", alignItems: "center", gap: 4, minHeight: 44 }}>
          <ArrowLeft size={15} /> Beranda
        </a>
        <div style={{ fontWeight: 800, fontSize: 16, color: "var(--warna-utama)" }}>Bank Sampah</div>
      </header>

      <main style={{ maxWidth: 760, margin: "0 auto", padding: "clamp(24px, 5vw, 40px) clamp(16px, 4vw, 20px) 56px" }}>
        <div style={{ textAlign: "center", marginBottom: 28 }}>
          <div style={{
            width: 64, height: 64, margin: "0 auto 14px", background: "#F7EEDD",
            borderRadius: "55% 45% 64% 36% / 42% 58% 42% 58%", transform: "rotate(2deg)",
            display: "flex", alignItems: "center", justifyContent: "center", color: "var(--warna-aksi)",
          }}>
            <Recycle size={38} />
          </div>
          <h1 className="fnt" style={{ margin: "0 0 8px", fontSize: "clamp(30px,6vw,44px)", fontWeight: 560, color: "var(--warna-utama)", letterSpacing: "-.02em", lineHeight: 1.1 }}>
            Bank Sampah
          </h1>
          <p style={{ margin: 0, fontSize: 15, color: "var(--warna-teks-lembut)", lineHeight: 1.6, maxWidth: 460, marginInline: "auto" }}>
            Sampah yang disetor warga ditimbang, dicatat, dan jadi poin.
            Poinnya bisa ditukar dengan hadiah.
          </p>
        </div>

        {gagal && (
          <p role="alert" style={{ textAlign: "center", color: "var(--warna-bahaya)", fontSize: 14, fontWeight: 600 }}>
            Data belum bisa dimuat. Coba muat ulang halaman.
          </p>
        )}

        {!data && !gagal && (
          <p style={{ textAlign: "center", color: "var(--warna-teks-samar)", fontSize: 14 }}>Memuat data…</p>
        )}

        {data && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 16 }}>
              <div className="kartu-tenang" style={{ padding: "20px 16px", textAlign: "center" }}>
                <div className="fnt" style={{ fontSize: "clamp(26px,6vw,36px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.1 }}>
                  {fmtKg(data.totKg)} kg
                </div>
                <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 4 }}>total sampah terkumpul</div>
              </div>
              <div className="kartu-tenang" style={{ padding: "20px 16px", textAlign: "center" }}>
                <div className="fnt" style={{ fontSize: "clamp(26px,6vw,36px)", fontWeight: 560, color: "var(--warna-utama)", lineHeight: 1.1 }}>
                  {data.jumlahSetoran.toLocaleString("id-ID")}×
                </div>
                <div style={{ fontSize: 13, color: "var(--warna-teks-lembut)", marginTop: 4 }}>setoran warga tercatat</div>
              </div>
            </div>

            <section className="kartu-tenang" style={{ padding: "20px clamp(16px,4vw,24px)", marginBottom: 16 }}>
              <h2 className="fnt" style={{ margin: "0 0 16px", fontSize: 20, fontWeight: 560, color: "var(--warna-utama)" }}>
                Setoran 6 bulan terakhir
              </h2>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>
                {data.sampahKg.map((kg, i) => (
                  <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6, height: "100%", justifyContent: "flex-end" }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--warna-teks-lembut)" }}>{kg > 0 ? fmtKg(kg) : ""}</span>
                    <div style={{
                      width: "100%", maxWidth: 44, borderRadius: "8px 8px 3px 3px",
                      height: `${Math.max(3, (kg / maks) * 78)}%`,
                      background: i === data.sampahKg.length - 1 ? "var(--warna-aksi)" : "var(--warna-aksi-terang)",
                    }} />
                    <span style={{ fontSize: 11, color: "var(--warna-teks-samar)" }}>{data.sampahLbl[i]}</span>
                  </div>
                ))}
              </div>
            </section>

            <section className="kartu-tenang" style={{ padding: "20px clamp(16px,4vw,24px)", marginBottom: 16 }}>
              <h2 className="fnt" style={{ margin: "0 0 6px", fontSize: 20, fontWeight: 560, color: "var(--warna-utama)" }}>
                Jenis sampah &amp; poinnya
              </h2>
              <p style={{ margin: "0 0 14px", fontSize: 14, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
                Bawa sampah terpilah ke pengelola bank sampah. Ditimbang di tempat,
                poin masuk ke saldo warga yang menyetor.
              </p>
              {data.jenis.length === 0 ? (
                <p style={{ margin: 0, fontSize: 14, color: "var(--warna-teks-samar)" }}>
                  Daftar jenis sampah belum diisi pengelola.
                </p>
              ) : (
                [...perKategori.entries()].map(([kategori, items]) => (
                  <div key={kategori} style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: ".06em", textTransform: "uppercase", color: "var(--warna-aksen)", marginBottom: 6 }}>
                      {kategori}
                    </div>
                    {items.map((j) => (
                      <div key={j.nama} style={{
                        display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
                        padding: "9px 0", borderBottom: "1px solid var(--warna-garis)", fontSize: 14,
                      }}>
                        <span style={{ color: "var(--warna-teks)" }}>{j.nama}</span>
                        <strong style={{ color: "var(--warna-utama-sedang)", whiteSpace: "nowrap" }}>
                          {j.poinPerKg.toLocaleString("id-ID")} poin/kg
                        </strong>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </section>

            <a href="/tukar-poin" style={{
              display: "flex", alignItems: "center", justifyContent: "center", gap: 8,
              minHeight: 52, borderRadius: 99, background: "var(--warna-aksi)", color: "#FFFDF8",
              fontSize: 15, fontWeight: 700, textDecoration: "none",
            }}>
              Tukar poin jadi hadiah <ArrowRight size={17} />
            </a>
          </>
        )}
        <SelipanInfo topik="bank-sampah" judul="Info Lingkungan & Sampah" />
      </main>
    </div>
  );
}
