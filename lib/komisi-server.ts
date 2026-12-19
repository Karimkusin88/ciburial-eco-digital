// Pembalikan komisi marketplace di buku kas Transparansi (server saja).
// Komisi 5% dicatat masuk saat pesanan lunas (webhook Midtrans). Bila
// pesanan terbayar itu kemudian dibatalkan penjual atau uangnya kembali
// penuh ke pembeli (refund/chargeback), komisi yang sama harus dicatat
// keluar lagi — kalau tidak, kas kampung kelihatan punya pendapatan dari
// penjualan yang tidak pernah terjadi. Idempoten per order_id: pembalikan
// kedua untuk pesanan yang sama tidak dicatat lagi, dan pesanan lama yang
// komisinya tidak pernah tercatat tidak dibalik apa-apa.
import { hitungKomisi, KOMISI_MARKETPLACE_PERSEN } from "./komisi";
import { insertTransaksiIdempoten } from "./buku-kas-server";

/** Catat komisi 5% masuk kas sekali per pesanan lunas (dedupe order_id). */
export async function catatKomisiMarketplace(
  db: any,
  orderId: string,
  totalHargaBarang: number,
  tokoId?: string | null
): Promise<boolean> {
  const komisi = hitungKomisi(totalHargaBarang);
  if (!orderId || komisi <= 0) return false;
  const { data: sudahAda, error: cekError } = await db
    .from("transaksi")
    .select("id")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "masuk")
    .like("keterangan", polaOrder(orderId))
    .limit(1)
    .maybeSingle();
  if (cekError) throw cekError;
  if (sudahAda) return false;
  let namaToko = "";
  if (tokoId) {
    const { data: tokoRow } = await db
      .from("toko").select("nama_toko").eq("id", tokoId).maybeSingle();
    namaToko = String(tokoRow?.nama_toko ?? "").replace(/[()<>]/g, " ").trim().slice(0, 80);
  }
  return insertTransaksiIdempoten(db, {
    tanggal: new Date().toISOString().split("T")[0],
    keterangan:
      `Komisi marketplace ${KOMISI_MARKETPLACE_PERSEN}%` +
      (namaToko ? ` dari ${namaToko}` : "") +
      ` (ID: ${orderId})`,
    kategori: "Komisi Marketplace",
    tipe: "masuk",
    jumlah: komisi,
  }, `marketplace:komisi:${orderId}:masuk`);
}

function polaOrder(orderId: string): string {
  return `%${orderId.replace(/[%_\\]/g, "\\$&")}%`;
}

export async function balikKomisiMarketplace(
  db: any,
  orderId: string,
  totalHargaBarang: number,
  tokoId?: string | null
): Promise<boolean> {
  const komisi = hitungKomisi(totalHargaBarang);
  if (!orderId || komisi <= 0) return false;

  const { data: sudahDibalikRows, error: cekBalikError } = await db
    .from("transaksi")
    .select("jumlah")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "keluar")
    .like("keterangan", polaOrder(orderId));
  if (cekBalikError) throw cekBalikError;
  const sudahDibalik = (sudahDibalikRows ?? []).reduce(
    (sum: number, r: any) => sum + (Number(r.jumlah) || 0), 0
  );
  const sisaKomisi = komisi - sudahDibalik;
  if (sisaKomisi <= 0) return false;

  const { data: komisiMasuk, error: cekMasukError } = await db
    .from("transaksi")
    .select("id")
    .eq("kategori", "Komisi Marketplace")
    .eq("tipe", "masuk")
    .like("keterangan", polaOrder(orderId))
    .limit(1)
    .maybeSingle();
  if (cekMasukError) throw cekMasukError;
  if (!komisiMasuk) return false;

  let namaToko = "";
  if (tokoId) {
    const { data: tokoRow } = await db
      .from("toko")
      .select("nama_toko")
      .eq("id", tokoId)
      .maybeSingle();
    namaToko = String(tokoRow?.nama_toko ?? "").replace(/[()<>]/g, " ").trim().slice(0, 80);
  }

  // Kunci memakai target kumulatif akhir (seluruh komisi), sama
  // dengan kunci pembalikan parsial pada target yang sama. Balapan
  // refund parsial penuh vs pembalikan penuh tidak bisa dobel.
  return insertTransaksiIdempoten(db, {
    tanggal: new Date().toISOString().split("T")[0],
    keterangan:
      `Pembalikan komisi marketplace ${KOMISI_MARKETPLACE_PERSEN}%` +
      (namaToko ? ` dari ${namaToko}` : "") +
      ` — pesanan dibatalkan (ID: ${orderId})`,
    kategori: "Komisi Marketplace",
    tipe: "keluar",
    jumlah: sisaKomisi,
  }, `marketplace:komisi:${orderId}:balik:${komisi}`);
}


/**
 * Balik komisi proporsional untuk refund/chargeback parsial.
 * refundKumulatif adalah total refund sampai saat ini (refund_amount
 * Midtrans), bukan delta event terakhir. Target pembalikan dihitung
 * dari porsi total_bayar yang kembali; yang dicatat hanya selisih
 * terhadap pembalikan parsial sebelumnya. Marker keterangan memakai
 * refund kumulatif agar webhook ulangan idempoten.
 */
export async function balikKomisiMarketplaceSebagian(
  db: any,
  orderId: string,
  totalHargaBarang: number,
  totalBayar: number,
  refundKumulatif: number,
  tokoId?: string | null
): Promise<boolean> {
  const komisi = hitungKomisi(totalHargaBarang);
  if (!orderId || komisi <= 0 || !(totalBayar > 0) || !(refundKumulatif > 0)) return false;
  const target = Math.min(
    komisi,
    Math.round(komisi * Math.min(refundKumulatif, totalBayar) / totalBayar)
  );
  const { data: masuk } = await db.from("transaksi").select("id")
    .eq("kategori", "Komisi Marketplace").eq("tipe", "masuk")
    .like("keterangan", polaOrder(orderId)).limit(1).maybeSingle();
  if (!masuk) return false;
  const { data: keluarRows, error } = await db.from("transaksi").select("jumlah, keterangan")
    .eq("kategori", "Komisi Marketplace").eq("tipe", "keluar")
    .like("keterangan", polaOrder(orderId));
  if (error) throw error;
  const sudah = (keluarRows ?? []).reduce(
    (sum: number, r: any) => sum + (Number(r.jumlah) || 0), 0
  );
  const delta = target - sudah;
  if (delta <= 0) return false;
  let namaToko = "";
  if (tokoId) {
    const { data: tokoRow } = await db.from("toko").select("nama_toko").eq("id", tokoId).maybeSingle();
    namaToko = String(tokoRow?.nama_toko ?? "").replace(/[()<>]/g, " ").trim().slice(0, 80);
  }
  return insertTransaksiIdempoten(db, {
    tanggal: new Date().toISOString().split("T")[0],
    keterangan:
      `Pembalikan sebagian komisi marketplace ${KOMISI_MARKETPLACE_PERSEN}%` +
      (namaToko ? ` dari ${namaToko}` : "") +
      ` — refund parsial kumulatif Rp${Math.round(refundKumulatif).toLocaleString("id-ID")} (ID: ${orderId}:refund-parsial:${Math.round(refundKumulatif)})`,
    kategori: "Komisi Marketplace",
    tipe: "keluar",
    jumlah: delta,
  }, `marketplace:komisi:${orderId}:balik:${target}`);
}
