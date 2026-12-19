"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownCircle,
  CheckCircle,
  Crypto,
  Landmark,
  QrCode,
} from "@/components/ui/IkonTangan";
import { ALOKASI, fRp, type Transaksi } from "./types";
import { SEABANK_REKENING } from "@/lib/konstanta";
import { kunciTahunBulan, labelBulan, unduhCsv } from "@/lib/angka";
import { t as teks, useBahasa, type Bahasa } from "@/lib/bahasa";

// Target RAB tahap 1: 20 titik PJU.
const RAB_TARGET = 12_955_000;

// Capaian RAB hanya dari donasi yang memang untuk tahap 1. Sumber lain
// tetap masuk saldo dan ringkasan sumber dana, tetapi tidak menggelembungkan
// capaian RAB.
const KATEGORI_DANA_RAB = new Set([
  "Donasi Warga",
  "Donasi Online",
  "Donasi Institusi",
  "Donasi Perantau",
]);

// Terjemahan label kategori untuk tampilan mode EN saja. Nilai kategori di
// data dan logika pencocokan (KATEGORI_DANA_RAB, alokasi, ringkasan sumber
// dana) tetap memakai label Indonesia aslinya; kategori yang tidak dikenal
// tampil apa adanya. Daftar mengikuti kategori masuk/keluar di admin,
// kategori yang dibuat server (komisi, kontribusi ronda), dan label ALOKASI.
const KATEGORI_EN: Record<string, string> = {
  "Donasi Online": "Online Donation",
  "Donasi Warga": "Resident Donation",
  "Donasi Institusi": "Institutional Donation",
  "Donasi Perantau": "Diaspora Donation",
  "Komisi Marketplace": "Marketplace Commission",
  "Kontribusi Ronda": "Patrol Contribution",
  "Infak / Sedekah DKM": "Infaq / Charity (DKM)",
  Marketplace: "Marketplace",
  "Bank Sampah": "Waste Bank",
  Lainnya: "Other",
  "Tiang PJU Stainless": "Stainless Street Light Poles",
  "Lampu PJU Cobra 50Watt": "50W Cobra Street Lights",
  "Kabel Twisted SR 2x10mm": "2x10mm Twisted SR Cable",
  "Semen & Pasir": "Cement & Sand",
  "Cetakan PJU": "Street Light Molds",
  "Cat & Material": "Paint & Materials",
};

function labelKategori(kategori: string, bahasa: Bahasa): string {
  if (bahasa !== "en") return kategori;
  return KATEGORI_EN[kategori] ?? kategori;
}

type FilterTipe = "semua" | "masuk" | "keluar";
type FilterPeriode = "semua" | "bulan-ini" | "tahun-ini" | "pilih";
const BARIS_PER_TAMPIL = 20;
type TransaksiBerjalan = Transaksi & { saldoBerjalan: number };

const WARNA = {
  utama: "var(--warna-utama)",
  pekat: "var(--warna-utama-pekat)",
  sedang: "var(--warna-utama-sedang)",
  aksi: "var(--warna-aksi)",
  terang: "var(--warna-aksi-terang)",
  permukaan: "var(--warna-permukaan)",
  lembut: "var(--warna-permukaan-lembut)",
  teks: "var(--warna-teks)",
  teksLembut: "var(--warna-teks-lembut)",
  teksSamar: "var(--warna-teks-samar)",
  garis: "var(--warna-garis)",
  bahaya: "var(--warna-bahaya)",
};

function nilaiBertanda(transaksi: Transaksi): number {
  return transaksi.tipe === "masuk" ? transaksi.jumlah : -transaksi.jumlah;
}

function formatBertanda(nilai: number): string {
  if (nilai > 0) return `+${fRp(nilai)}`;
  if (nilai < 0) return `−${fRp(Math.abs(nilai))}`;
  return fRp(0);
}

function urutanId(id: string): number {
  const angka = Number(id);
  return Number.isFinite(angka) ? angka : 0;
}

function tanggalValid(tanggal: string): Date | null {
  const hasil = new Date(tanggal);
  return Number.isNaN(hasil.getTime()) ? null : hasil;
}

function formatTanggal(tanggal: string, bahasa: Bahasa): string {
  const hasil = tanggalValid(tanggal);
  if (!hasil) return tanggal;
  return hasil.toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function labelBulanPanjang(kunci: string, bahasa: Bahasa): string {
  if (!kunci) return teks(bahasa, "Tanpa tanggal", "No date");
  const hasil = new Date(`${kunci}-01T00:00:00`);
  if (Number.isNaN(hasil.getTime())) return kunci;
  return hasil.toLocaleDateString(bahasa === "en" ? "en-GB" : "id-ID", {
    month: "long",
    year: "numeric",
  });
}

function sekarangWib(): { tahun: number; bulan: number } {
  const bagian = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(new Date());
  const ambil = (tipe: string) =>
    Number(bagian.find((item) => item.type === tipe)?.value) || 0;
  return { tahun: ambil("year"), bulan: ambil("month") };
}

function namaBulan(bulan: number, bahasa: Bahasa): string {
  return new Date(2026, bulan - 1, 1).toLocaleDateString(
    bahasa === "en" ? "en-GB" : "id-ID",
    { month: "long" },
  );
}

function DanaFlowChart({
  transaksi,
  bahasa,
}: {
  transaksi: Transaksi[];
  bahasa: Bahasa;
}) {
  const W = 640;
  const H = 190;
  const PX = 54;
  const PY = 22;

  const perBulan = new Map<string, { masuk: number; keluar: number }>();
  transaksi.forEach((item) => {
    const kunci = kunciTahunBulan(item.tanggal);
    if (!kunci) return;
    const nilai = perBulan.get(kunci) ?? { masuk: 0, keluar: 0 };
    nilai[item.tipe] += item.jumlah;
    perBulan.set(kunci, nilai);
  });

  const entries = [...perBulan.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6);

  // Komponen ini hanya dirender bila datanya cukup; penjagaan ini untuk
  // keamanan hitungan bila data berubah saat polling.
  if (entries.length < 3) return null;

  const maksimum =
    Math.max(...entries.flatMap(([, nilai]) => [nilai.masuk, nilai.keluar])) *
      1.15 || 1;
  const langkahX = (W - PX * 2) / (entries.length - 1);
  const y = (nilai: number) => PY + (H - PY * 2) * (1 - nilai / maksimum);
  const titik = (tipe: "masuk" | "keluar") =>
    entries.map(([, nilai], index) => ({
      x: PX + index * langkahX,
      y: y(nilai[tipe]),
    }));
  const jalur = (titikGaris: { x: number; y: number }[]) =>
    titikGaris
      .map((titikItem, index) => `${index === 0 ? "M" : "L"}${titikItem.x},${titikItem.y}`)
      .join(" ");

  const titikMasuk = titik("masuk");
  const titikKeluar = titik("keluar");

  return (
    <div>
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={teks(
          bahasa,
          "Grafik dana masuk dan keluar per bulan",
          "Monthly chart of funds in and out",
        )}
      >
        {[0.25, 0.5, 0.75, 1].map((fraksi) => (
          <line
            key={fraksi}
            x1={PX}
            y1={y(maksimum * (1 - fraksi))}
            x2={W - PX}
            y2={y(maksimum * (1 - fraksi))}
            stroke="rgba(31,107,67,.10)"
            strokeWidth={1}
            strokeDasharray="4 4"
          />
        ))}
        <path
          d={jalur(titikMasuk)}
          fill="none"
          stroke={WARNA.aksi}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={jalur(titikKeluar)}
          fill="none"
          stroke={WARNA.bahaya}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="6 4"
        />
        {titikMasuk.map((titikItem, index) => (
          <circle
            key={`masuk-${index}`}
            cx={titikItem.x}
            cy={titikItem.y}
            r={4}
            fill={WARNA.aksi}
            stroke={WARNA.permukaan}
            strokeWidth={1.5}
          />
        ))}
        {titikKeluar.map((titikItem, index) => (
          <circle
            key={`keluar-${index}`}
            cx={titikItem.x}
            cy={titikItem.y}
            r={3.5}
            fill={WARNA.bahaya}
            stroke={WARNA.permukaan}
            strokeWidth={1.5}
          />
        ))}
        {entries.map(([kunci], index) => (
          <text
            key={kunci}
            x={PX + index * langkahX}
            y={H - 4}
            textAnchor="middle"
            fontSize={10}
            fill={WARNA.teksSamar}
          >
            {labelBulan(kunci)}
          </text>
        ))}
        <text
          x={PX - 8}
          y={PY + 4}
          textAnchor="end"
          fontSize={9}
          fill={WARNA.teksSamar}
        >
          {(maksimum / 1_000_000).toLocaleString(
            bahasa === "en" ? "en-GB" : "id-ID",
            { maximumFractionDigits: 1 },
          )}
          {teks(bahasa, " jt", "m")}
        </text>
      </svg>
      <div
        style={{
          display: "flex",
          gap: 20,
          flexWrap: "wrap",
          marginTop: 4,
          fontSize: 13.5,
          color: WARNA.teksLembut,
        }}
      >
        {[
          { warna: WARNA.aksi, label: teks(bahasa, "Dana masuk", "Funds in") },
          { warna: WARNA.bahaya, label: teks(bahasa, "Dana keluar", "Funds out") },
        ].map((item) => (
          <span
            key={item.label}
            style={{ display: "inline-flex", alignItems: "center", gap: 7 }}
          >
            <span
              aria-hidden
              style={{
                width: 22,
                height: 3,
                borderRadius: 99,
                background: item.warna,
              }}
            />
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function TransparansiTab() {
  const [bahasa] = useBahasa();
  const [transaksi, setTransaksi] = useState<Transaksi[]>([]);
  const [agregat, setAgregat] = useState<{ totalMasuk: number; totalKeluar: number; saldoAwal: number } | null>(null);
  const [statusData, setStatusData] = useState<"memuat" | "ok" | "gagal">(
    "memuat",
  );
  const [live, setLive] = useState(false);
  const [updated, setUpdated] = useState("");
  const [filterTipe, setFilterTipe] = useState<FilterTipe>("semua");
  const kini = useMemo(sekarangWib, []);
  const [filterPeriode, setFilterPeriode] = useState<FilterPeriode>("semua");
  const [bulanPilih, setBulanPilih] = useState(kini.bulan);
  const [tahunPilih, setTahunPilih] = useState(kini.tahun);
  const [batasTampil, setBatasTampil] = useState(BARIS_PER_TAMPIL);
  const [tersalin, setTersalin] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/transparansi");
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setStatusData("gagal");
        setLive(false);
        return;
      }
      setTransaksi((json.transaksi ?? []) as Transaksi[]);
      if (typeof json.totalMasuk === "number") {
        setAgregat({ totalMasuk: json.totalMasuk, totalKeluar: json.totalKeluar ?? 0, saldoAwal: json.saldoAwal ?? 0 });
      }
    } catch {
      setStatusData("gagal");
      setLive(false);
      return;
    }
    setStatusData("ok");
    setLive(true);
    setUpdated(
      new Date().toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Jakarta",
      }),
    );
  }, []);

  useEffect(() => {
    fetchData();
    const timer = setInterval(fetchData, 15000);
    return () => clearInterval(timer);
  }, [fetchData]);

  useEffect(() => {
    if (!tersalin) return;
    const timer = setTimeout(() => setTersalin(null), 2200);
    return () => clearTimeout(timer);
  }, [tersalin]);

  useEffect(() => {
    setBatasTampil(BARIS_PER_TAMPIL);
  }, [filterTipe, filterPeriode, bulanPilih, tahunPilih]);

  const transaksiKronologis = useMemo<TransaksiBerjalan[]>(() => {
    let saldoBerjalan = agregat?.saldoAwal ?? 0;
    return [...transaksi]
      .sort((a, b) => {
        const tanggal = a.tanggal.localeCompare(b.tanggal);
        return tanggal !== 0 ? tanggal : urutanId(a.id) - urutanId(b.id);
      })
      .map((item) => {
        saldoBerjalan += nilaiBertanda(item);
        return { ...item, saldoBerjalan };
      });
  }, [transaksi, agregat]);

  const totalMasuk = agregat?.totalMasuk ?? transaksi
    .filter((item) => item.tipe === "masuk")
    .reduce((jumlah, item) => jumlah + item.jumlah, 0);
  const totalKeluar = agregat?.totalKeluar ?? transaksi
    .filter((item) => item.tipe === "keluar")
    .reduce((jumlah, item) => jumlah + item.jumlah, 0);
  const saldo = totalMasuk - totalKeluar;
  const danaRab = transaksi
    .filter(
      (item) => item.tipe === "masuk" && KATEGORI_DANA_RAB.has(item.kategori),
    )
    .reduce((jumlah, item) => jumlah + item.jumlah, 0);
  const persenTarget = Math.min(100, (danaRab / RAB_TARGET) * 100);
  const sisaTarget = Math.max(0, RAB_TARGET - danaRab);

  const sumberDana = useMemo(() => {
    const masuk = transaksi.filter((item) => item.tipe === "masuk");
    const jumlahKategori = (cocok: (kategori: string) => boolean) =>
      masuk
        .filter((item) => cocok(item.kategori))
        .reduce((jumlah, item) => jumlah + item.jumlah, 0);

    const donasi = jumlahKategori((kategori) =>
      KATEGORI_DANA_RAB.has(kategori),
    );
    const komisi = jumlahKategori(
      (kategori) => kategori === "Komisi Marketplace",
    );
    const kontribusi = jumlahKategori(
      (kategori) => kategori === "Kontribusi Ronda",
    );
    const lainnya = Math.max(0, totalMasuk - donasi - komisi - kontribusi);

    return [
      { label: teks(bahasa, "Donasi", "Donations"), nilai: donasi },
      {
        label: teks(bahasa, "Komisi marketplace", "Marketplace commission"),
        nilai: komisi,
      },
      {
        label: teks(bahasa, "Kontribusi ronda", "Patrol contributions"),
        nilai: kontribusi,
      },
      ...(lainnya > 0
        ? [{ label: teks(bahasa, "Sumber lain", "Other sources"), nilai: lainnya }]
        : []),
    ];
  }, [bahasa, totalMasuk, transaksi]);

  const bulanBerdata = useMemo(
    () =>
      new Set(
        transaksi
          .map((item) => kunciTahunBulan(item.tanggal))
          .filter(Boolean),
      ).size,
    [transaksi],
  );
  const chartCukup = bulanBerdata >= 3 && transaksi.length >= 12;

  const tahunTersedia = useMemo(() => {
    const tahun = new Set<number>([kini.tahun]);
    transaksi.forEach((item) => {
      const kunci = kunciTahunBulan(item.tanggal);
      if (kunci) tahun.add(Number(kunci.slice(0, 4)));
    });
    return [...tahun].sort((a, b) => b - a);
  }, [kini.tahun, transaksi]);

  const cocokPeriode = useCallback(
    (item: Transaksi) => {
      if (filterPeriode === "semua") return true;
      const kunci = kunciTahunBulan(item.tanggal);
      if (!kunci) return false;
      const tahun = Number(kunci.slice(0, 4));
      const bulan = Number(kunci.slice(5, 7));
      if (filterPeriode === "bulan-ini")
        return tahun === kini.tahun && bulan === kini.bulan;
      if (filterPeriode === "tahun-ini") return tahun === kini.tahun;
      return tahun === tahunPilih && bulan === bulanPilih;
    },
    [bulanPilih, filterPeriode, kini.bulan, kini.tahun, tahunPilih],
  );

  const labelPeriode =
    filterPeriode === "semua"
      ? teks(bahasa, "Semua periode", "All periods")
      : filterPeriode === "bulan-ini"
        ? `${namaBulan(kini.bulan, bahasa)} ${kini.tahun}`
        : filterPeriode === "tahun-ini"
          ? teks(bahasa, `Tahun ${kini.tahun}`, `Year ${kini.tahun}`)
          : `${namaBulan(bulanPilih, bahasa)} ${tahunPilih}`;

  const ringkasanPeriode = useMemo(() => {
    let masuk = 0;
    let keluar = 0;
    transaksi.forEach((item) => {
      if (!cocokPeriode(item)) return;
      if (item.tipe === "masuk") masuk += item.jumlah;
      else keluar += item.jumlah;
    });
    return { masuk, keluar, selisih: masuk - keluar };
  }, [cocokPeriode, transaksi]);

  const tampilPeriode = useMemo(
    () =>
      [...transaksiKronologis]
        .reverse()
        .filter(
          (item) =>
            cocokPeriode(item) &&
            (filterTipe === "semua" || item.tipe === filterTipe),
        ),
    [cocokPeriode, filterTipe, transaksiKronologis],
  );

  const kelompokBulan = useMemo(() => {
    const subtotalBulan = new Map<string, number>();
    tampilPeriode.forEach((item) => {
      const kunci = kunciTahunBulan(item.tanggal);
      subtotalBulan.set(
        kunci,
        (subtotalBulan.get(kunci) ?? 0) + nilaiBertanda(item),
      );
    });
    const kelompok = new Map<
      string,
      { kunci: string; baris: TransaksiBerjalan[]; subtotal: number }
    >();
    tampilPeriode.slice(0, batasTampil).forEach((item) => {
      const kunci = kunciTahunBulan(item.tanggal);
      const grup = kelompok.get(kunci) ?? {
        kunci,
        baris: [],
        subtotal: subtotalBulan.get(kunci) ?? 0,
      };
      grup.baris.push(item);
      kelompok.set(kunci, grup);
    });
    return [...kelompok.values()].sort((a, b) =>
      b.kunci.localeCompare(a.kunci),
    );
  }, [batasTampil, tampilPeriode]);

  const jumlahTampil = tampilPeriode.length;
  const jumlahTerlihat = Math.min(batasTampil, jumlahTampil);

  const unduhBukuKas = () => {
    const slugPeriode =
      filterPeriode === "semua"
        ? teks(bahasa, "semua-periode", "all-periods")
        : filterPeriode === "bulan-ini"
          ? `${kini.tahun}-${String(kini.bulan).padStart(2, "0")}`
          : filterPeriode === "tahun-ini"
            ? String(kini.tahun)
            : `${tahunPilih}-${String(bulanPilih).padStart(2, "0")}`;
    unduhCsv(
      bahasa === "en"
        ? `ciburial-cash-book-${slugPeriode}.csv`
        : `buku-kas-ciburial-${slugPeriode}.csv`,
      [
        [
          teks(bahasa, "Tanggal", "Date"),
          teks(bahasa, "Keterangan", "Description"),
          teks(bahasa, "Kategori", "Category"),
          teks(bahasa, "Tipe", "Type"),
          teks(bahasa, "Jumlah", "Amount"),
          teks(bahasa, "Saldo berjalan", "Running balance"),
        ],
        ...transaksiKronologis
          .filter(
            (item) =>
              cocokPeriode(item) &&
              (filterTipe === "semua" || item.tipe === filterTipe),
          )
          .map((item) => [
          item.tanggal.slice(0, 10),
          item.keterangan,
          labelKategori(item.kategori, bahasa),
          item.tipe === "masuk"
            ? teks(bahasa, "Masuk", "In")
            : teks(bahasa, "Keluar", "Out"),
          nilaiBertanda(item),
          item.saldoBerjalan,
        ]),
      ],
    );
  };

  const salin = async (nilai: string, penanda: string) => {
    try {
      await navigator.clipboard.writeText(nilai);
      setTersalin(penanda);
    } catch {
      setTersalin(null);
    }
  };

  const metodeDukung = [
    {
      id: "qris",
      icon: <QrCode size={25.5} strokeWidth={1.5} />,
      title: teks(bahasa, "QRIS & E-Wallet", "QRIS & E-Wallet"),
      detail: teks(
        bahasa,
        "Semua e-wallet dan m-banking",
        "All e-wallets and mobile banking",
      ),
    },
    {
      id: "bank",
      icon: <Landmark size={23.5} strokeWidth={1.5} />,
      title: teks(bahasa, "Transfer Bank", "Bank Transfer"),
      detail: `SeaBank: ${SEABANK_REKENING}\na.n Ubay Rahmat H`,
      copyText: SEABANK_REKENING,
    },
    {
      id: "crypto",
      icon: <Crypto size={23.5} strokeWidth={1.5} />,
      title: "Crypto (EVM)",
      detail: "0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb",
      copyText: "0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb",
    },
    {
      id: "paypal",
      icon: (
        <img
          src="/logo-paypal-simbol.png"
          alt=""
          width={24}
          height={28}
          style={{ objectFit: "contain" }}
        />
      ),
      title: "PayPal",
      detail: teks(
        bahasa,
        "Dari mana saja di dunia",
        "From anywhere in the world",
      ),
    },
  ];

  const judulBagian: React.CSSProperties = {
    margin: 0,
    fontSize: 13.5,
    fontWeight: 800,
    letterSpacing: ".1em",
    textTransform: "uppercase",
    color: WARNA.sedang,
  };

  return (
    <div
      className="pi"
      style={{
        paddingTop: "clamp(44px,7vw,76px)",
        paddingBottom: "clamp(56px,8vw,88px)",
        minHeight: "100vh",
      }}
    >
      <div
        style={{
          maxWidth: 980,
          margin: "0 auto",
          padding: "0 clamp(16px,3vw,28px)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            flexWrap: "wrap",
            gap: 14,
            marginBottom: "clamp(24px,4vw,36px)",
          }}
        >
          <h1
            className="fnt"
            style={{
              margin: 0,
              fontSize: "calc(clamp(36px,6vw,56px) + 1.5px)",
              fontWeight: 300,
              lineHeight: 1.05,
              letterSpacing: "-.025em",
              color: WARNA.utama,
            }}
          >
            {teks(bahasa, "Transparansi Dana", "Fund Transparency")}
          </h1>
          <p
            aria-live="polite"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              margin: 0,
              fontSize: 14,
              padding: "7px 13px",
              borderRadius: 99,
              background: "var(--warna-permukaan)",
              border: `1px solid ${WARNA.garis}`,
              boxShadow: "var(--bayangan-kartu)",
              color: live ? WARNA.sedang : WARNA.teksSamar,
            }}
          >
            <span
              aria-hidden
              style={{
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: live ? WARNA.aksi : WARNA.teksSamar,
                boxShadow: live ? "0 0 0 4px rgba(23,138,76,.12)" : "none",
              }}
            />
            {statusData === "gagal"
              ? teks(bahasa, "Data gagal dimuat", "Data failed to load")
              : live
                ? teks(
                    bahasa,
                    `Diperbarui ${updated} WIB`,
                    `Updated ${updated.replace(".", ":")} WIB`,
                  )
                : teks(bahasa, "Memuat data…", "Loading data…")}
          </p>
        </header>

        {statusData !== "ok" && (
          <div
            role="status"
            style={{
              marginBottom: 20,
              padding: "14px 16px",
              borderRadius: 14,
              fontSize: 15.5,
              lineHeight: 1.6,
              background:
                statusData === "gagal"
                  ? "var(--warna-bahaya-latar)"
                  : "var(--warna-sukses-latar)",
              border: `1px solid ${
                statusData === "gagal"
                  ? "rgba(178,58,42,.28)"
                  : "rgba(23,138,76,.22)"
              }`,
              color: statusData === "gagal" ? "#8B3A24" : WARNA.pekat,
            }}
          >
            {statusData === "gagal"
              ? teks(
                  bahasa,
                  "Data transaksi gagal dimuat dari server, jadi angka di bawah belum bisa dipercaya. Muat ulang halaman ini sebentar lagi.",
                  "Transaction data failed to load from the server, so the figures below cannot be trusted yet. Please reload this page in a moment.",
                )
              : teks(
                  bahasa,
                  "Memuat data transaksi dari server…",
                  "Loading transaction data from the server…",
                )}
          </div>
        )}

        {statusData === "ok" && transaksi.length === 0 && (
          <div
            role="status"
            style={{
              marginBottom: 20,
              padding: "14px 16px",
              borderRadius: 14,
              fontSize: 15.5,
              lineHeight: 1.6,
              background: "var(--warna-sukses-latar)",
              border: "1px solid rgba(23,138,76,.22)",
              color: WARNA.pekat,
            }}
          >
            {teks(
              bahasa,
              "Belum ada transaksi yang tercatat di database. Angka nol di bawah adalah keadaan sebenarnya, bukan data contoh.",
              "No transactions are recorded in the database yet. The zeros below reflect the actual state, not sample data.",
            )}
          </div>
        )}

        <section
          aria-labelledby="saldo-transparansi"
          className="transparansi-saldo latar-hijau-kiva"
          style={{
            display: "grid",
            gridTemplateColumns: "minmax(0,1.35fr) minmax(240px,.65fr)",
            gap: "clamp(24px,5vw,56px)",
            padding: "clamp(26px,4.5vw,40px)",
            borderRadius: 28,
            boxShadow: "0 18px 44px rgba(18,112,62,.28)",
            marginBottom: 18,
            color: "#FFFDF8",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <h2
              id="saldo-transparansi"
              style={{ ...judulBagian, color: "rgba(255,253,248,.75)" }}
            >
              {teks(bahasa, "Saldo dana", "Fund balance")}
            </h2>
            <div
              className="fnt"
              style={{
                margin: "10px 0 12px",
                fontSize: "calc(clamp(42px,8vw,72px) + 1.5px)",
                fontWeight: 300,
                lineHeight: 1,
                letterSpacing: "-.035em",
                color: "#FFFDF8",
                overflowWrap: "anywhere",
              }}
            >
              {fRp(saldo)}
            </div>
            <p
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: 10,
                margin: 0,
                fontSize: 14.5,
              }}
            >
              {[
                {
                  label: teks(bahasa, "Masuk", "In"),
                  nilai: totalMasuk,
                  panah: "↓",
                },
                {
                  label: teks(bahasa, "Keluar", "Out"),
                  nilai: totalKeluar,
                  panah: "↑",
                },
              ].map((chip) => (
                <span
                  key={chip.label}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "8px 14px",
                    borderRadius: 99,
                    background: "rgba(255,253,248,.14)",
                    border: "1px solid rgba(255,253,248,.25)",
                    color: "rgba(255,253,248,.85)",
                  }}
                >
                  <span aria-hidden style={{ fontWeight: 800 }}>
                    {chip.panah}
                  </span>
                  {chip.label}
                  <strong style={{ color: "#FFFDF8" }}>
                    {fRp(chip.nilai)}
                  </strong>
                </span>
              ))}
            </p>
          </div>

          <div
            className="transparansi-sumber"
            style={{
              minWidth: 0,
              paddingLeft: "clamp(0px,3vw,28px)",
              borderLeft: "1px solid rgba(255,253,248,.22)",
            }}
          >
            <h3
              style={{
                ...judulBagian,
                marginBottom: 12,
                color: "rgba(255,253,248,.75)",
              }}
            >
              {teks(bahasa, "Sumber dana masuk", "Sources of funds in")}
            </h3>
            <dl style={{ margin: 0 }}>
              {sumberDana.map((sumber) => (
                <div
                  key={sumber.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 16,
                    padding: "8px 0",
                    borderTop: "1px solid rgba(255,253,248,.18)",
                    fontSize: 15,
                  }}
                >
                  <dt style={{ flex: 1, minWidth: 0, color: "rgba(255,253,248,.85)" }}>
                    {sumber.label}
                    <span
                      aria-hidden
                      style={{
                        display: "block",
                        marginTop: 5,
                        height: 4,
                        width: "100%",
                        maxWidth: "100%",
                        borderRadius: 99,
                        background: "rgba(255,253,248,.22)",
                        overflow: "hidden",
                      }}
                    >
                      <span
                        style={{
                          display: "block",
                          height: "100%",
                          width: `${
                            totalMasuk > 0
                              ? Math.min(100, (sumber.nilai / totalMasuk) * 100)
                              : 0
                          }%`,
                          borderRadius: 99,
                          background: "#FFFDF8",
                          transition: "width 1s cubic-bezier(.22,1,.36,1)",
                        }}
                      />
                    </span>
                  </dt>
                  <dd
                    style={{
                      margin: 0,
                      fontWeight: 700,
                      color: "#FFFDF8",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {fRp(sumber.nilai)}
                    <span style={{ display: "block", marginTop: 2, fontSize: 12.5, fontWeight: 600, color: "rgba(255,253,248,.7)" }}>
                      {totalMasuk > 0
                        ? `${((sumber.nilai / totalMasuk) * 100).toLocaleString(bahasa === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: 0 })}%`
                        : "0%"}
                    </span>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section
          aria-labelledby="rab-transparansi"
          style={{
            padding: "clamp(20px,4vw,28px)",
            background: WARNA.permukaan,
            border: `1px solid ${WARNA.garis}`,
            borderRadius: 24,
            marginBottom: 18,
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
              flexWrap: "wrap",
              gap: "6px 16px",
            }}
          >
            <h2 id="rab-transparansi" style={judulBagian}>
              {teks(
                bahasa,
                "RAB Tahap 1 · 20 titik PJU",
                "Phase 1 budget · 20 street lights",
              )}
            </h2>
            <p style={{ margin: 0, fontSize: 14.5, color: WARNA.teksLembut }}>
              {teks(bahasa, "Terkumpul", "Raised")}{" "}
              <strong style={{ color: WARNA.aksi, fontSize: 17.5 }}>{fRp(danaRab)}</strong>{" "}
              {teks(bahasa, "dari", "of")} {fRp(RAB_TARGET)} ·{" "}
              {persenTarget.toLocaleString(bahasa === "en" ? "en-GB" : "id-ID", {
                maximumFractionDigits: 1,
              })}
              %
              {sisaTarget > 0
                ? teks(bahasa, ` · sisa ${fRp(sisaTarget)}`, ` · ${fRp(sisaTarget)} to go`)
                : teks(bahasa, " · target tercapai", " · target reached")}
            </p>
          </div>

          <div
            role="progressbar"
            aria-label={teks(
              bahasa,
              "Capaian target RAB tahap 1",
              "Phase 1 budget target progress",
            )}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(persenTarget)}
            style={{
              display: "flex",
              height: 14,
              marginTop: 14,
              overflow: "hidden",
              borderRadius: 99,
              background: "rgba(31,107,67,.10)",
            }}
          >
            {ALOKASI.map((item) => {
              const terpakai = transaksi
                .filter(
                  (transaksiItem) =>
                    transaksiItem.tipe === "keluar" &&
                    transaksiItem.kategori === item.label,
                )
                .reduce((jumlah, transaksiItem) => jumlah + transaksiItem.jumlah, 0);
              const lebar = Math.min(terpakai, item.target) / RAB_TARGET * 100;
              return lebar > 0 ? (
                <span
                  key={item.label}
                  aria-hidden
                  title={labelKategori(item.label, bahasa)}
                  style={{
                    width: `${lebar}%`,
                    minWidth: 3,
                    background: item.color,
                    transition: "width 1s cubic-bezier(.22,1,.36,1)",
                  }}
                />
              ) : null;
            })}
          </div>
          <p style={{ margin: "8px 0 0", fontSize: 13, color: WARNA.teksSamar }}>
            {teks(
              bahasa,
              "Batang berwarna = dana yang sudah terpakai per kebutuhan.",
              "Coloured segments = funds already spent per need.",
            )}
          </p>

          <h3
            id="alokasi-transparansi"
            style={{ ...judulBagian, marginTop: 22, marginBottom: 4 }}
          >
            {teks(bahasa, "Alokasi dana", "Fund allocation")}
          </h3>
          <div
            className="transparansi-alokasi"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2,minmax(0,1fr))",
              columnGap: 28,
            }}
          >
            {ALOKASI.map((item) => {
              const terpakai = transaksi
                .filter(
                  (transaksiItem) =>
                    transaksiItem.tipe === "keluar" &&
                    transaksiItem.kategori === item.label,
                )
                .reduce((jumlah, transaksiItem) => jumlah + transaksiItem.jumlah, 0);
              const persen = item.target ? (terpakai / item.target) * 100 : 0;
              return (
                <div
                  key={item.label}
                  style={{
                    padding: "11px 0 12px",
                    borderTop: `1px solid ${WARNA.garis}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      gap: 12,
                    }}
                  >
                    <h4
                      style={{
                        margin: 0,
                        minWidth: 0,
                        fontSize: 15,
                        fontWeight: 700,
                        lineHeight: 1.35,
                        color: WARNA.utama,
                      }}
                    >
                      <span
                        aria-hidden
                        style={{
                          display: "inline-block",
                          width: 9,
                          height: 9,
                          marginRight: 8,
                          borderRadius: 3,
                          background: item.color,
                          verticalAlign: "baseline",
                        }}
                      />
                      {labelKategori(item.label, bahasa)}
                    </h4>
                    <strong style={{ flexShrink: 0, fontSize: 14, color: WARNA.sedang }}>
                      {persen.toLocaleString(bahasa === "en" ? "en-GB" : "id-ID", {
                        maximumFractionDigits: 0,
                      })}
                      %
                    </strong>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={labelKategori(item.label, bahasa)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(Math.min(100, persen))}
                    style={{
                      height: 6,
                      margin: "8px 0 6px",
                      overflow: "hidden",
                      borderRadius: 99,
                      background: "rgba(31,107,67,.10)",
                    }}
                  >
                    <div
                      style={{
                        width: `${Math.min(100, persen)}%`,
                        height: "100%",
                        borderRadius: 99,
                        background: item.color,
                        transition: "width 1s cubic-bezier(.22,1,.36,1)",
                      }}
                    />
                  </div>
                  <p style={{ margin: 0, fontSize: 13.5, color: WARNA.teksSamar }}>
                    {fRp(terpakai)} {teks(bahasa, "dari", "of")} {fRp(item.target)}
                    {terpakai === 0
                      ? teks(bahasa, " · belum terpakai", " · not spent yet")
                      : ""}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {chartCukup && (
          <section
            aria-labelledby="aliran-transparansi"
            style={{
              padding: "clamp(20px,4vw,28px)",
              background: WARNA.permukaan,
              border: `1px solid ${WARNA.garis}`,
              borderRadius: 24,
              marginBottom: 18,
            }}
          >
            <h2
              id="aliran-transparansi"
              style={{ ...judulBagian, marginBottom: 16 }}
            >
              {teks(bahasa, "Dana masuk dan keluar per bulan", "Money in and out by month")}
            </h2>
            <DanaFlowChart transaksi={transaksi} bahasa={bahasa} />
          </section>
        )}

        <section aria-labelledby="riwayat-transparansi">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 14,
              marginBottom: 14,
            }}
          >
            <h2 id="riwayat-transparansi" style={judulBagian}>
              {teks(bahasa, "Riwayat transaksi", "Transaction history")} (
              {jumlahTampil})
            </h2>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 14,
              }}
            >
              <div
                role="group"
                aria-label={teks(
                  bahasa,
                  "Saring transaksi",
                  "Filter transactions",
                )}
                style={{ display: "flex", gap: 14 }}
              >
                {(
                  [
                    ["semua", teks(bahasa, "Semua", "All")],
                    ["masuk", teks(bahasa, "Masuk", "In")],
                    ["keluar", teks(bahasa, "Keluar", "Out")],
                  ] as [FilterTipe, string][]
                ).map(([nilai, label]) => (
                  <button
                    key={nilai}
                    type="button"
                    aria-pressed={filterTipe === nilai}
                    onClick={() => setFilterTipe(nilai)}
                    style={{
                      padding: "4px 0",
                      border: "none",
                      borderBottom:
                        filterTipe === nilai
                          ? `2px solid ${WARNA.aksi}`
                          : "2px solid transparent",
                      background: "transparent",
                      color:
                        filterTipe === nilai ? WARNA.pekat : WARNA.teksLembut,
                      fontSize: 14.5,
                      fontWeight: filterTipe === nilai ? 800 : 600,
                      cursor: "pointer",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={unduhBukuKas}
                disabled={jumlahTampil === 0}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 7,
                  padding: "8px 12px",
                  border: `1px solid ${WARNA.garis}`,
                  borderRadius: 99,
                  background: WARNA.permukaan,
                  color: WARNA.pekat,
                  fontSize: 14,
                  fontWeight: 750,
                  cursor: jumlahTampil ? "pointer" : "not-allowed",
                  opacity: jumlahTampil ? 1 : 0.55,
                }}
              >
                <ArrowDownCircle size={17.5} strokeWidth={1.7} />
                {filterPeriode === "semua"
                  ? teks(bahasa, "Unduh CSV", "Download CSV")
                  : teks(bahasa, "Unduh CSV periode ini", "Download CSV for this period")}
              </button>
            </div>
          </div>

          <div
            style={{
              padding: "clamp(16px,3vw,20px)",
              marginBottom: 14,
              background: WARNA.permukaan,
              border: `1px solid ${WARNA.garis}`,
              borderRadius: 24,
            }}
          >
            <div
              className="transparansi-filter-periode"
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0,1.4fr) minmax(0,1fr)",
                gap: 12,
                alignItems: "stretch",
              }}
            >
              <div
                role="group"
                aria-label={teks(bahasa, "Pilih periode", "Choose period")}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3,minmax(0,1fr))",
                  gap: 4,
                  padding: 4,
                  borderRadius: 99,
                  background: WARNA.lembut,
                  border: `1px solid ${WARNA.garis}`,
                }}
              >
                {(
                  [
                    ["semua", teks(bahasa, "Semua", "All")],
                    ["bulan-ini", teks(bahasa, "Bulan ini", "This month")],
                    ["tahun-ini", teks(bahasa, "Tahun ini", "This year")],
                  ] as [FilterPeriode, string][]
                ).map(([nilai, label]) => (
                  <button
                    key={nilai}
                    type="button"
                    aria-pressed={filterPeriode === nilai}
                    onClick={() => setFilterPeriode(nilai)}
                    style={{
                      minHeight: 40,
                      padding: "8px 6px",
                      border: "none",
                      borderRadius: 99,
                      background:
                        filterPeriode === nilai ? WARNA.aksi : "transparent",
                      color:
                        filterPeriode === nilai ? "#FFFDF8" : WARNA.teksLembut,
                      fontSize: 14.5,
                      fontWeight: filterPeriode === nilai ? 800 : 650,
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "minmax(0,1.25fr) minmax(0,.75fr)",
                  gap: 8,
                }}
              >
                <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 700, color: WARNA.teksSamar }}>
                  {teks(bahasa, "Bulan", "Month")}
                  <select
                    aria-label={teks(bahasa, "Pilih bulan", "Choose month")}
                    value={bulanPilih}
                    onChange={(e) => {
                      setBulanPilih(Number(e.target.value));
                      setFilterPeriode("pilih");
                    }}
                    style={{
                      minHeight: 44,
                      width: "100%",
                      padding: "9px 10px",
                      borderRadius: 12,
                      border: `1px solid ${filterPeriode === "pilih" ? WARNA.aksi : WARNA.garis}`,
                      background: WARNA.permukaan,
                      color: WARNA.teks,
                      fontSize: 15,
                      fontWeight: 650,
                    }}
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((bulan) => (
                      <option key={bulan} value={bulan}>
                        {namaBulan(bulan, bahasa)}
                      </option>
                    ))}
                  </select>
                </label>
                <label style={{ display: "grid", gap: 4, fontSize: 13, fontWeight: 700, color: WARNA.teksSamar }}>
                  {teks(bahasa, "Tahun", "Year")}
                  <select
                    aria-label={teks(bahasa, "Pilih tahun", "Choose year")}
                    value={tahunPilih}
                    onChange={(e) => {
                      setTahunPilih(Number(e.target.value));
                      setFilterPeriode("pilih");
                    }}
                    style={{
                      minHeight: 44,
                      width: "100%",
                      padding: "9px 10px",
                      borderRadius: 12,
                      border: `1px solid ${filterPeriode === "pilih" ? WARNA.aksi : WARNA.garis}`,
                      background: WARNA.permukaan,
                      color: WARNA.teks,
                      fontSize: 15,
                      fontWeight: 650,
                    }}
                  >
                    {tahunTersedia.map((tahun) => (
                      <option key={tahun} value={tahun}>
                        {tahun}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <p style={{ margin: "16px 0 10px", fontSize: 14.5, color: WARNA.teksLembut }}>
              {teks(bahasa, "Ringkasan", "Summary")} ·{" "}
              <strong style={{ color: WARNA.pekat }}>{labelPeriode}</strong>
            </p>
            <dl
              className="transparansi-ringkasan-periode"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4,minmax(0,1fr))",
                gap: 10,
                margin: 0,
              }}
            >
              {[
                {
                  label: teks(bahasa, "Uang masuk", "Money in"),
                  nilai: fRp(ringkasanPeriode.masuk),
                  warna: WARNA.aksi,
                },
                {
                  label: teks(bahasa, "Uang keluar", "Money out"),
                  nilai: fRp(ringkasanPeriode.keluar),
                  warna: WARNA.bahaya,
                },
                {
                  label: teks(bahasa, "Selisih periode", "Period difference"),
                  nilai: formatBertanda(ringkasanPeriode.selisih),
                  warna: ringkasanPeriode.selisih < 0 ? WARNA.bahaya : WARNA.sedang,
                },
                {
                  label: teks(bahasa, "Saldo kas sekarang", "Current cash balance"),
                  nilai: fRp(saldo),
                  warna: WARNA.pekat,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  style={{
                    minWidth: 0,
                    padding: "12px 13px",
                    borderRadius: 16,
                    background: WARNA.lembut,
                    border: `1px solid ${WARNA.garis}`,
                  }}
                >
                  <dt style={{ fontSize: 13, lineHeight: 1.35, color: WARNA.teksSamar }}>
                    {item.label}
                  </dt>
                  <dd
                    style={{
                      margin: "5px 0 0",
                      fontSize: "calc(clamp(14px,2.4vw,17px) + 1.5px)",
                      fontWeight: 800,
                      lineHeight: 1.25,
                      color: item.warna,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {item.nilai}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div
            style={{
              overflow: "hidden",
              background: WARNA.permukaan,
              border: `1px solid ${WARNA.garis}`,
              borderRadius: 24,
            }}
          >
            {kelompokBulan.map((grup) => (
              <section key={grup.kunci || "tanpa-tanggal"}>
                <header
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    gap: 16,
                    padding: "13px clamp(16px,3vw,22px)",
                    background: WARNA.lembut,
                    borderBottom: `1px solid ${WARNA.garis}`,
                  }}
                >
                  <h3
                    className="fnt"
                    style={{
                      margin: 0,
                      fontSize: 20.5,
                      fontWeight: 500,
                      color: WARNA.utama,
                    }}
                  >
                    {labelBulanPanjang(grup.kunci, bahasa)}
                  </h3>
                  <strong
                    style={{
                      flexShrink: 0,
                      fontSize: 14.5,
                      color:
                        grup.subtotal < 0 ? WARNA.bahaya : WARNA.sedang,
                    }}
                  >
                    {formatBertanda(grup.subtotal)}
                  </strong>
                </header>
                <div>
                  {grup.baris.map((item) => (
                    <article
                      key={item.id}
                      className="transparansi-baris"
                      style={{
                        display: "grid",
                        gridTemplateColumns: "104px minmax(0,1fr) auto",
                        gap: "8px 18px",
                        alignItems: "start",
                        padding: "15px clamp(16px,3vw,22px)",
                        borderBottom: `1px solid ${WARNA.garis}`,
                      }}
                    >
                      <time
                        dateTime={item.tanggal}
                        style={{
                          paddingTop: 2,
                          fontSize: 14,
                          color: WARNA.teksSamar,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {formatTanggal(item.tanggal, bahasa)}
                      </time>
                      <div style={{ minWidth: 0 }}>
                        <p
                          style={{
                            margin: 0,
                            fontSize: 15.5,
                            fontWeight: 600,
                            lineHeight: 1.5,
                            color: WARNA.teks,
                            overflowWrap: "anywhere",
                          }}
                        >
                          {item.keterangan}
                        </p>
                        <p
                          style={{
                            margin: "4px 0 0",
                            fontSize: 13.5,
                            color: WARNA.teksSamar,
                          }}
                        >
                          {labelKategori(item.kategori, bahasa)} ·{" "}
                          {item.tipe === "masuk"
                            ? teks(bahasa, "Masuk", "In")
                            : teks(bahasa, "Keluar", "Out")}
                        </p>
                      </div>
                      <div style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                        <strong
                          style={{
                            display: "block",
                            fontSize: 15.5,
                            color:
                              item.tipe === "masuk"
                                ? WARNA.aksi
                                : WARNA.bahaya,
                          }}
                        >
                          {formatBertanda(nilaiBertanda(item))}
                        </strong>
                        <span
                          style={{
                            display: "block",
                            marginTop: 4,
                            fontSize: 13,
                            color: WARNA.teksSamar,
                          }}
                        >
                          {teks(bahasa, "Saldo", "Balance")} {fRp(item.saldoBerjalan)}
                        </span>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}

            {jumlahTampil === 0 && (
              <p
                style={{
                  margin: 0,
                  padding: "34px 18px",
                  textAlign: "center",
                  color: WARNA.teksSamar,
                  fontSize: 15,
                }}
              >
                {statusData === "memuat"
                  ? teks(bahasa, "Memuat transaksi…", "Loading transactions…")
                  : statusData === "gagal"
                    ? teks(
                        bahasa,
                        "Transaksi gagal dimuat. Coba muat ulang halaman.",
                        "Transactions failed to load. Please reload the page.",
                      )
                    : filterPeriode === "semua"
                      ? teks(
                          bahasa,
                          "Belum ada transaksi tercatat.",
                          "No transactions recorded yet.",
                        )
                      : teks(
                          bahasa,
                          `Belum ada transaksi pada ${labelPeriode}.`,
                          `No transactions in ${labelPeriode} yet.`,
                        )}
              </p>
            )}
          </div>

          {jumlahTampil > 0 && (
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: 12,
                marginTop: 14,
              }}
            >
              <p style={{ margin: 0, fontSize: 14, color: WARNA.teksSamar }}>
                {teks(
                  bahasa,
                  `Menampilkan ${jumlahTerlihat} dari ${jumlahTampil} transaksi`,
                  `Showing ${jumlahTerlihat} of ${jumlahTampil} transactions`,
                )}
              </p>
              {jumlahTerlihat < jumlahTampil && (
                <button
                  type="button"
                  onClick={() =>
                    setBatasTampil((batas) => batas + BARIS_PER_TAMPIL)
                  }
                  style={{
                    minHeight: 44,
                    padding: "10px 18px",
                    borderRadius: 99,
                    border: `1px solid ${WARNA.garis}`,
                    background: WARNA.permukaan,
                    color: WARNA.pekat,
                    fontSize: 14.5,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {teks(bahasa, "Lihat lebih banyak", "Show more")}
                </button>
              )}
            </div>
          )}

          <p
            style={{
              margin: "14px 2px 0",
              fontSize: 14,
              lineHeight: 1.65,
              color: WARNA.teksLembut,
            }}
          >
            {teks(
              bahasa,
              "Tanya soal keuangan:",
              "Questions about finances:",
            )}{" "}
            <a
              href="mailto:bendahara@ciburial.org"
              style={{ color: WARNA.pekat, fontWeight: 700 }}
            >
              bendahara@ciburial.org
            </a>
          </p>
        </section>

        <section
          aria-labelledby="dukung-transparansi"
          className="latar-hijau-kiva"
          style={{
            marginTop: "clamp(38px,6vw,56px)",
            padding: "clamp(26px,4.5vw,40px)",
            borderRadius: 28,
            boxShadow: "0 18px 44px rgba(18,112,62,.28)",
            color: "#FFFDF8",
          }}
        >
          <h2
            id="dukung-transparansi"
            className="fnt"
            style={{
              margin: "0 0 6px",
              fontSize: "calc(clamp(26px,4vw,36px) + 1.5px)",
              fontWeight: 400,
              letterSpacing: "-.02em",
              color: "#FFFDF8",
            }}
          >
            {teks(bahasa, "Dukung Ciburial", "Support Ciburial")}
          </h2>
          <p
            style={{
              margin: "0 0 20px",
              fontSize: 15,
              lineHeight: 1.6,
              color: "rgba(255,253,248,.82)",
            }}
          >
            {teks(
              bahasa,
              "Pilih cara yang paling mudah. Setiap dukungan tercatat di buku kas Transparansi.",
              "Pick whichever way is easiest. Every contribution is recorded in the cash book above.",
            )}
          </p>
          <div
            className="transparansi-dukung"
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(2,minmax(0,1fr))",
              gap: 12,
            }}
          >
            {metodeDukung.map((metode) => (
              <article
                key={metode.id}
                style={{
                  minWidth: 0,
                  padding: "clamp(14px,3vw,20px)",
                  background: "rgba(255,253,248,.10)",
                  border: "1px solid rgba(255,253,248,.22)",
                  borderRadius: 20,
                }}
              >
                <span
                  aria-hidden
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: 42,
                    height: 42,
                    marginBottom: 12,
                    borderRadius: 14,
                    background: "#FFFDF8",
                    color: "var(--warna-utama-sedang)",
                    lineHeight: 0,
                  }}
                >
                  {metode.icon}
                </span>
                <h3
                  style={{
                    margin: "0 0 5px",
                    fontSize: 16,
                    fontWeight: 750,
                    color: "#FFFDF8",
                  }}
                >
                  {metode.title}
                </h3>
                <p
                  style={{
                    margin: 0,
                    fontSize: 13.5,
                    lineHeight: 1.6,
                    color: "rgba(255,253,248,.82)",
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    fontFamily: metode.copyText ? "monospace" : undefined,
                  }}
                >
                  {metode.detail}
                </p>
                {metode.copyText ? (
                  <button
                    type="button"
                    onClick={() => salin(metode.copyText!, metode.id)}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 12,
                      padding: "7px 13px",
                      border: "1px solid rgba(255,253,248,.35)",
                      borderRadius: 99,
                      background:
                        tersalin === metode.id
                          ? "#FFFDF8"
                          : "rgba(255,253,248,.14)",
                      color:
                        tersalin === metode.id
                          ? "var(--warna-utama-pekat)"
                          : "#FFFDF8",
                      fontSize: 12.5,
                      fontWeight: 800,
                      letterSpacing: ".04em",
                      cursor: "pointer",
                      transition: "background .2s,color .2s",
                    }}
                  >
                    {tersalin === metode.id && (
                      <CheckCircle size={15.5} strokeWidth={1.7} />
                    )}
                    {tersalin === metode.id
                      ? teks(bahasa, "TERSALIN", "COPIED")
                      : teks(bahasa, "SALIN", "COPY")}
                  </button>
                ) : (
                  <a
                    href="/tentang"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      marginTop: 12,
                      padding: "7px 13px",
                      borderRadius: 99,
                      background: "#FFFDF8",
                      color: "var(--warna-utama-pekat)",
                      fontSize: 12.5,
                      fontWeight: 800,
                      letterSpacing: ".04em",
                      textDecoration: "none",
                    }}
                  >
                    {teks(bahasa, "DUKUNG", "SUPPORT")}
                    <span aria-hidden>→</span>
                  </a>
                )}
              </article>
            ))}
          </div>
        </section>
      </div>

      <style>{`
        @media (max-width: 720px) {
          .transparansi-saldo { grid-template-columns: minmax(0,1fr) !important; }
          .transparansi-sumber {
            padding-left: 0 !important;
            padding-top: 20px;
            border-left: none !important;
            border-top: 1px solid rgba(255,253,248,.22);
          }
        }
        @media (max-width: 720px) {
          .transparansi-filter-periode { grid-template-columns: minmax(0,1fr) !important; }
          .transparansi-ringkasan-periode { grid-template-columns: repeat(2,minmax(0,1fr)) !important; }
          .transparansi-alokasi { grid-template-columns: minmax(0,1fr) !important; }
        }
        @media (max-width: 560px) {
          .transparansi-baris {
            grid-template-columns: minmax(0,1fr) auto !important;
          }
          .transparansi-baris time {
            grid-column: 1 / -1;
            padding-top: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}
