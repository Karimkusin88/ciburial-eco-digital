// Webhook Midtrans: verifikasi signature SHA512, lalu:
//  - Pesanan marketplace (MKT-…): pembayaran sah mengubah
//    orders_marketplace pending -> dibayar (cocok order_id + nominal).
//    Uang penjualan adalah uang penjual, BUKAN kas kampung, jadi tidak
//    dicatat ke tabel transaksi. Satu-satunya yang masuk kas adalah
//    komisi marketplace 5% dari harga barang (lib/komisi.ts), dicatat
//    sebagai pendapatan kampung per pesanan terbayar, dedupe per order.
//    Transaksi kedaluwarsa/batal/ditolak
//    mengubah pending -> dibatalkan.
//  - Donasi (selain MKT-…): dicatat ke tabel transaksi (kas kampung),
//    dedupe per order_id.
// Semua update dijaga status awalnya sehingga webhook berulang idempoten
// dan tidak menurunkan status pesanan yang sudah diproses/selesai.
import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { teks, kolomBelumAda, parseItems, lepasStokPesanan } from "../../pesanan/_pesanan";
import { labelMetodeBayar, namaDonaturBersih } from "@/lib/donasi";
import { notifStatusPesanan } from "@/lib/wa-server";
import { balikKomisiMarketplace, balikKomisiMarketplaceSebagian, catatKomisiMarketplace } from "@/lib/komisi-server";
import { catatAuditZakat, fmtRp } from "@/lib/zakat-server";
import { kirimWa } from "@/lib/wa-server";
import { hariWib } from "@/lib/warga-server";
import { insertTransaksiIdempoten, insertTransaksiIdempotenBatch } from "@/lib/buku-kas-server";

export async function POST(req: Request) {
  try {
    const data = await req.json().catch(() => null);

    const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
    if (!serverKey) {
      console.error("Midtrans Webhook: MIDTRANS_SERVER_KEY belum dikonfigurasi");
      return NextResponse.json({ error: "Server key belum dikonfigurasi" }, { status: 500 });
    }
    const orderId = typeof data?.order_id === "string" ? data.order_id : "";
    const statusCode = typeof data?.status_code === "string" ? data.status_code : "";
    const grossAmount = typeof data?.gross_amount === "string" ? data.gross_amount : "";
    if (!orderId || !statusCode || !grossAmount || typeof data?.signature_key !== "string") {
      return NextResponse.json({ error: "Payload tidak lengkap" }, { status: 400 });
    }
    const hash = crypto
      .createHash("sha512")
      .update(orderId + statusCode + grossAmount + serverKey)
      .digest("hex");
    const cocok =
      hash.length === data.signature_key.length &&
      crypto.timingSafeEqual(Buffer.from(hash), Buffer.from(data.signature_key));
    if (!cocok) {
      console.warn("Midtrans Webhook: Invalid Signature");
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }

    const statusTx = teks(data.transaction_status, 30);
    // Capture yang ditahan/ditolak antifraud bukan uang masuk.
    const lunas =
      statusTx === "settlement" ||
      (statusTx === "capture" && data.fraud_status !== "challenge" && data.fraud_status !== "deny");
    const batal = statusTx === "expire" || statusTx === "cancel" || statusTx === "deny";
    const uangKembali = statusTx === "refund" || statusTx === "chargeback";
    const refundParsial = statusTx === "partial_refund" || statusTx === "partial_chargeback";
    const isMarketplace = orderId.startsWith("MKT-");
    const isZakat = orderId.startsWith("ZAKAT-");

    if (!lunas && !batal && !uangKembali && !refundParsial) {
      // pending/challenge/dll: belum ada yang perlu diubah.
      return NextResponse.json({ status: "success" });
    }
    if (!isServiceRoleReady()) {
      // 500 agar Midtrans mengirim ulang setelah env service role beres.
      console.error("Midtrans Webhook: SUPABASE_SERVICE_ROLE_KEY belum dikonfigurasi");
      return NextResponse.json({ error: "Service role belum dikonfigurasi" }, { status: 500 });
    }
    const db = getSupabaseAdmin();
    const nominal = parseFloat(grossAmount);
    // refund_amount Midtrans = total refund kumulatif, bukan delta.
    const refundKumulatif = Math.min(
      nominal,
      Math.max(0, parseFloat(String(data.refund_amount ?? "")) || (uangKembali ? nominal : 0))
    );

    if (isZakat) {
      // Zakat online: masuk zakat_fitrah/zakat_mal, TIDAK PERNAH ke
      // tabel transaksi (kas Dukung Ciburial). Dedupe per order_id.
      const { data: bayar, error: cariError } = await db
        .from("pembayaran_zakat_online").select("*").eq("order_id", orderId).maybeSingle();
      if (cariError) throw cariError;
      if (!bayar) {
        console.error(`Midtrans Webhook: pembayaran zakat ${orderId} tidak ditemukan`);
        return NextResponse.json({ error: "Pembayaran zakat tidak ditemukan" }, { status: 500 });
      }
      if (uangKembali || refundParsial) {
        if (!["dibayar", "partial_refund", "partial_chargeback"].includes(bayar.status)) {
          return NextResponse.json({ status: "success" });
        }
        const statusBaru = refundParsial ? statusTx : statusTx;
        await db.from("pembayaran_zakat_online")
          .update({ status: statusBaru }).eq("order_id", orderId).eq("status", bayar.status);
        if (refundParsial) {
          const sisa = Math.max(0, Math.round(nominal - refundKumulatif));
          await db.from("zakat_fitrah").update({ status: statusBaru, nominal_uang: sisa }).eq("order_id", orderId);
          await db.from("zakat_mal").update({ status: statusBaru, nominal: sisa }).eq("order_id", orderId);
        } else {
          await db.from("zakat_fitrah").update({ status: statusTx }).eq("order_id", orderId);
          await db.from("zakat_mal").update({ status: statusTx }).eq("order_id", orderId);
        }
        await catatAuditZakat(db, "zakat_online_refund", "midtrans", { orderId, statusTx, refundKumulatif });
        return NextResponse.json({ status: "success" });
      }
      if (bayar.status === "refund" || bayar.status === "chargeback") {
        return NextResponse.json({ status: "success" });
      }
      if (!lunas) {
        if (bayar.status !== "pending") return NextResponse.json({ status: "success" });
        await db.from("pembayaran_zakat_online")
          .update({ status: statusTx === "expire" ? "kedaluwarsa" : "gagal" })
          .eq("order_id", orderId).eq("status", "pending");
        return NextResponse.json({ status: "success" });
      }
      if (Math.abs(Number(bayar.nominal) - nominal) > 0.01) {
        console.error(`Midtrans Webhook: nominal zakat ${orderId} tidak cocok`);
        return NextResponse.json({ status: "success", catatan: "nominal tidak cocok, perlu dicek manual" });
      }
      // Lunas sesudah kedaluwarsa/gagal tetap uang zakat yang masuk:
      // terima dan catat, jangan diabaikan. Webhook ulangan saat
      // sudah dibayar tetap menyelesaikan baris zakat bila pencatatan
      // sebelumnya gagal (insert di bawah dedupe 23505).
      let baruDibayar = bayar.status !== "dibayar";
      if (baruDibayar) {
        const { data: diubah, error: ubahError } = await db
          .from("pembayaran_zakat_online")
          .update({ status: "dibayar", metode_bayar: teks(data.payment_type, 60) || null, dibayar_at: new Date().toISOString() })
          .eq("order_id", orderId).eq("status", bayar.status).select("order_id");
        if (ubahError) throw ubahError;
        if (!diubah?.length) baruDibayar = false;
      }
      let fitrahSudahLunasLain = false;
      if (bayar.jenis === "fitrah" && bayar.kk_id) {
        const { data: fitrahLain } = await db.from("zakat_fitrah").select("id, order_id")
          .eq("kk_id", bayar.kk_id).eq("tahun", bayar.tahun).eq("status", "aktif").limit(5);
        fitrahSudahLunasLain = Boolean((fitrahLain ?? []).some((r: any) => r.order_id !== orderId));
      }
      if (bayar.jenis === "fitrah" && bayar.kk_id && !fitrahSudahLunasLain) {
        const { error } = await db.from("zakat_fitrah").insert({
          kk_id: bayar.kk_id, tahun: bayar.tahun, jumlah_jiwa: bayar.jumlah_jiwa,
          jenis: "uang", nominal_kg: 0, nominal_uang: Math.round(nominal), infaq_uang: 0,
          tgl_bayar: hariWib(), sumber: "online", order_id: orderId,
          status: "aktif", dicatat_oleh: "midtrans",
        });
        if (error && error.code !== "23505") throw error;
      } else {
        const { error } = await db.from("zakat_mal").insert({
          kk_id: bayar.kk_id, nama: bayar.nama, tahun: bayar.tahun,
          jenis: bayar.jenis === "fitrah" ? "infaq" : bayar.jenis,
          nominal: Math.round(nominal), metode: teks(data.payment_type, 40) || "qris",
          order_id: orderId, status: "aktif", dicatat_oleh: "midtrans",
          catatan: fitrahSudahLunasLain
            ? "Pembayaran fitrah kedua untuk KK/tahun yang sama — dicatat sebagai infaq agar kewajiban tidak dobel"
            : bayar.jenis === "fitrah" ? "Zakat fitrah online tanpa KK terverifikasi" : null,
          tgl_bayar: hariWib(),
        });
        if (error && error.code !== "23505") throw error;
      }
      if (baruDibayar) await catatAuditZakat(db, "zakat_online_lunas", "midtrans", { orderId, jenis: bayar.jenis, nominal });
      if (baruDibayar && bayar.no_wa) {
        await kirimWa(String(bayar.no_wa), [
          "*Karang Taruna Ciburial — Kwitansi Zakat*",
          "",
          `Zakat ${bayar.jenis} sebesar ${fmtRp(nominal)} sudah diterima dan tercatat terpisah dari dana dukungan kampung.`,
          `Nomor catatan: ${orderId}`,
          "",
          "Terima kasih, semoga berkah.",
        ].join("\n"));
      }
      return NextResponse.json({ status: "success" });
    }

    if (isMarketplace) {
      let cari: any = await db
        .from("orders_marketplace")
        .select("order_id, status, total_bayar, total_harga, toko_id, items, no_wa, no_resi, ekspedisi")
        .eq("order_id", orderId)
        .limit(1)
        .maybeSingle();
      if (cari.error && kolomBelumAda(cari.error)) {
        cari = await db
          .from("orders_marketplace")
          .select("order_id, status, total_bayar, total_harga, toko_id, items, no_wa")
          .eq("order_id", orderId)
          .limit(1)
          .maybeSingle();
      }
      const { data: order, error: cariError } = cari;
      if (cariError) throw cariError;
      if (!order) {
        // Pesanan dibuat sebelum token pembayaran, jadi seharusnya ada.
        // 500 supaya Midtrans mencoba lagi, bukan uang hilang diam-diam.
        console.error(`Midtrans Webhook: pesanan ${orderId} tidak ditemukan`);
        return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 500 });
      }
      if (refundParsial) {
        if (["dibayar", "diproses", "dikirim", "selesai"].includes(order.status) && refundKumulatif > 0) {
          await balikKomisiMarketplaceSebagian(
            db, orderId, Number(order.total_harga) || 0,
            Number(order.total_bayar) || 0, refundKumulatif, order.toko_id
          );
          console.warn(`Midtrans Webhook: refund parsial ${orderId} Rp${refundKumulatif}, komisi dibalik proporsional; status pesanan tidak diubah`);
        }
        return NextResponse.json({ status: "success" });
      }
      if (uangKembali) {
        // Refund/chargeback penuh atas pesanan yang pernah lunas:
        // pesanan ditutup sebagai dibatalkan dan komisi kampung yang
        // sudah tercatat dibalik keluar. Stok hanya dilepas bila barang
        // belum diproses/dikirim. Webhook ulangan tidak mengulang apa
        // pun karena statusnya sudah dibatalkan.
        if (!["dibayar", "diproses", "dikirim", "selesai"].includes(order.status)) {
          return NextResponse.json({ status: "success" });
        }
        const { data: ditutup, error: tutupError } = await db
          .from("orders_marketplace")
          .update({ status: "dibatalkan" })
          .eq("order_id", orderId)
          .eq("status", order.status)
          .select("order_id");
        if (tutupError) throw tutupError;
        if (ditutup && ditutup.length > 0) {
          await balikKomisiMarketplace(
            db,
            orderId,
            Number(order.total_harga) || 0,
            order.toko_id
          );
          if (order.status === "dibayar") {
            await lepasStokPesanan(db, parseItems(order.items));
          }
          if (order.no_wa) {
            await notifStatusPesanan({
              order_id: order.order_id,
              no_wa: order.no_wa,
              status: "dibatalkan",
              no_resi: order.no_resi ?? null,
              ekspedisi: order.ekspedisi ?? null,
            });
          }
        }
        return NextResponse.json({ status: "success" });
      }
      if (order.status !== "pending") {
        if (lunas && ["dibayar", "diproses", "dikirim", "selesai"].includes(order.status)) {
          // Webhook ulangan: pastikan komisi tercatat (dedupe di
          // dalam), menutup celah pencatatan gagal sesudah status
          // berubah pada webhook pertama.
          await catatKomisiMarketplace(db, orderId, Number(order.total_harga) || 0, order.toko_id);
        } else if (lunas && order.status === "dibatalkan") {
          // Uang masuk sesudah pesanan batal/kedaluwarsa: jangan
          // hilang diam-diam. Catat masuk+keluar berpasangan di buku
          // kas (saldo neto nol) sebagai penanda menunggu refund ke
          // pembeli, dedupe per order.
          const penanda = `(ID: ${orderId}:setelah-batal)`;
          const { data: sudah } = await db.from("transaksi").select("id")
            .like("keterangan", `%${penanda.replace(/[%_\\]/g, "\\$&")}%`).maybeSingle();
          if (!sudah) {
            const tgl = hariWib();
            const tercatat = await insertTransaksiIdempotenBatch(db, [
              { data: { tanggal: tgl, kategori: "Marketplace", tipe: "masuk", jumlah: nominal,
                keterangan: `Pembayaran pesanan ${orderId} masuk setelah pesanan dibatalkan — menunggu refund ke pembeli ${penanda}` },
                kunciIdempoten: `midtrans:marketplace:${orderId}:setelah-batal:masuk` },
              { data: { tanggal: tgl, kategori: "Marketplace", tipe: "keluar", jumlah: nominal,
                keterangan: `Dana pembayaran setelah batal disisihkan untuk refund pembeli ${orderId} ${penanda}` },
                kunciIdempoten: `midtrans:marketplace:${orderId}:setelah-batal:keluar` },
            ]);
            if (tercatat) {
              console.error(`Midtrans Webhook: ${orderId} lunas setelah dibatalkan, perlu refund manual`);
            }
          }
        }
        return NextResponse.json({ status: "success" });
      }
      if (lunas && Math.abs(Number(order.total_bayar) - nominal) > 0.01) {
        console.error(
          `Midtrans Webhook: nominal ${orderId} tidak cocok (webhook ${nominal}, pesanan ${order.total_bayar})`
        );
        return NextResponse.json({ status: "success", catatan: "nominal tidak cocok, perlu dicek manual" });
      }
      const patch: Record<string, unknown> = lunas
        ? { status: "dibayar", metode_bayar: teks(data.payment_type, 60) || undefined }
        : { status: "dibatalkan" };
      if (patch.metode_bayar === undefined) delete patch.metode_bayar;
      let { data: diubah, error } = await db
        .from("orders_marketplace")
        .update(patch)
        .eq("order_id", orderId)
        .eq("status", "pending")
        .select("order_id");
      if (error && kolomBelumAda(error as any) && "metode_bayar" in patch) {
        ({ data: diubah, error } = await db
          .from("orders_marketplace")
          .update({ status: patch.status })
          .eq("order_id", orderId)
          .eq("status", "pending")
          .select("order_id"));
      }
      if (error) throw error;
      // Lunas: komisi kampung saja yang masuk buku kas Transparansi,
      // hanya oleh webhook yang benar-benar mengubah status (idempoten,
      // dedupe tambahan per order_id di keterangan).
      if (lunas && diubah && diubah.length > 0) {
        await catatKomisiMarketplace(
          db, orderId, Number(order.total_harga) || 0, order.toko_id
        );
      }
      // Batal/kedaluwarsa: stok yang dipesan saat checkout dilepas
      // kembali, hanya oleh webhook yang benar-benar mengubah status
      // (webhook ulangan tidak mengembalikan stok dua kali).
      if (!lunas && diubah && diubah.length > 0) {
        await lepasStokPesanan(db, parseItems(order.items));
      }
      // Kabari pembeli lewat WA (best effort, hanya webhook yang
      // benar-benar mengubah status supaya tidak dobel).
      if (diubah && diubah.length > 0 && order.no_wa) {
        await notifStatusPesanan({
          order_id: order.order_id,
          no_wa: order.no_wa,
          status: lunas ? "dibayar" : "dibatalkan",
          kedaluwarsa: statusTx === "expire",
          no_resi: order.no_resi ?? null,
          ekspedisi: order.ekspedisi ?? null,
        });
      }
      return NextResponse.json({ status: "success" });
    }

    // Hanya order donasi buatan server (prefix DONASI-) yang masuk
    // kas; transaksi lain di akun Midtrans yang sama tidak tercampur.
    if (!orderId.startsWith("DONASI-")) {
      console.warn(`Midtrans Webhook: order asing ${orderId} diabaikan`);
      return NextResponse.json({ status: "success" });
    }
    if (uangKembali || refundParsial) {
      // refund_amount = kumulatif. Catat hanya delta terhadap refund
      // keluar sebelumnya; gross_amount adalah nominal transaksi asal.
      const target = uangKembali ? nominal : refundKumulatif;
      if (!(target > 0)) return NextResponse.json({ status: "success" });
      const polaRefund = `%${orderId.replace(/[%_\\]/g, "\\$&")}:refund:%`;
      const { data: refundRows, error: refundCekError } = await db.from("transaksi")
        .select("jumlah").eq("kategori", "Donasi Online").eq("tipe", "keluar")
        .like("keterangan", polaRefund);
      if (refundCekError) throw refundCekError;
      const sudahKeluar = (refundRows ?? []).reduce(
        (sum: number, r: any) => sum + (Number(r.jumlah) || 0), 0
      );
      const delta = Math.round(target - sudahKeluar);
      if (delta > 0) {
        const penanda = `(ID: ${orderId}:refund:${statusTx}:${Math.round(target)})`;
        // Kunci hanya memakai target kumulatif, bukan statusTx:
        // partial_refund lalu refund penuh pada target yang sama
        // adalah peristiwa uang yang sama dan tidak boleh dobel.
        await insertTransaksiIdempoten(db, {
          tanggal: hariWib(), kategori: "Donasi Online", tipe: "keluar",
          jumlah: delta,
          keterangan: `Pengembalian donasi (${statusTx}) ${penanda}`,
        }, `midtrans:donasi:${orderId}:refund:${Math.round(target)}`);
      }
      return NextResponse.json({ status: "success" });
    }
    // Donasi kampung: catat ke kas (transaksi), dedupe per order_id.
    // custom_field1 = program, custom_field2 = nama donatur (dari form
    // donasi lewat tokenize). Nama kosong tampil "Hamba Allah".
    const namaItem = Array.isArray(data.item_details)
      ? teks(data.item_details[0]?.name, 120).replace(/^Donasi\s+/i, "")
      : "";
    const program = (
      teks(data.custom_field1, 120) ||
      teks(data.metadata?.program, 120) ||
      teks(data.metadata?.program_id, 120) ||
      (/^ciburial/i.test(namaItem) ? "" : namaItem)
    ).replace(/[()]/g, "").trim().slice(0, 80);
    const nama =
      namaDonaturBersih(data.custom_field2) ||
      namaDonaturBersih(data.metadata?.nama) ||
      namaDonaturBersih(data.metadata?.donatur) ||
      "Hamba Allah";
    const payload: Record<string, unknown> = {
      tanggal: new Date().toISOString().split("T")[0],
      // "(ID: ...)" hanya penanda dedupe di database; API transparansi
      // membuangnya sebelum tampil ke publik.
      keterangan:
        `Donasi ${labelMetodeBayar(teks(data.payment_type, 60))} dari ${nama}` +
        (program ? ` untuk ${program}` : "") +
        ` (ID: ${orderId})`,
      kategori: "Donasi Online",
      tipe: "masuk",
      jumlah: nominal,
    };
    const pola = `%${orderId.replace(/[%_\\]/g, "\\$&")}%`;
    const { data: exist, error: cekError } = await db
      .from("transaksi")
      .select("id")
      .like("keterangan", pola)
      .maybeSingle();
    if (cekError) throw cekError;
    if (!exist) {
      const kunci = `midtrans:donasi:${orderId}:masuk`;
      try {
        await insertTransaksiIdempoten(
          db, program ? { ...payload, program } : payload, kunci
        );
      } catch (error) {
        if (!(program && kolomBelumAda(error as any))) throw error;
        await insertTransaksiIdempoten(db, payload, kunci);
      }
    }
    return NextResponse.json({ status: "success" });
  } catch (error) {
    console.error("Webhook processing error:", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Gagal memproses webhook" }, { status: 500 });
  }
}
