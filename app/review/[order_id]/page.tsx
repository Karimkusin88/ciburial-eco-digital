"use client";
// Ulasan berbukti beli: nomor pesanan (dari URL) + nomor WhatsApp pembeli
// harus cocok dan pesanan harus sudah selesai. Penyimpanan lewat
// /api/pesanan/review yang memverifikasi ulang di server; sukses hanya
// ditampilkan setelah server mengonfirmasi tersimpan.
import { useState, use } from "react";
import Link from "next/link";
import { Star, CheckCircle, ArrowLeft } from "@/components/ui/IkonTangan";

interface Item {
  id: string;
  nama: string;
  qty: number;
}

export default function ReviewPage({ params }: { params: Promise<{ order_id: string }> }) {
  const { order_id } = use(params);
  const orderId = decodeURIComponent(order_id).toUpperCase();

  const [toast, setToast] = useState("");
  const [noWa, setNoWa] = useState("");
  const [memverifikasi, setMemverifikasi] = useState(false);
  const [order, setOrder] = useState<{ order_id: string; status: string; items: Item[] } | null>(null);
  const [reviews, setReviews] = useState<Record<string, { rating: number; komentar: string }>>({});
  const [submitting, setSubmitting] = useState(false);
  const [terkirim, setTerkirim] = useState(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(""), 4000); };

  const verifikasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (noWa.replace(/\D/g, "").length < 9) return showToast("Masukkan nomor WhatsApp yang dipakai saat memesan.");
    setMemverifikasi(true);
    try {
      const res = await fetch("/api/pesanan/cari", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, no_wa: noWa }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.order) {
        showToast("Pesanan tidak ditemukan atau nomor WhatsApp tidak cocok.");
        return;
      }
      if (data.order.status !== "selesai") {
        showToast("Ulasan hanya bisa diberikan setelah pesanan selesai.");
        return;
      }
      setOrder(data.order);
    } catch {
      showToast("Gagal menghubungi server. Coba lagi nanti.");
    } finally {
      setMemverifikasi(false);
    }
  };

  const submitReviews = async () => {
    const toSubmit = Object.entries(reviews)
      .filter(([, val]) => val.rating > 0)
      .map(([produk_id, val]) => ({ produk_id, rating: val.rating, komentar: val.komentar }));
    if (toSubmit.length === 0) return showToast("Pilih rating minimal 1 produk.");

    setSubmitting(true);
    try {
      const res = await fetch("/api/pesanan/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_id: orderId, no_wa: noWa, reviews: toSubmit }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        showToast(data?.error || "Ulasan gagal disimpan.");
        return;
      }
      setTerkirim(true);
      showToast(
        data.gagal?.length
          ? `${data.tersimpan} ulasan tersimpan. ${data.gagal[0].alasan}`
          : "✅ Ulasan berhasil disimpan!"
      );
    } catch {
      showToast("❌ Gagal mengirim ulasan. Ulasan belum tersimpan.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--cr)] font-sans">
      {toast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 bg-[var(--fo)] text-white px-6 py-2.5 rounded-full z-[999] text-sm font-semibold whitespace-nowrap shadow-xl">
          {toast}
        </div>
      )}

      <header className="bg-[var(--cr)] border-b border-[rgba(45,90,64,0.12)] px-5 py-4 sticky top-0 z-10">
        <div className="max-w-[700px] mx-auto flex items-center gap-3">
          <Link href="/marketplace" className="text-[#4E5B52] hover:text-[var(--fo)] transition-colors">
            <ArrowLeft size={20.5} />
          </Link>
          <h1 className="font-extrabold text-[18.5px] text-[var(--tp)] m-0">Beri Ulasan Produk</h1>
        </div>
      </header>

      <div className="max-w-[700px] mx-auto px-4 pt-6 pb-24">
        <div className="mb-6 px-2">
          <div className="text-xs text-[#4E5B52] font-semibold tracking-wider uppercase mb-1">Nomor Pesanan</div>
          <div className="text-lg font-bold text-[#1C3A2B]">{orderId}</div>
        </div>

        {!order ? (
          <form onSubmit={verifikasi} className="card-heroic p-6 rounded-2xl">
            <h2 className="text-lg font-bold text-[#1C3A2B] mb-2">Verifikasi Pembelian</h2>
            <p className="text-sm text-[#4E5B52] mb-4">
              Ulasan hanya diterima dari pembeli yang pesanannya sudah selesai.
              Masukkan nomor WhatsApp yang dipakai saat memesan sebagai bukti.
            </p>
            <input
              type="tel"
              value={noWa}
              onChange={(e) => setNoWa(e.target.value)}
              placeholder="Contoh: 0812-3456-7890"
              aria-label="Nomor WhatsApp"
              className="w-full p-3 rounded-lg border border-[#E3DCCF] text-sm outline-none focus:border-[var(--accent)] mb-4"
            />
            <button
              type="submit"
              disabled={memverifikasi}
              className="btn-heroic w-full px-6 py-3 rounded-xl text-white font-bold text-[15.5px] disabled:opacity-70"
            >
              {memverifikasi ? "Memverifikasi..." : "Verifikasi & Lanjut"}
            </button>
          </form>
        ) : terkirim ? (
          <div className="card-heroic p-6 rounded-2xl text-center">
            <CheckCircle size={40.5} className="mx-auto mb-3 text-[var(--fo)]" />
            <h2 className="text-lg font-bold text-[#1C3A2B] mb-2">Terima kasih!</h2>
            <p className="text-sm text-[#4E5B52] mb-4">Ulasanmu sudah tersimpan.</p>
            <Link href="/marketplace" className="btn-heroic inline-block px-6 py-2 rounded-lg text-white font-bold no-underline text-sm">
              Kembali ke Marketplace
            </Link>
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-4">
              {order.items.map((item) => (
                <div key={item.id} className="card-heroic p-5 rounded-xl bg-white border border-[rgba(46,125,79,0.1)]">
                  <div className="font-bold text-[#1C3A2B] text-[15.5px] mb-1">{item.nama}</div>
                  <div className="text-xs text-[#4E5B52] mb-4">Qty: {item.qty}</div>
                  <div className="flex gap-2 mb-4">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const current = reviews[item.id]?.rating || 0;
                      return (
                        <button
                          key={star}
                          onClick={() =>
                            setReviews((prev) => ({
                              ...prev,
                              [item.id]: { rating: star, komentar: prev[item.id]?.komentar || "" },
                            }))
                          }
                          className="bg-transparent border-none p-0 cursor-pointer outline-none hover:scale-110 transition-transform"
                        >
                          <Star size={32.5} fill={star <= current ? "#E4B95C" : "transparent"} color={star <= current ? "#E4B95C" : "#E3DCCF"} strokeWidth={1.5} />
                        </button>
                      );
                    })}
                  </div>
                  <textarea
                    value={reviews[item.id]?.komentar || ""}
                    onChange={(e) =>
                      setReviews((prev) => ({
                        ...prev,
                        [item.id]: { rating: prev[item.id]?.rating || 0, komentar: e.target.value },
                      }))
                    }
                    placeholder="Tulis pengalamanmu menggunakan produk ini..."
                    className="w-full p-3 rounded-lg border border-[#E3DCCF] text-sm outline-none focus:border-[var(--accent)] resize-y min-h-[80px]"
                  ></textarea>
                </div>
              ))}
            </div>

            <div className="mt-8 flex justify-end">
              <button
                onClick={submitReviews}
                disabled={submitting}
                className="btn-heroic px-8 py-3 rounded-xl text-white font-bold text-[15.5px] flex items-center gap-2 disabled:opacity-70"
              >
                {submitting ? "Menyimpan..." : <><CheckCircle size={18.5} /> Kirim Ulasan</>}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
