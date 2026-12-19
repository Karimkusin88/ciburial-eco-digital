"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { supabase, isSupabaseReady } from "@/lib/supabase";
import { ArrowLeft, Store, MapPin, Star, CheckCircle, Package, ShoppingBag } from "@/components/ui/IkonTangan";
import "../../globals.css";

export default function PublicTokoPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [toko, setToko] = useState<any>(null);
  const [produk, setProduk] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchToko() {
      if (!isSupabaseReady() || !id) { setLoading(false); return; }
      // Kolom aman saja: nfc_uid/nfc_uid_hash/no_wa/saldo tidak pernah
      // diambil browser publik. Sumber utama view toko_publik
      // (supabase/kunci-toko.sql, hanya toko aktif); sebelum SQL itu
      // dijalankan, fallback ke tabel toko kolom aman yang sama.
      const kolom = "id,nama_toko,deskripsi,foto_toko,status";
      let tData: any = null;
      const view = await supabase.from("toko_publik").select(kolom).eq("id", id).maybeSingle();
      if (!view.error) {
        tData = view.data;
      } else {
        const tabel = await supabase.from("toko").select(kolom).eq("id", id).maybeSingle();
        if (!tabel.error) tData = tabel.data;
      }
      // Toko nonaktif tidak bisa dibuka lewat tautan langsung.
      if (tData && tData.status === "aktif") {
        setToko(tData);
        const { data: pData } = await supabase
          .from("produk").select("id,nama,deskripsi,harga,tag,icon,foto_url,stok,aktif,created_at,foto,fotos,toko_id,foto_urls,rating_avg,rating_count,terjual,berat_gram").eq("toko_id", id).order("created_at", { ascending: false });
        if (pData) setProduk(pData);
      }
      setLoading(false);
    }
    fetchToko();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F1ECE1]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-[3px] border-[var(--fo)] border-t-transparent animate-spin" />
          <p className="text-sm text-[var(--ts)]">Memuat toko...</p>
        </div>
      </div>
    );
  }

  if (!toko) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F1ECE1] gap-3 px-6">
        <Store size={49.5} className="text-[#E3DCCF]" />
        <h2 className="font-bold text-lg text-[#16211B]">Toko Tidak Ditemukan</h2>
        <button onClick={() => router.push("/")} className="text-sm text-[var(--fo)] font-semibold">
          ← Kembali ke Beranda
        </button>
      </div>
    );
  }

  const totalTerjual = produk.reduce((sum, p) => sum + (p.terjual || 0), 0);

  return (
    <div className="min-h-screen bg-[#F1ECE1] font-sans pb-20">

      {/* HEADER */}
      <header className="sticky top-0 z-50 bg-white border-b border-[#E3DCCF] shadow-sm">
        <div className="flex items-center px-4 py-3 gap-3 max-w-2xl mx-auto">
          <button
            onClick={() => router.back()}
            className="text-[#4E5B52] p-1.5 hover:bg-[#F1ECE1] rounded-md transition-colors"
          >
            <ArrowLeft size={23.5} />
          </button>

          <span className="flex-1 font-bold text-[17.5px] text-[#16211B] truncate text-center">
            {toko.nama_toko}
          </span>

          {/* Tombol Chat WA dihapus: no_wa penjual tidak lagi dikirim ke
              browser publik. Spacer menjaga judul tetap di tengah. */}
          <div className="w-[70px]" />
        </div>
      </header>

      <div className="max-w-2xl mx-auto">

        {/* PROFIL SECTION */}
        <div className="bg-white border-b border-[#E3DCCF]">
          <div className="px-4 py-5">
            {/* Avatar + nama + lokasi */}
            <div className="flex items-center gap-4 mb-4">
              <div className="w-[72px] h-[72px] rounded-lg border border-[#E3DCCF] bg-[#FAF7F1] overflow-hidden shrink-0">
                {toko.foto_toko ? (
                  <img src={toko.foto_toko} className="w-full h-full object-cover" alt={toko.nama_toko} />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[var(--fo)] to-[var(--accent)]">
                    <Store size={29.5} className="text-white" />
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h1 className="font-extrabold text-[19.5px] text-[#16211B] leading-tight mb-1 flex items-center gap-1.5 flex-wrap">
                  {toko.nama_toko}
                  {toko.status === "aktif" && <CheckCircle size={16.5} className="text-[var(--accent)] shrink-0" />}
                </h1>
                <div className="flex items-center gap-1 text-[14.5px] text-[#FAF7F1]0">
                  <MapPin size={13.5} className="shrink-0" />
                  <span>Kampung Ciburial, Garut</span>
                </div>
              </div>
            </div>

            {/* Stats badges */}
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1.5 border border-[#E3DCCF] text-[#4E5B52] text-[14.5px] font-semibold px-3 py-1 rounded-full">
                <Package size={13.5} className="text-[var(--fo)]" />
                {produk.length} Produk
              </span>
              {totalTerjual > 0 && (
                <span className="inline-flex items-center gap-1.5 border border-[#E3DCCF] text-[#4E5B52] text-[14.5px] font-semibold px-3 py-1 rounded-full">
                  <ShoppingBag size={13.5} className="text-[var(--fo)]" />
                  {totalTerjual} Terjual
                </span>
              )}
            </div>
          </div>

          {/* Deskripsi */}
          {toko.deskripsi && (
            <div className="px-4 pb-5 border-t border-[#F1ECE1] pt-4">
              <p className="text-[15.5px] text-[#4E5B52] leading-relaxed">{toko.deskripsi}</p>
            </div>
          )}
        </div>

        {/* PRODUK SECTION */}
        <div className="px-4 pt-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-[18.5px] text-[#16211B]">Semua Produk</h2>
            <span className="text-[13.5px] font-semibold text-[#FAF7F1]0 bg-[#F1ECE1] border border-[#E3DCCF] px-2.5 py-1 rounded-full">
              {produk.length} item
            </span>
          </div>

          {produk.length === 0 ? (
            <div className="bg-white border border-[#E3DCCF] rounded-xl py-16 flex flex-col items-center justify-center text-center">
              <Package size={41.5} className="text-[#E3DCCF] mb-3" />
              <h4 className="font-bold text-[#16211B] mb-1">Etalase Masih Kosong</h4>
              <p className="text-[14.5px] text-[#FAF7F1]0">Penjual belum menambahkan produk.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {produk.map((p) => (
                <div
                  key={p.id}
                  className="bg-white border border-[#E3DCCF] rounded-xl overflow-hidden cursor-pointer hover:border-[#9C8B76] hover:shadow-sm transition-all"
                  onClick={() => router.push(`/marketplace`)}
                >
                  {/* Foto */}
                  <div className="aspect-square bg-[#FAF7F1] overflow-hidden relative">
                    {p.foto || (p.foto_urls && p.foto_urls[0]) ? (
                      <img
                        src={p.foto || p.foto_urls[0]}
                        alt={p.nama}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-3xl opacity-25">
                        {p.icon || "🛍️"}
                      </div>
                    )}
                    {p.terjual > 0 && (
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/50 to-transparent px-2 py-2">
                        <span className="text-white text-[11.5px] font-bold">{p.terjual} terjual</span>
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="p-3">
                    <p className="text-[14.5px] text-[#16211B] line-clamp-2 leading-snug mb-2 font-medium">
                      {p.nama}
                    </p>
                    <p className="text-[16.5px] font-extrabold text-[#16211B]">
                      Rp {p.harga.toLocaleString("id-ID")}
                    </p>
                    {p.rating_avg > 0 && (
                      <div className="flex items-center gap-1 mt-1.5">
                        <Star size={12.5} className="text-yellow-400 fill-yellow-400" />
                        <span className="text-[12.5px] text-[#FAF7F1]0">{p.rating_avg} ({p.rating_count})</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
