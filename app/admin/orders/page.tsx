"use client";
import { selCsvAman } from "@/lib/angka";
import { Fragment, useEffect, useRef, useState } from "react";
import "../admin-styles-heroic.css";
import { supabase, isSupabaseReady } from "@/lib/admin-supabase";
import { labelStatusPesanan } from "@/lib/status-pesanan";
import { SITUS } from "@/lib/domain";

// Kelola pesanan marketplace (khusus admin terautentikasi; data lewat
// /api/admin/data). Kolom mengikuti orders_marketplace dari checkout:
// order_id, nama_pembeli, no_wa, alamat, catatan, metode_kirim,
// metode_bayar, total_harga, ongkos_kirim, total_bayar, items
// (JSON string/array berisi {nama, qty, harga}), status, no_resi,
// created_at. kecamatan mungkin ada di data lama — ditampilkan bila ada.
// Semua kolom ditampilkan toleran: kosong/tidak ada tidak membuat crash.

interface Order {
  id: string;
  order_id?: string | null;
  nama_pembeli?: string | null;
  no_wa?: string | null;
  alamat?: string | null;
  desa?: string | null;
  kecamatan?: string | null;
  kode_pos?: string | null;
  catatan?: string | null;
  metode_kirim?: string | null;
  metode_bayar?: string | null;
  total_harga?: number | string | null;
  ongkos_kirim?: number | string | null;
  total_bayar?: number | string | null;
  items?: unknown;
  status?: string | null;
  no_resi?: string | null;
  created_at?: string | null;
}

interface Barang { nama: string; qty: number; harga: number | null }

// Satu kosakata status di semua tempat (filter, ubah, WA, CSV):
// pending / dibayar / diproses / dikirim / selesai / dibatalkan.
// "dikirim" labelnya menyesuaikan metode kirim pesanan: "Sedang
// dikirim" untuk pengiriman, "Siap diambil" untuk ambil di pos.
// Label di daftar pilihan/filter memakai bentuk gabungannya.
const STATUS_OPTIONS = [
  { v: "pending", l: "Menunggu bayar", warna: "#B97A1B" },
  { v: "dibayar", l: "Dibayar", warna: "#2E7D4F" },
  { v: "diproses", l: "Diproses", warna: "#3A5A6B" },
  { v: "dikirim", l: "Sedang dikirim / Siap diambil", warna: "#7A5A1B" },
  { v: "selesai", l: "Selesai", warna: "#2E7D4F" },
  { v: "dibatalkan", l: "Dibatalkan", warna: "#B8472F" },
];

function statusNormal(v: unknown): string {
  return teks(v);
}
function labelStatus(order: Order): string {
  return labelStatusPesanan(teks(order.status), order.metode_kirim);
}

function angka(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function fRp(v: unknown): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency", currency: "IDR", minimumFractionDigits: 0,
  }).format(angka(v));
}

function teks(v: unknown): string {
  return typeof v === "string" ? v.trim() : v == null ? "" : String(v);
}

/** items bisa JSON string, array, atau kosong — selalu kembalikan array aman. */
function parseBarang(items: unknown): Barang[] {
  let mentah: unknown = items;
  if (typeof mentah === "string") {
    try { mentah = JSON.parse(mentah); } catch { return []; }
  }
  if (!Array.isArray(mentah)) return [];
  return mentah.map((it) => {
    if (typeof it === "string") return { nama: it, qty: 1, harga: null };
    const o = (it ?? {}) as Record<string, unknown>;
    const harga = o.harga ?? o.price ?? o.harga_satuan;
    return {
      nama: teks(o.nama ?? o.name ?? o.judul ?? o.produk) || "Barang",
      qty: Math.max(1, angka(o.qty ?? o.jumlah ?? o.quantity) || 1),
      harga: harga == null ? null : angka(harga),
    };
  });
}

function tanggal(v: unknown): string {
  const d = new Date(teks(v));
  return Number.isNaN(d.getTime()) ? "—"
    : d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

function nomorWaInternasional(phone: unknown): string {
  let bersih = teks(phone).replace(/[^0-9]/g, "");
  if (bersih.startsWith("0")) bersih = "62" + bersih.slice(1);
  else if (bersih && !bersih.startsWith("62")) bersih = "62" + bersih;
  return bersih;
}

const tombol: React.CSSProperties = {
  minHeight: 44, padding: "10px 14px", borderRadius: 10, fontSize: 13.5,
  fontWeight: 700, cursor: "pointer",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [galatMuat, setGalatMuat] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("semua");
  const [cari, setCari] = useState("");
  const [detailId, setDetailId] = useState<string | null>(null);
  const [editingOrder, setEditingOrder] = useState<string | null>(null);
  const [resiInput, setResiInput] = useState("");
  const [statusInput, setStatusInput] = useState("");
  const [menyimpan, setMenyimpan] = useState(false);
  const [toast, setToast] = useState<{ jenis: "sukses" | "gagal"; pesan: string } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function tampilToast(jenis: "sukses" | "gagal", pesan: string) {
    setToast({ jenis, pesan });
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4500);
  }

  async function fetchOrders() {
    if (!isSupabaseReady()) { setLoading(false); return; }
    const { data, error } = await supabase
      .from("orders_marketplace")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) {
      // Polling berkala: jangan spam toast; tampilkan galat hanya bila
      // belum ada data sama sekali yang bisa ditampilkan.
      setGalatMuat("Pesanan gagal dimuat. Periksa koneksi lalu muat ulang halaman.");
    } else {
      setGalatMuat("");
      setOrders(Array.isArray(data) ? data : []);
    }
    setLoading(false);
  }

  useEffect(() => {
    void fetchOrders();
    const interval = setInterval(() => void fetchOrders(), 5000);
    return () => {
      clearInterval(interval);
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Simpan status + resi dalam satu ubahan; toast sukses hanya bila server ok. */
  async function simpanPesanan(order: Order) {
    if (menyimpan) return;
    const statusBaru = statusInput || statusNormal(order.status) || "pending";
    const resiBaru = resiInput.trim();
    const patch: Record<string, string | null> = { status: statusBaru };
    if (resiBaru !== teks(order.no_resi)) patch.no_resi = resiBaru || null;
    setMenyimpan(true);
    const { error } = await supabase
      .from("orders_marketplace")
      .update(patch)
      .eq("id", order.id);
    setMenyimpan(false);
    if (error) {
      tampilToast("gagal", `Gagal menyimpan pesanan ${teks(order.order_id) || ""}. Coba lagi.`);
      return; // tetap mode ubah agar isian tidak hilang
    }
    setOrders((lama) => lama.map((o) =>
      o.id === order.id ? { ...o, status: statusBaru, no_resi: patch.no_resi ?? o.no_resi } : o));
    setEditingOrder(null);
    setResiInput("");
    tampilToast("sukses", `Pesanan ${teks(order.order_id)} berhasil diperbarui.`);
  }

  function kirimWa(order: Order) {
    const nomor = nomorWaInternasional(order.no_wa);
    if (nomor.length < 10) {
      tampilToast("gagal", "Nomor WhatsApp pembeli tidak valid.");
      return;
    }
    const barang = parseBarang(order.items);
    const baris = [
      `Halo ${teks(order.nama_pembeli) || "Kak"}, ini kabar pesananmu di Marketplace Ciburial.`,
      "",
      `Nomor pesanan: ${teks(order.order_id)}`,
      `Status: ${labelStatus(order)}`,
      ...(barang.length
        ? ["", "Barang:", ...barang.map((b) => `- ${b.nama} x${b.qty}`)]
        : []),
      `Total bayar: ${fRp(order.total_bayar)}`,
      ...(order.no_resi ? [`Nomor resi: ${order.no_resi}`] : []),
      "",
      `Cek status pesananmu di ${SITUS}/cek-pesanan`,
      `Masukkan nomor pesanan ${teks(order.order_id)} dan nomor WhatsApp yang kamu pakai saat memesan.`,
      "",
      "Terima kasih sudah belanja produk warga Ciburial.",
    ];
    const tautan = `https://wa.me/${nomor}?text=${encodeURIComponent(baris.join("\n"))}`;
    const jendela = window.open(tautan, "_blank", "noopener,noreferrer");
    if (jendela) tampilToast("sukses", "Tautan WhatsApp dibuka. Periksa lalu kirim pesannya.");
    else tampilToast("gagal", "WhatsApp tidak bisa dibuka. Periksa nomor pembeli.");
  }

  const filtered = orders.filter((o) => {
    if (filterStatus !== "semua" && statusNormal(o.status) !== filterStatus) return false;
    const q = cari.trim().toLowerCase();
    if (!q) return true;
    return [o.order_id, o.nama_pembeli, o.no_wa, o.no_resi]
      .map(teks).join(" ").toLowerCase().includes(q);
  });

  function unduhCsv() {
    const kolom = [
      "Nomor Pesanan", "Tanggal", "Nama Pembeli", "Nomor WhatsApp", "Alamat",
      "Desa", "Kecamatan", "Kode Pos", "Catatan", "Metode Kirim", "Metode Bayar", "Barang",
      "Total Harga", "Ongkos Kirim", "Total Bayar", "Status", "Nomor Resi",
    ];
    const sel = (v: unknown) => selCsvAman(v as string | number | null | undefined);
    const baris = filtered.map((o) => [
      o.order_id, tanggal(o.created_at), o.nama_pembeli, o.no_wa, o.alamat,
      o.desa, o.kecamatan, o.kode_pos, o.catatan, o.metode_kirim, o.metode_bayar,
      parseBarang(o.items).map((b) => `${b.nama} x${b.qty}`).join("; "),
      angka(o.total_harga), angka(o.ongkos_kirim), angka(o.total_bayar),
      labelStatus(o),
      o.no_resi,
    ].map(sel).join(","));
    const isi = "\uFEFF" + [kolom.map(sel).join(","), ...baris].join("\r\n");
    const url = URL.createObjectURL(new Blob([isi], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `pesanan-ciburial-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    tampilToast("sukses", `${filtered.length} pesanan diunduh sebagai CSV.`);
  }

  if (loading) {
    return (
      <div className="admin-page heroic-bg" style={{ minHeight: "100vh" }}>
        <p style={{ fontSize: 18.5, padding: 24 }}>Memuat pesanan…</p>
      </div>
    );
  }

  return (
    <div className="admin-page heroic-bg" style={{ minHeight: "100vh" }}>
      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "0 16px 96px" }}>
        <h1 style={{ margin: "8px 0 4px", color: "#1C3A2B", fontSize: 28.5, fontWeight: 800 }}>
          Kelola Pesanan
        </h1>
        <p style={{ margin: "0 0 20px", fontSize: 14.5, color: "#4E5B52" }}>
          Pesanan toko warga. Ketuk Detail untuk melihat barang, alamat, dan catatan pembeli.
        </p>

        {galatMuat && orders.length === 0 && (
          <p role="alert" style={{ background: "#FDECEA", color: "#8B2020", borderRadius: 12,
            padding: "14px 16px", fontSize: 14.5, fontWeight: 700 }}>{galatMuat}</p>
        )}

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          <input type="search" value={cari} onChange={(e) => setCari(e.target.value)}
            placeholder="Cari nomor pesanan, nama pembeli, nomor WhatsApp, atau resi…"
            aria-label="Cari pesanan"
            style={{ flex: "1 1 260px", minHeight: 48, padding: "12px 14px", borderRadius: 12,
              border: "1px solid rgba(46,125,79,.25)", boxSizing: "border-box", fontSize: 16.5 }} />
          <button type="button" onClick={unduhCsv} disabled={filtered.length === 0}
            style={{ ...tombol, minHeight: 48, background: filtered.length ? "#1C3A2B" : "#9db3a4",
              color: "#fff", border: "none", cursor: filtered.length ? "pointer" : "not-allowed" }}>
            Unduh CSV ({filtered.length})
          </button>
        </div>

        {/* Saring status */}
        <div style={{ display: "flex", gap: 8, marginBottom: 24, flexWrap: "wrap" }}>
          {[{ v: "semua", l: "Semua", warna: "#2E7D4F" }, ...STATUS_OPTIONS].map((s) => (
            <button key={s.v} type="button" onClick={() => setFilterStatus(s.v)}
              aria-pressed={filterStatus === s.v}
              style={{ ...tombol,
                border: `2px solid ${filterStatus === s.v ? s.warna : "rgba(46,125,79,.2)"}`,
                background: filterStatus === s.v ? `${s.warna}15` : "white",
                color: filterStatus === s.v ? s.warna : "#4E5B52" }}>
              {s.l}
            </button>
          ))}
        </div>

        {/* Ringkasan */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 12, marginBottom: 24 }}>
          {[
            { label: "Total Pesanan", val: orders.length, icon: "" },
            { label: "Menunggu", val: orders.filter((o) => o.status === "pending").length, icon: "" },
            { label: "Dalam Proses", val: orders.filter((o) => o.status === "diproses").length, icon: "" },
            { label: "Dikirim / Siap Diambil", val: orders.filter((o) => o.status === "dikirim").length, icon: "" },
            { label: "Selesai", val: orders.filter((o) => o.status === "selesai").length, icon: "" },
          ].map((stat) => (
            <div key={stat.label} style={{ background: "white", borderRadius: 14, padding: 16, border: "1.5px solid rgba(46,125,79,.12)" }}>
              <div style={{ fontSize: 13.5, color: "#4E5B52", marginBottom: 4 }}>{stat.label}</div>
              <div style={{ fontSize: 24.5, fontWeight: 800, color: "#1C3A2B" }}>{stat.val}</div>
            </div>
          ))}
        </div>

        {/* Tabel pesanan */}
        <div className="card-heroic">
          {filtered.length === 0 ? (
            <div style={{ padding: 48, textAlign: "center" }}>
              <div style={{ fontSize: 16.5, color: "#4E5B52" }}>
                {orders.length === 0 ? "Belum ada pesanan" : "Tidak ada pesanan yang cocok"}
              </div>
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ background: "rgba(46,125,79,.05)", borderBottom: "2px solid rgba(46,125,79,.15)" }}>
                    {["Nomor Pesanan", "Pembeli", "Total", "Status", "Resi", "Aksi"].map((h) => (
                      <th key={h} style={{ padding: "12px 14px", textAlign: "left", fontSize: 12.5,
                        fontWeight: 800, color: "#4E5B52", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((order) => {
                    const info = STATUS_OPTIONS.find((s) => s.v === statusNormal(order.status));
                    const warna = info?.warna || "#4E5B52";
                    const sedangUbah = editingOrder === order.id;
                    const detailTerbuka = detailId === order.id;
                    const barang = parseBarang(order.items);
                    const nomorWa = nomorWaInternasional(order.no_wa);
                    return (
                      <Fragment key={order.id}>
                        <tr style={{ borderBottom: "1px solid rgba(46,125,79,.08)" }}>
                          <td style={{ padding: "12px 14px", fontSize: 13.5, fontFamily: "monospace", fontWeight: 700, color: "#2E7D4F" }}>
                            {teks(order.order_id) || "—"}
                            <div style={{ fontSize: 11.5, fontFamily: "inherit", color: "#8a7f76", marginTop: 2 }}>
                              {tanggal(order.created_at)}
                            </div>
                          </td>
                          <td style={{ padding: "12px 14px" }}>
                            <div style={{ fontSize: 14.5, fontWeight: 600, color: "#1C3A2B" }}>
                              {teks(order.nama_pembeli) || "Tanpa nama"}
                            </div>
                            <div style={{ fontSize: 12.5, color: "#8a7f76" }}>{teks(order.no_wa) || "—"}</div>
                          </td>
                          <td style={{ padding: "12px 14px", fontSize: 14.5, fontWeight: 700, color: "#1C3A2B", whiteSpace: "nowrap" }}>
                            {fRp(order.total_bayar)}
                          </td>
                          <td style={{ padding: "12px 14px" }}>
                            {sedangUbah ? (
                              <select value={statusInput || statusNormal(order.status)}
                                aria-label="Status pesanan"
                                onChange={(e) => setStatusInput(e.target.value)}
                                style={{ minHeight: 44, padding: "8px 10px", borderRadius: 8,
                                  border: "1.5px solid rgba(46,125,79,.25)", fontSize: 14.5, fontWeight: 600 }}>
                                {STATUS_OPTIONS.map((s) => (
                                  <option key={s.v} value={s.v}>
                                    {s.v === "dikirim" ? labelStatusPesanan("dikirim", order.metode_kirim) : s.l}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span style={{ display: "inline-block", padding: "6px 12px", borderRadius: 8,
                                background: `${warna}15`, color: warna, fontSize: 13.5, fontWeight: 700,
                                border: `1.5px solid ${warna}40`, whiteSpace: "nowrap" }}>
                                {labelStatus(order)}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "12px 14px" }}>
                            {sedangUbah ? (
                              <input type="text" value={resiInput}
                                aria-label="Nomor resi"
                                onChange={(e) => setResiInput(e.target.value)}
                                placeholder="Isi nomor resi…"
                                style={{ minHeight: 44, padding: "8px 10px", borderRadius: 8,
                                  border: "1.5px solid rgba(46,125,79,.25)", fontSize: 14.5,
                                  width: 150, boxSizing: "border-box" }} />
                            ) : (
                              <span style={{ fontSize: 13.5, fontFamily: "monospace", fontWeight: 600,
                                color: order.no_resi ? "#2E7D4F" : "#8a7f76" }}>
                                {teks(order.no_resi) || "—"}
                              </span>
                            )}
                          </td>
                          <td style={{ padding: "12px 14px" }}>
                            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                              {sedangUbah ? (
                                <>
                                  <button type="button" disabled={menyimpan}
                                    onClick={() => void simpanPesanan(order)}
                                    style={{ ...tombol, background: "#2E7D4F", color: "#fff", border: "none",
                                      cursor: menyimpan ? "wait" : "pointer" }}>
                                    {menyimpan ? "Menyimpan…" : "✓ Simpan"}
                                  </button>
                                  <button type="button" disabled={menyimpan}
                                    onClick={() => { setEditingOrder(null); setResiInput(""); }}
                                    style={{ ...tombol, background: "white", color: "#B8472F",
                                      border: "1.5px solid rgba(184,71,47,.4)" }}>
                                    Batal
                                  </button>
                                </>
                              ) : (
                                <>
                                  <button type="button"
                                    aria-expanded={detailTerbuka}
                                    onClick={() => setDetailId(detailTerbuka ? null : order.id)}
                                    style={{ ...tombol, background: detailTerbuka ? "#1C3A2B" : "rgba(46,125,79,.08)",
                                      color: detailTerbuka ? "#fff" : "#1C3A2B",
                                      border: "1.5px solid rgba(46,125,79,.25)" }}>
                                    {detailTerbuka ? "Tutup" : "Detail"}
                                  </button>
                                  <button type="button"
                                    onClick={() => {
                                      setEditingOrder(order.id);
                                      setResiInput(teks(order.no_resi));
                                      setStatusInput(statusNormal(order.status) || "pending");
                                    }}
                                    style={{ ...tombol, background: "rgba(46,125,79,.08)", color: "#2E7D4F",
                                      border: "1.5px solid rgba(46,125,79,.25)" }}>
                                    Ubah
                                  </button>
                                  <button type="button" onClick={() => kirimWa(order)}
                                    style={{ ...tombol, background: "#2E7D4F", color: "#fff", border: "none" }}>
                                    WhatsApp
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                        {detailTerbuka && (
                          <tr style={{ borderBottom: "1px solid rgba(46,125,79,.12)", background: "rgba(46,125,79,.03)" }}>
                            <td colSpan={6} style={{ padding: "16px 18px" }}>
                              <div style={{ display: "grid", gap: 16,
                                gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
                                <section>
                                  <h2 style={{ fontSize: 13.5, margin: "0 0 8px", color: "#4E5B52",
                                    textTransform: "uppercase", letterSpacing: ".06em" }}>Barang</h2>
                                  {barang.length === 0 ? (
                                    <p style={{ margin: 0, fontSize: 14.5, color: "#4E5B52" }}>
                                      Rincian barang tidak tercatat.
                                    </p>
                                  ) : (
                                    <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "grid", gap: 6 }}>
                                      {barang.map((b, i) => (
                                        <li key={i} style={{ display: "flex", justifyContent: "space-between",
                                          gap: 12, fontSize: 14.5, color: "#1C3A2B" }}>
                                          <span>{b.nama} <strong>×{b.qty}</strong></span>
                                          <span style={{ whiteSpace: "nowrap" }}>
                                            {b.harga == null ? "—" : fRp(b.harga * b.qty)}
                                          </span>
                                        </li>
                                      ))}
                                    </ul>
                                  )}
                                  <dl style={{ margin: "12px 0 0", fontSize: 14.5, color: "#1C3A2B", display: "grid", gap: 4 }}>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                      <dt>Total harga</dt><dd style={{ margin: 0 }}>{fRp(order.total_harga)}</dd>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                                      <dt>Ongkos kirim</dt><dd style={{ margin: 0 }}>{fRp(order.ongkos_kirim)}</dd>
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}>
                                      <dt>Total bayar</dt><dd style={{ margin: 0 }}>{fRp(order.total_bayar)}</dd>
                                    </div>
                                  </dl>
                                </section>
                                <section style={{ fontSize: 14.5, color: "#1C3A2B", lineHeight: 1.65 }}>
                                  <h2 style={{ fontSize: 13.5, margin: "0 0 8px", color: "#4E5B52",
                                    textTransform: "uppercase", letterSpacing: ".06em" }}>Pembeli &amp; Pengiriman</h2>
                                  <div><strong>{teks(order.nama_pembeli) || "Tanpa nama"}</strong></div>
                                  <div>
                                    WhatsApp: {teks(order.no_wa) || "—"}
                                    {nomorWa.length >= 10 && (
                                      <>{" · "}
                                        <a href={`https://wa.me/${nomorWa}`} target="_blank" rel="noreferrer"
                                          style={{ color: "#2E7D4F", fontWeight: 700 }}>Chat pembeli</a>
                                      </>
                                    )}
                                  </div>
                                  <div>Alamat: {teks(order.alamat) || "—"}</div>
                                  {teks(order.desa) && <div>Desa: {teks(order.desa)}</div>}
                                  {teks(order.kecamatan) && <div>Kecamatan: {teks(order.kecamatan)}</div>}
                                  {teks(order.kode_pos) && <div>Kode pos: {teks(order.kode_pos)}</div>}
                                  <div>Catatan: {teks(order.catatan) || "—"}</div>
                                  {teks(order.metode_kirim) && <div>Metode kirim: {teks(order.metode_kirim)}</div>}
                                  {teks(order.metode_bayar) && <div>Metode bayar: {teks(order.metode_bayar)}</div>}
                                  <div>Nomor resi: {teks(order.no_resi) || "—"}</div>
                                  <div>Tanggal pesan: {tanggal(order.created_at)}</div>
                                </section>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {toast && (
        <div role="status" aria-live="polite"
          style={{ position: "fixed", left: 16, right: 16, bottom: 16, zIndex: 60,
            maxWidth: 520, margin: "0 auto", display: "flex", alignItems: "center", gap: 12,
            background: toast.jenis === "sukses" ? "#1C3A2B" : "#8B2020", color: "#fff",
            borderRadius: 14, padding: "10px 10px 10px 18px",
            boxShadow: "0 16px 40px rgba(0,0,0,.25)", fontSize: 14.5, fontWeight: 700 }}>
          <span style={{ flex: 1 }}>{""}{toast.pesan}</span>
          <button type="button" aria-label="Tutup pemberitahuan" onClick={() => setToast(null)}
            style={{ minWidth: 44, minHeight: 44, border: "none", borderRadius: 10,
              background: "rgba(255,255,255,.15)", color: "#fff", fontSize: 16.5, cursor: "pointer" }}>
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
