/* Penerjemah antarmuka mode EN.
   Kamus hanya memuat teks antarmuka; konten data warga
   (nama produk, keterangan transaksi, kegiatan) tidak ada di
   kamus sehingga tetap apa adanya. Modul ini diimpor malas
   hanya saat bahasa Inggris dipilih, jadi muatan awal mode
   Indonesia (bawaan) tidak bertambah. */

import { KAMUS_MARKETPLACE } from "./kamus-en-marketplace";
import { KAMUS_BERANDA } from "./kamus-en-beranda";
import { KAMUS_LAYANAN } from "./kamus-en-layanan";
import { KAMUS_PENJUAL } from "./kamus-en-penjual";

const KAMUS: Record<string, string> = {
  ...KAMUS_BERANDA,
  ...KAMUS_LAYANAN,
  ...KAMUS_PENJUAL,
  ...KAMUS_MARKETPLACE,
};

const rapikan = (s: string) => s.replace(/\s+/g, " ").trim();

const KAMUS_RAPI = new Map<string, string>();
for (const [k, v] of Object.entries(KAMUS)) KAMUS_RAPI.set(rapikan(k), v);

/* Pola teks dinamis berangka/tanggal yang tidak bisa masuk kamus persis. */
const POLA: [RegExp, string][] = [
  [/^(\d+) terjual$/, "$1 sold"],
  [/^(\d+) ulasan$/, "$1 reviews"],
  [/^Berdasarkan (\d+) ulasan$/, "Based on $1 reviews"],
  [/^\((\d+) ulasan\)$/, "($1 reviews)"],
  [/^Stok[: ]+(\d+)$/, "Stock: $1"],
  [/^Sisa stok[: ]+(\d+)$/, "Remaining stock: $1"],
  [/^(\d+) barang di keranjang$/, "$1 items in cart"],
  [/^Total (\d+) barang$/, "Total $1 items"],
  [/^(\d+) produk$/, "$1 products"],
  [/^(\d+) pesanan$/, "$1 orders"],
  [/^(\d+) kegiatan$/, "$1 activities"],
  [/^(\d+) warga$/, "$1 residents"],
  [/^(\d+) jiwa warga$/, "$1 residents"],
  [/^([\d.,]+) kg bank sampah$/, "$1 kg in the waste bank"],
  [/^— kg bank sampah$/, "— kg in the waste bank"],
  [/^Saldo kas (.*)$/, "Cash balance $1"],
  [/^Nomor: (.*)$/, "Number: $1"],
  [/^Hal: (.*)$/, "Subject: $1"],
  [/^(\d+) poin$/, "$1 points"],
  [/^(\d+) menit lalu$/, "$1 minutes ago"],
  [/^(\d+) jam lalu$/, "$1 hours ago"],
  [/^(\d+) hari lalu$/, "$1 days ago"],
  [/^(\d+) bulan lalu$/, "$1 months ago"],
  [/^(\d+) tahun lalu$/, "$1 years ago"],
  [/^Halaman (\d+) dari (\d+)$/, "Page $1 of $2"],
  [/^(\d+) menunggu pembayaran$/, "$1 awaiting payment"],
  [/^(\d+) pesanan terbayar$/, "$1 paid orders"],
  [/^Estimasi (\d+)[–-](\d+) hari$/, "Estimated $1–$2 days"],
  [/^Estimasi (\d+) hari$/, "Estimated $1 days"],
  [/^(\d+)[–-](\d+) hari$/, "$1–$2 days"],
  [/^(\d+) hari$/, "$1 days"],
  [/^(\d+) bulan$/, "$1 months"],
  [/^(\d+) tahun$/, "$1 years"],
  [/^(\d+) thn (\d+) bln$/, "$1 yrs $2 mos"],
  [/^±([\d.,]+) gram$/, "±$1 grams"],
  [/^([\d.,]+) gram$/, "$1 grams"],
];

const BULAN: Record<string, string> = {
  Januari: "January", Februari: "February", Maret: "March", April: "April",
  Mei: "May", Juni: "June", Juli: "July", Agustus: "August",
  September: "September", Oktober: "October", November: "November",
  Desember: "December",
  Jan: "Jan", Feb: "Feb", Mar: "Mar", Apr: "Apr", Jun: "Jun", Jul: "Jul",
  Agu: "Aug", Sep: "Sep", Okt: "Oct", Nov: "Nov", Des: "Dec",
};
const HARI: Record<string, string> = {
  Senin: "Monday", Selasa: "Tuesday", Rabu: "Wednesday", Kamis: "Thursday",
  Jumat: "Friday", Sabtu: "Saturday", Minggu: "Sunday",
};

function terjemahkanTeks(asli: string): string | null {
  const inti = rapikan(asli);
  if (!inti) return null;
  const depan = asli.match(/^\s*/)?.[0] ?? "";
  const belakang = asli.match(/\s*$/)?.[0] ?? "";
  const bungkus = (isi: string) => depan + isi + belakang;
  const persis = KAMUS_RAPI.get(inti);
  if (persis) return bungkus(persis);
  for (const [pola, ganti] of POLA) {
    if (pola.test(inti)) return bungkus(inti.replace(pola, ganti));
  }
  /* Tanggal: "16 Des 2026", "Senin, 16 Desember 2026" */
  if (/\d/.test(inti) && inti.length < 40) {
    let hasil = inti;
    for (const [id, en] of Object.entries({ ...BULAN, ...HARI })) {
      hasil = hasil.replace(new RegExp(`\\b${id}\\b`, "g"), en);
    }
    if (hasil !== inti) return bungkus(hasil);
  }
  return null;
}

type Catatan = { asli: string; hasil: string };
const catatanTeks = new WeakMap<Text, Catatan>();
const catatanAtribut = new WeakMap<Element, Map<string, Catatan>>();
const ATRIBUT = ["placeholder", "title", "aria-label", "alt"];

let pengamat: MutationObserver | null = null;
let terjadwal = false;
let antrean: MutationRecord[] = [];

function prosesTeks(node: Text) {
  const sekarang = node.nodeValue ?? "";
  const lama = catatanTeks.get(node);
  if (lama && sekarang === lama.hasil) return;
  const hasil = terjemahkanTeks(sekarang);
  if (hasil && hasil !== sekarang) {
    catatanTeks.set(node, { asli: sekarang, hasil });
    node.nodeValue = hasil;
  } else if (lama && sekarang !== lama.hasil) {
    catatanTeks.delete(node);
  }
}

function prosesAtribut(el: Element) {
  for (const nama of ATRIBUT) {
    const sekarang = el.getAttribute(nama);
    if (!sekarang) continue;
    let peta = catatanAtribut.get(el);
    const lama = peta?.get(nama);
    if (lama && sekarang === lama.hasil) continue;
    const hasil = terjemahkanTeks(sekarang);
    if (hasil && hasil !== sekarang) {
      if (!peta) { peta = new Map(); catatanAtribut.set(el, peta); }
      peta.set(nama, { asli: sekarang, hasil });
      el.setAttribute(nama, hasil);
    }
  }
}

function sapu(akar: Node) {
  if (akar.nodeType === Node.TEXT_NODE) { prosesTeks(akar as Text); return; }
  if (akar.nodeType !== Node.ELEMENT_NODE && akar.nodeType !== Node.DOCUMENT_NODE) return;
  const el = akar as Element;
  if (el.tagName === "SCRIPT" || el.tagName === "STYLE" || el.tagName === "TEXTAREA") return;
  if (el.nodeType === Node.ELEMENT_NODE) prosesAtribut(el);
  const penjelajah = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode(node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const tag = (node as Element).tagName;
        if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA") return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  let node: Node | null;
  while ((node = penjelajah.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) prosesTeks(node as Text);
    else prosesAtribut(node as Element);
  }
}

function pulihkan(akar: Node) {
  const penjelajah = document.createTreeWalker(akar, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  let node: Node | null;
  while ((node = penjelajah.nextNode())) {
    if (node.nodeType === Node.TEXT_NODE) {
      const c = catatanTeks.get(node as Text);
      if (c && node.nodeValue === c.hasil) node.nodeValue = c.asli;
    } else {
      const peta = catatanAtribut.get(node as Element);
      if (peta) for (const [nama, c] of peta) {
        if ((node as Element).getAttribute(nama) === c.hasil) (node as Element).setAttribute(nama, c.asli);
      }
    }
  }
}

export function mulaiTerjemahInggris(): () => void {
  sapu(document.body);
  pengamat = new MutationObserver((mutasi) => {
    antrean.push(...mutasi);
    if (terjadwal) return;
    terjadwal = true;
    requestAnimationFrame(() => {
      terjadwal = false;
      const semua = antrean;
      antrean = [];
      for (const m of semua) {
        if (m.type === "characterData") prosesTeks(m.target as Text);
        else if (m.type === "attributes") prosesAtribut(m.target as Element);
        else m.addedNodes.forEach(sapu);
      }
    });
  });
  pengamat.observe(document.body, {
    childList: true, subtree: true, characterData: true,
    attributes: true, attributeFilter: ATRIBUT,
  });
  return () => {
    pengamat?.disconnect();
    pengamat = null;
    pulihkan(document.body);
  };
}
