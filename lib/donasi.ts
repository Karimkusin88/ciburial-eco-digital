// Label metode bayar Midtrans dan pembersihan keterangan buku kas publik.
// ID order tetap disimpan di keterangan database untuk dedupe webhook,
// tetapi tidak pernah ditampilkan ke publik (dibersihkan di API transparansi).

const LABEL_METODE: Record<string, string> = {
  qris: "QRIS",
  gopay: "GoPay",
  shopeepay: "ShopeePay",
  dana: "DANA",
  ovo: "OVO",
  bank_transfer: "Transfer Bank",
  echannel: "VA Mandiri",
  permata: "VA Permata",
  bca_va: "VA BCA",
  bni_va: "VA BNI",
  bri_va: "VA BRI",
  cimb_va: "VA CIMB",
  other_va: "Virtual Account",
  credit_card: "Kartu Kredit",
  cstore: "Gerai Retail",
  akulaku: "Akulaku",
  kredivo: "Kredivo",
};

export function labelMetodeBayar(paymentType: string): string {
  const kunci = (paymentType || "").trim().toLowerCase();
  if (LABEL_METODE[kunci]) return LABEL_METODE[kunci];
  if (!kunci) return "Online";
  return kunci.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

// Nama donatur dari form: buang kurung agar tidak merusak pola "(ID: ...)"
// dan batasi panjangnya. Kosong berarti anonim.
export function namaDonaturBersih(nama: unknown): string {
  if (typeof nama !== "string") return "";
  return nama.replace(/[()<>]/g, " ").replace(/\s{2,}/g, " ").trim().slice(0, 60);
}

// Keterangan yang aman tampil di buku kas publik: ID panjang dibuang,
// entri lama "Pembayaran Donasi (ID: ...) via qris" (nama tidak pernah
// tercatat) ditampilkan sebagai donasi anonim, bukan ID mentah.
export function keteranganPublik(keterangan: string): string {
  let s = String(keterangan ?? "")
    .replace(/\s*\(ID:[^)]*\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
  const lama = s.match(/^Pembayaran Donasi(?:\s+program\s+(.+?))?\s+via\s+(\S+)$/i);
  if (lama) {
    const program = (lama[1] || "").trim();
    s =
      `Donasi ${labelMetodeBayar(lama[2])} dari Hamba Allah` +
      (program && !/^ciburial/i.test(program) ? ` untuk ${program}` : "");
  }
  return s;
}
