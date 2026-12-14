"use client";
import { useState, useEffect } from "react";
import HidupKampung from "@/components/home/HidupKampung";
import { Transaksi } from "./types";
import { FOTO_HERO, FOTO_HERO_ALT } from "@/lib/foto-kampung";

/**
 * Halaman depan: pintu masuk yang tenang dan singkat.
 * Bukan etalase fitur — marketplace, kegiatan, kas, dan layanan
 * sudah ada di navigasi, tidak diduplikasi di sini.
 * Nama kampung cukup di judul; alamat cukup di header.
 */
export default function TentangTab({ transaksi = [] }: { transaksi?: Transaksi[] }) {
    const [totalJiwa, setTotalJiwa] = useState<number | null>(null);
    const [sampahKg, setSampahKg] = useState<number | null>(null);

    useEffect(() => {
        (async () => {
            // Total jiwa dari agregat server; browser tidak menyentuh tabel warga.
            const ringkasan = await fetch("/api/komunitas/ringkasan").then((r) => r.json()).catch(() => null);
            if (ringkasan?.ok) { setTotalJiwa(ringkasan.jiwa || 0); setSampahKg(ringkasan.totKg ?? null); }
        })();
    }, []);

    return (
        <div className="pi">
            <section className="kiva-hero">
                <div className="kiva-hero-foto" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={FOTO_HERO} alt={FOTO_HERO_ALT} />
                </div>
                <div className="kiva-hero-isi">
                    <h1 className="fnt">Kampung Ciburial</h1>
                    <p className="kiva-hero-kalimat">Layanan warga, kas kampung, dan hasil bumi.</p>
                    <button type="button" className="kiva-tombol-putih"
                        onClick={() => window.dispatchEvent(new Event("ciburial:open-palette"))}>
                        Lihat layanan
                    </button>
                </div>
            </section>

            <HidupKampung transaksi={transaksi} jiwa={totalJiwa} sampahKg={sampahKg} />
        </div>
    );
}
