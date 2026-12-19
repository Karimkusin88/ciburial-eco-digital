"use client";
// Tukar Poin — Pilihan 1 Ubay: satu koin emas besar Simpul Empat
// Pintu jadi pusat hero, tanpa ikon kecil bertumpuk. Alur tetap: tap
// e-KTP, saldo per orang, katalog dari database, stok dipesan,
// permintaan menunggu persetujuan pengurus. 1 poin setara Rp500.
import AnimasiTempelKartu from "@/components/nfc/AnimasiTempelKartu";
import { useState, useEffect, useRef } from "react";
import {
  History, ArrowLeft, Recycle, User, CheckCircle,
  X, Zap, Info,
} from "@/components/ui/IkonTangan";
import {
  BerasKampung, GulaKampung, HadiahKampung,
  KartuEktp, KoinSimpul, MinyakKampung, PaketSembako,
  PulsaKampung, SembakoKampung, TimbanganKampung, UangTunai,
} from "@/components/ui/IkonCiburial";
import { supabase, isSupabaseReady } from "@/lib/supabase";
import { RUPIAH_PER_POIN, fmtRupiah, poinKeRupiah } from "@/lib/poin";

interface Hadiah { id: string; nama: string; kategori: string; poin_dibutuhkan: number; stok: number | null; aktif?: boolean | null; }
interface Saldo { kk_id?: string; total_poin: number; total_setor_kg: number; }

const KAT_MAP: Record<string, { l: string; i: React.ReactNode; warna: string; ink: string }> = {
  uang: { l: "Tarik Tunai", i: <UangTunai size={24.5} />, warna: "#DDEBD2", ink: "#2E6B3E" },
  pulsa: { l: "Pulsa HP", i: <PulsaKampung size={24.5} />, warna: "#DCEEE8", ink: "#17616A" },
  ewallet: { l: "E-Wallet", i: <KartuEktp size={24.5} />, warna: "#E4DEF0", ink: "#554878" },
  sembako: { l: "Sembako", i: <SembakoKampung size={24.5} />, warna: "#F0DCC5", ink: "#85562E" },
  paket: { l: "Paket Sembako", i: <PaketSembako size={24.5} />, warna: "#F7E7BD", ink: "#806018" },
  riwayat: { l: "Riwayat", i: <History size={20.5} />, warna: "#DDE7F2", ink: "#3E6285" },
};
const katInfo = (k: string) =>
  KAT_MAP[k] ?? { l: k, i: <HadiahKampung size={24.5} />, warna: "#E4F2E6", ink: "#1F6B43" };

/* Ikon per hadiah, bukan satu ikon kategori diulang-ulang. */
function ikonHadiah(nama: string, kategori: string, size = 35.5) {
  const n = nama.toLowerCase();
  if (/beras/.test(n)) return <BerasKampung size={size} />;
  if (/gula/.test(n)) return <GulaKampung size={size} />;
  if (/minyak/.test(n)) return <MinyakKampung size={size} />;
  if (/paket/.test(n)) return <PaketSembako size={size} />;
  if (/pulsa/.test(n)) return <PulsaKampung size={size} />;
  if (/tunai|uang|saldo/.test(n)) return <UangTunai size={size} />;
  if (kategori === "sembako") return <SembakoKampung size={size} />;
  return <HadiahKampung size={size} />;
}

/* Angka saldo menghitung naik setelah e-KTP terbaca. */
function useAngkaNaik(target: number, aktif: boolean) {
  const [nilai, setNilai] = useState(0);
  const dariRef = useRef(0);
  useEffect(() => {
    if (!aktif) { setNilai(0); dariRef.current = 0; return; }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setNilai(target); dariRef.current = target; return;
    }
    const dari = dariRef.current;
    const mulai = performance.now();
    const durasi = 900;
    let raf = 0;
    const langkah = (t: number) => {
      const p = Math.min(1, (t - mulai) / durasi);
      const eased = 1 - Math.pow(1 - p, 3);
      const kini = Math.round(dari + (target - dari) * eased);
      setNilai(kini);
      if (p < 1) raf = requestAnimationFrame(langkah);
      else dariRef.current = target;
    };
    raf = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(raf);
  }, [target, aktif]);
  return nilai;
}

export default function TukarPoinPage() {
  const [hadiahList, setHadiahList] = useState<Hadiah[]>([]);
  const [statusKatalog, setStatusKatalog] = useState<"memuat" | "ok" | "gagal">("memuat");
  const [selectedKK, setSelectedKK] = useState<{ nama: string; rt: string; nfc_id: string } | null>(null);
  const [saldo, setSaldo] = useState<Saldo | null>(null);
  const [riwayat, setRiwayat] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ msg: "", type: "success" });
  const [tab, setTab] = useState<string>("uang");
  const [confirm, setConfirm] = useState<Hadiah | null>(null);
  const [scanning, setScanning] = useState(false);
  const [manualNfcId, setManualNfcId] = useState("");
  const nfcRef = useRef<any>(null);

  function showToast(msg: string, type = "success") {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 4000);
  }

  async function fetchHadiah() {
    if (!isSupabaseReady()) { setStatusKatalog("gagal"); return; }
    let r = await supabase.from("katalog_hadiah")
      .select("id, nama, kategori, poin_dibutuhkan, stok, aktif")
      .eq("aktif", true).order("poin_dibutuhkan");
    if (r.error && /aktif/i.test(r.error.message)) {
      r = await supabase.from("katalog_hadiah")
        .select("id, nama, kategori, poin_dibutuhkan, stok")
        .order("poin_dibutuhkan") as typeof r;
    }
    if (r.error) { setStatusKatalog("gagal"); return; }
    const daftar = ((r.data ?? []) as Hadiah[])
      .filter((h) => h.aktif !== false && Number(h.poin_dibutuhkan) > 0);
    setHadiahList(daftar);
    setStatusKatalog("ok");
    setTab((prev) => (prev === "riwayat" || daftar.some((h) => h.kategori === prev)
      ? prev
      : daftar[0]?.kategori ?? "riwayat"));
  }

  async function muatDataKartu(nfcId: string) {
    const res = await fetch("/api/tukar-poin/verifikasi", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ nfc_id: nfcId }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) return null;
    setSaldo({ total_poin: data.saldo_poin || 0, total_setor_kg: data.total_setor_kg || 0 });
    setRiwayat(data.riwayat || []);
    return data;
  }

  useEffect(() => { fetchHadiah(); }, []);

  async function nfcAbsensi(nfcId: string) {
    const id = nfcId.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
    const data = await muatDataKartu(id);
    if (!data) return showToast("Kartu tidak terdaftar!", "error");
    setSelectedKK({ nama: data.nama, rt: data.rt, nfc_id: id });
    showToast(`Halo ${data.nama}! Ini saldo poin kamu sendiri.`);
  }

  async function startNFC() {
    if (!("NDEFReader" in window)) return showToast("Browser tidak support NFC. Gunakan Chrome Android.", "error");
    try {
      const ndef = new (window as any).NDEFReader();
      nfcRef.current = ndef;
      await ndef.scan();
      setScanning(true);
      showToast("NFC siap. Tempelkan e-KTP kamu.");
      ndef.addEventListener("reading", ({ serialNumber }: any) => nfcAbsensi(serialNumber));
    } catch {
      showToast("Gagal aktifkan NFC", "error");
      setScanning(false);
    }
  }

  function stopNFC() {
    try { nfcRef.current?.stop?.(); } catch {}
    setScanning(false);
    showToast("Pemindai NFC dimatikan");
  }

  async function requestTukar(h: Hadiah) {
    if (!selectedKK) return showToast("Tempel e-KTP dulu ya.", "error");
    if (!saldo || saldo.total_poin < h.poin_dibutuhkan) return showToast("Poin tidak cukup!", "error");
    setLoading(true);
    try {
      const res = await fetch("/api/tukar-poin/tukar", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: selectedKK.nfc_id, hadiah_id: h.id }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        showToast(data?.error || "Permintaan belum tercatat, silakan coba lagi.", "error");
        fetchHadiah();
      } else {
        showToast(data.pesan || `Permintaan ${h.nama} terkirim, menunggu persetujuan pengurus.`);
        setSaldo({ total_poin: data.saldo_poin || 0, total_setor_kg: data.total_setor_kg || 0 });
        setRiwayat(data.riwayat || []);
        fetchHadiah();
      }
    } catch {
      showToast("Permintaan belum tercatat, silakan coba lagi.", "error");
    }
    setConfirm(null);
    setLoading(false);
  }

  const kategoriTab = [...new Set(hadiahList.map((h) => h.kategori)), "riwayat"];
  const hadiahTab = hadiahList.filter((h) => h.kategori === tab);
  const saldoPoin = saldo?.total_poin || 0;
  const saldoTampil = useAngkaNaik(saldoPoin, !!selectedKK);

  return (
    <div className="tp-akar">
      <style>{GAYA}</style>

      {toast.msg && (
        <div role="status" className={`tp-toast ${toast.type === "error" ? "tp-toast-gagal" : ""}`}>{toast.msg}</div>
      )}

      {confirm && (
        <div className="tp-modal-latar" role="dialog" aria-modal="true" aria-label="Konfirmasi penukaran">
          <div className="tp-modal">
            <span className="tp-modal-ikon" style={{ background: katInfo(confirm.kategori).warna, color: katInfo(confirm.kategori).ink }}>
              {ikonHadiah(confirm.nama, confirm.kategori, 42)}
            </span>
            <h3>Konfirmasi penukaran</h3>
            <p className="tp-modal-nama">{confirm.nama}</p>
            <div className="tp-modal-hitung">
              <div><span>Saldo kamu</span><b>{saldoPoin.toLocaleString("id-ID")} poin</b><small>setara {fmtRupiah(poinKeRupiah(saldoPoin))}</small></div>
              <div className="tp-modal-kurang"><span>Dipotong</span><b>−{confirm.poin_dibutuhkan.toLocaleString("id-ID")} poin</b><small>setara {fmtRupiah(poinKeRupiah(confirm.poin_dibutuhkan))}</small></div>
              <div><span>Sisa poin</span><b>{Math.max(0, saldoPoin - confirm.poin_dibutuhkan).toLocaleString("id-ID")} poin</b><small>setara {fmtRupiah(poinKeRupiah(Math.max(0, saldoPoin - confirm.poin_dibutuhkan)))}</small></div>
            </div>
            <p className="tp-modal-catatan">
              Poin langsung dipotong dan stok dipesan, tetapi hadiah <strong>belum bisa diambil</strong>.
              Permintaan menunggu persetujuan pengurus bank sampah. Setelah disetujui,
              ambil hadiahnya dengan membawa e-KTP yang sama. Bila ditolak, poin dan stok dikembalikan.
            </p>
            <div className="tp-modal-tombol">
              <button className="tp-batal" onClick={() => setConfirm(null)}><X size={16.5} /> Batal</button>
              <button className="tp-kirim" onClick={() => requestTukar(confirm)} disabled={loading}>
                {loading ? "Mengirim permintaan…" : <><CheckCircle size={18.5} /> Kirim permintaan</>}
              </button>
            </div>
          </div>
        </div>
      )}

      <header className="tp-header">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo-ciburial.svg" alt="" width={33} height={33} />
        <div className="tp-header-nama">
          <div>Tukar Poin</div>
          <small>Karang Taruna Ciburial</small>
        </div>
        <nav>
          <a href="/bank-sampah">Bank Sampah</a>
          <a href="#katalog">Katalog</a>
          <a href="/">Beranda</a>
        </nav>
      </header>

      <section className="tp-hero">
        <div className="tp-hero-in">
          <div>
            <div className="tp-eyebrow tp-naik">Setor · Kumpul poin · Tukar</div>
            <h1 className="tp-naik tp-jeda1">Poinmu bisa jadi <em>kebutuhan rumah.</em></h1>
            <p className="tp-naik tp-jeda2">
              Tempel e-KTP, lihat saldomu, lalu pilih hadiahnya.
              <strong> 1 poin setara {fmtRupiah(RUPIAH_PER_POIN)}</strong>, penukaran mengikuti katalog di bawah.
            </p>
            <div className="tp-mini tp-naik tp-jeda3">
              <span>{statusKatalog === "ok"
                ? `${hadiahList.length} hadiah di katalog sekarang`
                : "Memuat katalog hadiah…"}</span>
            </div>
          </div>

          <div className="tp-hero-sisi tp-naik tp-jeda2">
            <div className="tp-koin-besar" aria-hidden="true">
              <span className="tp-koin-kilau" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo-ciburial.svg" alt="" />
            </div>
          <div className="tp-kartu-saldo" aria-label="Saldo poin">
            <div className="tp-kartu-atas">
              <b>Kartu poin</b>
              <span className="tp-lencana"><i />{selectedKK ? "Kartu terbaca" : "Belum ditempel"}</span>
            </div>
            <div className="tp-saldo-angka">
              <span>{selectedKK ? "Saldo poin kamu" : "Saldo poin"}</span>
              <strong>{selectedKK ? saldoTampil.toLocaleString("id-ID") : "—"}</strong>
              <small>{selectedKK
                ? `setara ${fmtRupiah(poinKeRupiah(saldoPoin))} · milik kamu sendiri`
                : `1 poin setara ${fmtRupiah(RUPIAH_PER_POIN)}`}</small>
            </div>
            <div className="tp-kartu-bawah">
              <div><b>{selectedKK ? `${Number(saldo?.total_setor_kg || 0).toFixed(1)} kg` : "—"}</b><span>sampah disetor</span></div>
              <div><b>{fmtRupiah(RUPIAH_PER_POIN)}</b><span>nilai 1 poin</span></div>
              <div><b>{hadiahList.length || "—"}</b><span>pilihan hadiah</span></div>
            </div>
          </div>
          </div>
        </div>
        <div className="tp-strip" aria-hidden="true">
          <div className="tp-strip-track">
            {[0, 1].map((s) => (
              <div key={s} className="tp-strip-set">
                <span>1 poin setara {fmtRupiah(RUPIAH_PER_POIN)}</span>
                <span>Poin dari setor bank sampah</span>
                <span>Hadiah mengikuti katalog</span>
                <span>Diambil setelah disetujui pengurus</span>
                <span>Saldo per orang, dicek pakai e-KTP</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="tp-isi">
        <section className="tp-panel tp-muncul" aria-label="Tempel e-KTP">
          <div className="tp-tap">
            <span className="tp-label">e-KTP kamu</span>
            <AnimasiTempelKartu scanning={scanning} berhasil={!!selectedKK} label="Tukar Poin" />
            <div className={`tp-status-tap ${scanning ? "tp-status-aktif" : ""}`}>
              {scanning ? "Tempelkan e-KTP ke HP…" : selectedKK ? "Kartu terbaca" : "Tap NFC belum aktif"}
            </div>
            <button className={`tp-tombol-nfc ${scanning ? "tp-tombol-stop" : ""}`} onClick={scanning ? stopNFC : startNFC}>
              {scanning ? "Stop scanning" : "Aktifkan NFC e-KTP"}
            </button>
            <div className="tp-manual">
              <input type="text" placeholder="Atau ketik ID…" value={manualNfcId}
                onChange={(e) => setManualNfcId(e.target.value)} aria-label="ID kartu manual" />
              <button onClick={() => { if (manualNfcId) { nfcAbsensi(manualNfcId); setManualNfcId(""); } }}>Cek</button>
            </div>
          </div>

          <div className="tp-pemilik">
            {selectedKK ? (
              <>
                <div className="tp-nama-pemilik">
                  <span><User size={13.5} /> Nama pemilik kartu</span>
                  <strong>{selectedKK.nama}</strong>
                  <small>RT {selectedKK.rt}</small>
                </div>
                <div className="tp-dua-angka">
                  <div>
                    <span><KoinSimpul size={17.5} /> Saldo poin</span>
                    <strong>{saldoTampil.toLocaleString("id-ID")}</strong>
                    <small>setara {fmtRupiah(poinKeRupiah(saldoPoin))}</small>
                  </div>
                  <div>
                    <span><TimbanganKampung size={17.5} /> Sudah disetor</span>
                    <strong>{Number(saldo?.total_setor_kg || 0).toFixed(1)} <small>kg</small></strong>
                    <small>sampah terdaur</small>
                  </div>
                </div>
              </>
            ) : (
              <div className="tp-kosong-saldo">
                <Info size={30.5} />
                <p>Tempel e-KTP untuk melihat saldo poinmu.</p>
                <small>Belum punya poin? Setor dulu di <a href="/bank-sampah">Bank Sampah</a>.</small>
              </div>
            )}
          </div>
        </section>

        <section id="katalog" className="tp-katalog tp-muncul" aria-label="Katalog hadiah">
          <div className="tp-judul-bagian">
            <h2>Pilih hadiahnya</h2>
            <span>1 poin = {fmtRupiah(RUPIAH_PER_POIN)}</span>
          </div>

          <div className="tp-tab" role="tablist" aria-label="Kategori hadiah"
            style={{ gridTemplateColumns: `repeat(${kategoriTab.length}, minmax(0, 1fr))` }}>
            {kategoriTab.map((key) => {
              const info = katInfo(key);
              return (
                <button key={key} role="tab" aria-selected={tab === key}
                  className={tab === key ? "tp-tab-aktif" : ""} onClick={() => setTab(key)}>
                  <span style={{ background: info.warna, color: info.ink }}>{info.i}</span>
                  <b>{info.l}</b>
                </button>
              );
            })}
          </div>

          {tab !== "riwayat" && (
            hadiahTab.length > 0 ? (
              <div className="tp-grid">
                {hadiahTab.map((h, idx) => {
                  const stokAda = h.stok !== null && h.stok !== undefined && Number(h.stok) > 0;
                  const cukup = Boolean(stokAda && selectedKK && saldoPoin >= h.poin_dibutuhkan);
                  const kurang = Math.max(0, h.poin_dibutuhkan - saldoPoin);
                  const persen = selectedKK
                    ? Math.min(100, Math.round((saldoPoin / h.poin_dibutuhkan) * 100))
                    : 0;
                  const info = katInfo(h.kategori);
                  return (
                    <article key={h.id || h.nama} className={`tp-hadiah ${cukup ? "tp-hadiah-cukup" : ""}`}
                      style={{ animationDelay: `${Math.min(idx, 8) * 55}ms` }}>
                      <div className="tp-hadiah-atas">
                        <span className="tp-hadiah-ikon" style={{ background: info.warna, color: info.ink }}>{ikonHadiah(h.nama, h.kategori)}</span>
                        <span className={`tp-stok ${stokAda ? "" : "tp-stok-habis"}`}>
                          {h.stok === null || h.stok === undefined
                            ? "Stok belum diatur"
                            : stokAda ? `Stok ${h.stok}` : "Stok habis"}
                        </span>
                      </div>
                      <h3>{h.nama}</h3>
                      <div className="tp-harga">
                        <KoinSimpul size={19.5} />
                        <b>{h.poin_dibutuhkan.toLocaleString("id-ID")} poin</b>
                        <span>setara {fmtRupiah(poinKeRupiah(h.poin_dibutuhkan))}</span>
                      </div>
                      {selectedKK && stokAda && (
                        <div className="tp-progres" aria-label={cukup ? "Poin cukup" : `Kurang ${kurang} poin`}>
                          <i style={{ width: `${persen}%` }} />
                          <span>{cukup ? "Poinmu cukup" : `Kurang ${kurang.toLocaleString("id-ID")} poin lagi`}</span>
                        </div>
                      )}
                      <button disabled={!stokAda}
                        onClick={() => {
                          if (!selectedKK) return showToast("Tempel e-KTP dulu ya.", "error");
                          if (cukup) setConfirm(h);
                          else showToast("Poin kamu belum cukup untuk hadiah ini.", "error");
                        }}>
                        {!stokAda ? "Stok habis" : cukup ? <><Zap size={16.5} /> Tukar poin</> : selectedKK ? "Poin kurang" : "Tap kartu dulu"}
                      </button>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div role="status" className="tp-kosong">
                <HadiahKampung size={42.5} />
                <p>
                  {statusKatalog === "memuat"
                    ? "Memuat katalog hadiah dari server…"
                    : statusKatalog === "gagal"
                      ? "Katalog hadiah gagal dimuat dari server. Coba muat ulang halaman ini sebentar lagi."
                      : hadiahList.length === 0
                        ? "Belum ada hadiah yang tersedia. Pengurus belum mengisi katalog hadiah."
                        : "Belum ada hadiah pada kategori ini."}
                </p>
              </div>
            )
          )}

          {tab === "riwayat" && (
            !selectedKK ? (
              <div className="tp-kosong"><Info size={32.5} /><p>Tempel e-KTP dulu ya, untuk melihat riwayat penukaranmu.</p></div>
            ) : riwayat.length === 0 ? (
              <div className="tp-kosong"><History size={32.5} /><p>Belum ada riwayat penukaran.</p></div>
            ) : (
              <>
                <div className="tp-riwayat">
                  {riwayat.map((r) => {
                    const info = katInfo(r.katalog_hadiah?.kategori ?? "");
                    const status = r.status === "pending" ? "Menunggu persetujuan"
                      : r.status === "selesai" ? "Disetujui"
                      : r.status === "ditolak" ? "Ditolak — poin dikembalikan"
                      : r.status;
                    return (
                      <div key={r.id} className="tp-riwayat-baris">
                        <span className="tp-riwayat-ikon" style={{ background: info.warna, color: info.ink }}>{ikonHadiah(r.katalog_hadiah?.nama || r.nama_item_sementara || "", r.katalog_hadiah?.kategori ?? "", 32)}</span>
                        <div>
                          <b>{r.katalog_hadiah?.nama || r.nama_item_sementara || "Hadiah Poin"}</b>
                          <small>
                            <KoinSimpul size={16.5} /> {Number(r.poin_dipakai || 0).toLocaleString("id-ID")} poin
                            {" "}(setara {fmtRupiah(poinKeRupiah(r.poin_dipakai || 0))})
                            {" · "}{new Date(r.tgl_request).toLocaleDateString("id-ID")}
                          </small>
                        </div>
                        <span className={`tp-status tp-status-${r.status}`}>
                          {r.status === "selesai" ? <CheckCircle size={12.5} /> : r.status === "pending" ? <History size={12.5} /> : <Info size={12.5} />}
                          {status}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="tp-catatan">
                  Status <strong>Menunggu persetujuan</strong> berarti permintaanmu sudah tercatat dan stoknya dipesan,
                  tetapi hadiah belum bisa diambil. Setelah status berubah menjadi <strong>Disetujui</strong>,
                  ambil hadiahnya ke pengurus bank sampah dengan membawa e-KTP yang sama.
                  Bila <strong>Ditolak</strong>, poinmu dikembalikan ke saldo.
                </p>
              </>
            )
          )}
        </section>

        <a className="tp-kembali" href="/bank-sampah"><ArrowLeft size={16.5} /> Kembali ke Bank Sampah</a>
      </main>
    </div>
  );
}

const GAYA = `
.tp-akar{min-height:100vh;background:#FAF8F3;color:#1C3A2B;font-family:system-ui,-apple-system,"Segoe UI",sans-serif;padding-bottom:88px}
.tp-akar *{box-sizing:border-box}
.tp-header{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:11px;padding:11px clamp(15px,4vw,28px);background:rgba(250,248,243,.92);backdrop-filter:blur(12px);border-bottom:1px solid rgba(23,61,41,.12)}
.tp-header-nama{line-height:1.1}.tp-header-nama div{font-weight:900;font-size:17.5px}.tp-header-nama small{color:#5B6B5E;font-weight:650}
.tp-header nav{margin-left:auto;display:flex;align-items:center;gap:18px}.tp-header nav a{color:#2D5A40;text-decoration:none;font-size:14px;font-weight:750}
.tp-hero{position:relative;overflow:hidden;background:linear-gradient(118deg,rgba(23,138,76,.94),rgba(14,77,46,.96)),url('/tekstur-terrazzo.jpg');background-size:auto,520px;color:#FFFDF8}
.tp-hero:before{content:"";position:absolute;inset:0;opacity:.16;background-image:radial-gradient(circle at 12% 20%,#fff 0 2px,transparent 2.5px),radial-gradient(circle at 84% 16%,#E4B95C 0 3px,transparent 3.5px),radial-gradient(circle at 70% 82%,#fff 0 2px,transparent 2.5px);background-size:150px 130px,210px 170px,180px 160px}
.tp-hero-in{position:relative;max-width:1060px;margin:0 auto;display:grid;grid-template-columns:minmax(0,1.08fr) minmax(330px,.92fr);gap:clamp(24px,4vw,48px);align-items:center;padding:clamp(28px,5vw,52px) clamp(15px,4vw,28px) 34px}
.tp-eyebrow{color:#FFE09A;font-size:12.5px;font-weight:900;letter-spacing:.14em;text-transform:uppercase;margin-bottom:12px}
.tp-hero h1{font-family:Georgia,"Times New Roman",serif;font-size:calc(clamp(37px,5.7vw,62px) + 0.5px);font-weight:560;line-height:1.02;letter-spacing:-.025em;margin:0 0 16px;max-width:610px}
.tp-hero h1 em{color:#FFE09A}
.tp-hero p{font-size:17px;line-height:1.65;color:#EAF4EC;max-width:540px;margin:0 0 22px}
.tp-mini{display:flex;align-items:center;gap:12px;font-weight:750;font-size:14.5px;color:#FFE09A}
.tp-hero-sisi{position:relative}
.tp-koin-besar{position:relative;z-index:2;width:190px;height:190px;margin:0 auto -58px;border-radius:50%;background:radial-gradient(circle at 32% 28%,#FFE9A8,#E4B95C 55%,#C9973A);border:10px solid #F6DC9A;box-shadow:0 22px 44px rgba(122,84,20,.28),inset 0 0 0 4px #B9822E;display:flex;align-items:center;justify-content:center;overflow:hidden;animation:tp-koin-melayang 5s ease-in-out infinite}
.tp-koin-besar img{width:118px;height:118px;position:relative;z-index:1}
.tp-koin-kilau{position:absolute;top:-20%;bottom:-20%;left:-45%;width:38%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.75),transparent);transform:skewX(-18deg);animation:tp-kilau 1.25s ease .45s 1 both;z-index:2;pointer-events:none}
.tp-kartu-saldo{position:relative;background:rgba(255,253,248,.97);color:#1C3A2B;border-radius:28px;padding:74px 20px 20px;box-shadow:0 24px 55px rgba(4,42,25,.28)}
.tp-kartu-saldo:before{content:"";position:absolute;inset:9px;border:1.5px dashed #D8C9A8;border-radius:21px;pointer-events:none}
.tp-kartu-atas{position:relative;display:flex;justify-content:space-between;align-items:center;gap:12px}
.tp-lencana{display:inline-flex;align-items:center;gap:6px;background:#E8F2DF;color:#2D5A40;font-size:12.5px;font-weight:850;padding:6px 9px;border-radius:99px}
.tp-lencana i{width:7px;height:7px;border-radius:50%;background:#178A4C;animation:tp-denyut 2.2s infinite}
.tp-saldo-angka{margin-top:10px}
.tp-saldo-angka{position:relative;text-align:center}.tp-saldo-angka span{display:block;color:#5B6B5E;font-size:12.5px;font-weight:850;letter-spacing:.1em;text-transform:uppercase}
.tp-saldo-angka strong{display:block;font-family:Georgia,serif;font-size:52.5px;line-height:1.05;color:#173D29}
.tp-saldo-angka small{color:#5B6B5E;font-weight:700}
.tp-kartu-bawah{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:16px}
.tp-kartu-bawah div{background:#FAF8F3;border:1px solid rgba(23,61,41,.12);border-radius:15px;padding:10px 6px;text-align:center}
.tp-kartu-bawah b{display:block;color:#173D29;font-size:16.5px}.tp-kartu-bawah span{font-size:11.5px;color:#5B6B5E;font-weight:700}
.tp-strip{position:relative;overflow:hidden;background:#10281C;color:#FFF7DF}
.tp-strip-track{display:flex;width:max-content;animation:tp-jalan 32s linear infinite}.tp-strip:hover .tp-strip-track{animation-play-state:paused}
.tp-strip-set{display:flex;align-items:center;gap:30px;padding:11px 15px 11px 30px;white-space:nowrap;font-size:14px;font-weight:750}
.tp-strip-set span{display:inline-flex;align-items:center;gap:8px}.tp-strip-set span:before{content:"";width:7px;height:7px;border-radius:50%;background:#E4B95C;flex:0 0 auto}
.tp-isi{max-width:1060px;margin:0 auto;padding:clamp(22px,4vw,36px) clamp(15px,4vw,28px)}
.tp-panel{display:grid;grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);gap:0;background:#fff;border:1px solid rgba(23,61,41,.12);border-radius:28px;overflow:hidden;box-shadow:0 16px 42px rgba(23,61,41,.08)}
.tp-tap{padding:clamp(20px,4vw,30px);display:flex;flex-direction:column;align-items:center;border-right:1px solid rgba(23,61,41,.1);background:radial-gradient(circle at 50% 0,rgba(23,138,76,.09),transparent 62%)}
.tp-label{font-size:11.5px;font-weight:900;color:#2D5A40;letter-spacing:.12em;text-transform:uppercase;margin-bottom:14px}
.tp-status-tap{font-size:13.5px;font-weight:750;color:#5B6B5E;margin:12px 0 16px;text-align:center}.tp-status-aktif{color:#178A4C}
.tp-tombol-nfc{width:100%;min-height:48px;border:0;border-radius:14px;background:linear-gradient(135deg,#178A4C,#2D5A40);color:#fff;font-size:14.5px;font-weight:850;cursor:pointer;box-shadow:0 10px 24px rgba(23,138,76,.25);transition:transform .2s,box-shadow .2s}
.tp-tombol-nfc:hover{transform:translateY(-2px)}.tp-tombol-stop{background:#FBEAE6;color:#B23A2A;box-shadow:none;border:1px solid rgba(178,58,42,.3)}
.tp-manual{display:flex;gap:8px;width:100%;margin-top:14px}
.tp-manual input{flex:1;min-width:0;min-height:44px;padding:10px 12px;border-radius:12px;border:1px solid rgba(23,61,41,.2);background:#FAF8F3;font-size:13.5px;outline:none}
.tp-manual input:focus{border-color:#178A4C;box-shadow:0 0 0 3px rgba(23,138,76,.15)}
.tp-manual button{min-height:44px;padding:10px 18px;border-radius:12px;border:1px solid rgba(23,61,41,.16);background:#E8F2DF;color:#173D29;font-weight:800;cursor:pointer}
.tp-pemilik{padding:clamp(20px,4vw,30px);display:flex;flex-direction:column;justify-content:center}
.tp-nama-pemilik{background:linear-gradient(135deg,rgba(23,138,76,.1),rgba(228,185,92,.12));border:1px solid rgba(23,138,76,.18);border-radius:18px;padding:18px;margin-bottom:14px;animation:tp-naik .45s both}
.tp-nama-pemilik span{display:flex;align-items:center;gap:6px;font-size:11.5px;font-weight:900;letter-spacing:.1em;text-transform:uppercase;color:#2D5A40}
.tp-nama-pemilik strong{display:block;font-size:25.5px;line-height:1.2;margin-top:5px}.tp-nama-pemilik small{color:#5B6B5E;font-weight:700}
.tp-dua-angka{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.tp-dua-angka>div{background:#FAF8F3;border:1px solid rgba(23,61,41,.12);border-radius:18px;padding:16px;animation:tp-naik .45s .08s both}
.tp-dua-angka span{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:900;letter-spacing:.09em;text-transform:uppercase;color:#2D5A40}
.tp-dua-angka strong{display:block;font-size:31.5px;line-height:1.15;color:#178A4C;margin-top:5px}
.tp-dua-angka>div:last-child strong{color:#173D29}.tp-dua-angka small{color:#5B6B5E;font-weight:700}
.tp-kosong-saldo{height:100%;min-height:220px;border:2px dashed rgba(23,138,76,.25);border-radius:20px;background:#FAF8F3;color:#5B6B5E;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center;padding:28px}
.tp-kosong-saldo p{margin:0;font-weight:800;font-size:16.5px}.tp-kosong-saldo a{color:#178A4C;font-weight:850}
.tp-katalog{margin-top:clamp(28px,5vw,44px)}
.tp-judul-bagian{display:flex;align-items:end;justify-content:space-between;gap:16px;margin-bottom:16px}
.tp-judul-bagian h2{font-family:Georgia,serif;font-size:calc(clamp(29px,4.5vw,42px) + 0.5px);font-weight:560;margin:0;color:#173D29}
.tp-judul-bagian span{background:#F7E7BD;color:#806018;border:1px dashed rgba(128,96,24,.45);padding:7px 12px;border-radius:99px;font-size:13.5px;font-weight:900;white-space:nowrap}
.tp-tab{display:grid;gap:8px;background:#fff;border:1px solid rgba(23,61,41,.12);border-radius:20px;padding:8px;box-shadow:0 10px 30px rgba(23,61,41,.06);margin-bottom:18px}
.tp-tab button{min-width:0;min-height:58px;border:0;border-radius:14px;background:transparent;color:#2D5A40;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;cursor:pointer;padding:7px 3px;transition:background .25s,color .25s,transform .25s}
.tp-tab button span{width:30px;height:30px;border-radius:10px;display:grid;place-items:center}
.tp-tab button b{font-size:12.5px;line-height:1.1;text-align:center}
.tp-tab button:hover{transform:translateY(-1px)}
.tp-tab .tp-tab-aktif{background:#173D29;color:#FFFDF8;box-shadow:0 10px 22px rgba(23,61,41,.22)}
.tp-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.tp-hadiah{background:#fff;border:1.5px solid rgba(23,61,41,.1);border-radius:22px;padding:18px;box-shadow:0 8px 24px rgba(23,61,41,.05);display:flex;flex-direction:column;animation:tp-naik .5s both;transition:transform .25s,box-shadow .25s,border-color .25s}
.tp-hadiah:hover{transform:translateY(-4px);box-shadow:0 16px 34px rgba(23,61,41,.11)}
.tp-hadiah-cukup{border-color:rgba(23,138,76,.38)}
.tp-hadiah-atas{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:14px}
.tp-hadiah-ikon{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;animation:tp-melayang 5s ease-in-out infinite}
.tp-stok{background:#E8F2DF;color:#2D5A40;border-radius:99px;padding:6px 10px;font-size:12px;font-weight:850;white-space:nowrap}
.tp-stok-habis{background:#FBEAE6;color:#B23A2A}
.tp-hadiah h3{font-size:17.5px;line-height:1.35;margin:0 0 10px;color:#173D29}
.tp-harga{display:flex;align-items:center;flex-wrap:wrap;gap:6px;color:#806018;font-size:13.5px;margin-bottom:14px}
.tp-harga b{color:#173D29;font-size:15.5px}
.tp-progres{position:relative;height:24px;background:#EEF3EA;border-radius:99px;overflow:hidden;margin-bottom:14px}
.tp-progres i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#178A4C,#E4B95C);border-radius:99px;transition:width .6s cubic-bezier(.2,.8,.2,1)}
.tp-progres span{position:relative;display:grid;place-items:center;height:100%;font-size:12px;font-weight:900;color:#173D29;text-shadow:0 1px 0 rgba(255,255,255,.55)}
.tp-hadiah>button{margin-top:auto;width:100%;min-height:48px;border:0;border-radius:14px;background:#F1EDE3;color:#8A958C;font-size:14px;font-weight:900;cursor:not-allowed;display:flex;align-items:center;justify-content:center;gap:8px;transition:transform .2s,box-shadow .2s}
.tp-hadiah-cukup>button{background:linear-gradient(135deg,#178A4C,#2D5A40);color:#fff;cursor:pointer;box-shadow:0 10px 24px rgba(23,138,76,.25)}
.tp-hadiah-cukup>button:hover{transform:translateY(-2px)}
.tp-kosong{background:#fff;border:1.5px dashed rgba(23,138,76,.28);border-radius:24px;color:#5B6B5E;text-align:center;padding:clamp(34px,6vw,58px) 22px;display:flex;flex-direction:column;align-items:center;gap:12px;font-weight:750;line-height:1.6}
.tp-kosong p{margin:0;max-width:520px}
.tp-riwayat{background:#fff;border:1px solid rgba(23,61,41,.12);border-radius:24px;overflow:hidden;box-shadow:0 12px 34px rgba(23,61,41,.06)}
.tp-riwayat-baris{display:flex;align-items:center;gap:14px;padding:16px 18px;border-bottom:1px solid rgba(23,61,41,.08);animation:tp-naik .45s both}
.tp-riwayat-baris:last-child{border-bottom:0}
.tp-riwayat-ikon{flex:0 0 auto;width:46px;height:46px;border-radius:14px;display:grid;place-items:center}
.tp-riwayat-baris>div{flex:1;min-width:0}.tp-riwayat-baris b{display:block;color:#173D29}
.tp-riwayat-baris small{display:flex;align-items:center;flex-wrap:wrap;gap:4px;color:#5B6B5E;font-weight:650;margin-top:3px}
.tp-status{display:inline-flex;align-items:center;gap:6px;border-radius:99px;padding:7px 11px;font-size:12px;font-weight:900;white-space:nowrap;background:#EEF3EA;color:#2D5A40}
.tp-status-pending{background:#FBF0D2;color:#806018}.tp-status-selesai{background:#DDEBD2;color:#2E6B3E}.tp-status-ditolak{background:#FBEAE6;color:#B23A2A}
.tp-catatan{color:#2D5A40;line-height:1.65;font-size:14px;margin:16px 2px 0}
.tp-kembali{display:inline-flex;align-items:center;gap:8px;margin-top:28px;color:#2D5A40;text-decoration:none;font-weight:850}
.tp-toast{position:fixed;top:18px;left:50%;transform:translateX(-50%);z-index:999;max-width:calc(100vw - 28px);background:#173D29;color:#fff;padding:14px 22px;border-radius:99px;font-size:14.5px;font-weight:800;text-align:center;box-shadow:0 14px 38px rgba(0,0,0,.22);animation:tp-toast .35s both}
.tp-toast-gagal{background:#8B2020}
.tp-modal-latar{position:fixed;inset:0;z-index:100;background:rgba(16,40,28,.62);backdrop-filter:blur(8px);display:flex;align-items:center;justify-content:center;padding:18px}
.tp-modal{width:100%;max-width:460px;background:#FFFDF8;border-radius:28px;padding:28px 24px;text-align:center;box-shadow:0 28px 70px rgba(4,42,25,.32);animation:tp-modal .38s cubic-bezier(.2,1.25,.35,1) both;max-height:calc(100vh - 36px);overflow:auto}
.tp-modal-ikon{width:64px;height:64px;border-radius:20px;display:grid;place-items:center;margin:0 auto 14px;animation:tp-melayang 4s ease-in-out infinite}
.tp-modal h3{font-family:Georgia,serif;font-size:27.5px;font-weight:560;margin:0 0 6px;color:#173D29}
.tp-modal-nama{font-weight:850;color:#2D5A40;margin:0 0 18px}
.tp-modal-hitung{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:16px}
.tp-modal-hitung>div{background:#FAF8F3;border:1px solid rgba(23,61,41,.12);border-radius:16px;padding:12px 6px}
.tp-modal-hitung span{display:block;font-size:11px;font-weight:900;letter-spacing:.07em;text-transform:uppercase;color:#5B6B5E}
.tp-modal-hitung b{display:block;font-size:16.5px;color:#173D29;margin:4px 0 2px}
.tp-modal-hitung small{color:#5B6B5E;font-weight:700;font-size:11.5px}
.tp-modal-hitung .tp-modal-kurang{background:#FBF0D2;border-color:rgba(128,96,24,.25)}
.tp-modal-catatan{color:#2D5A40;font-size:14px;line-height:1.65;margin:0 0 22px}
.tp-modal-tombol{display:flex;gap:10px}
.tp-modal-tombol button{min-height:52px;border-radius:15px;font-size:14.5px;font-weight:900;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}
.tp-batal{flex:1;background:transparent;border:1.5px solid rgba(23,61,41,.2);color:#173D29}
.tp-kirim{flex:2;border:0;background:linear-gradient(135deg,#178A4C,#2D5A40);color:#fff;box-shadow:0 12px 26px rgba(23,138,76,.28)}
.tp-kirim:disabled{opacity:.65;cursor:wait}
.tp-naik{animation:tp-naik .65s both}.tp-jeda1{animation-delay:.08s}.tp-jeda2{animation-delay:.16s}.tp-jeda3{animation-delay:.24s}
.tp-muncul{animation:tp-naik .6s both}
@keyframes tp-naik{from{opacity:0;transform:translateY(22px)}to{opacity:1;transform:none}}
@keyframes tp-melayang{0%,100%{transform:translateY(0) rotate(-1deg)}50%{transform:translateY(-5px) rotate(1.5deg)}}
@keyframes tp-koin-melayang{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-8px) rotate(2deg)}}
@keyframes tp-kilau{from{left:-45%}to{left:115%}}
@keyframes tp-denyut{70%{box-shadow:0 0 0 7px rgba(23,138,76,0)}100%{box-shadow:0 0 0 0 rgba(23,138,76,0)}}
@keyframes tp-jalan{to{transform:translateX(-50%)}}
@keyframes tp-toast{from{opacity:0;transform:translate(-50%,-14px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes tp-modal{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}
@media(max-width:820px){
 .tp-hero-in{grid-template-columns:1fr}.tp-kartu-saldo{max-width:560px}.tp-panel{grid-template-columns:1fr}
 .tp-tap{border-right:0;border-bottom:1px solid rgba(23,61,41,.1)}
 .tp-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:560px){
 .tp-header nav a:not(:last-child){display:none}
 .tp-hero-in{padding-top:26px}.tp-hero h1{font-size:39.5px}.tp-hero p{font-size:16px}
 .tp-kartu-saldo{padding:74px 16px 16px;border-radius:24px}.tp-koin-besar{width:190px;height:190px}.tp-saldo-angka strong{font-size:44.5px}
 .tp-kartu-bawah b{font-size:14.5px}.tp-kartu-bawah span{font-size:10.5px}
 .tp-grid{grid-template-columns:1fr 1fr;gap:10px}.tp-hadiah{padding:14px;border-radius:19px}
 .tp-hadiah-ikon{width:44px;height:44px;border-radius:14px}.tp-hadiah h3{font-size:15.5px}
 .tp-stok{font-size:11px;padding:5px 8px}.tp-harga{font-size:12.5px}.tp-harga b{font-size:14px}
 .tp-tab{gap:5px;padding:6px;border-radius:17px}.tp-tab button{min-height:54px;border-radius:12px}
 .tp-tab button span{width:27px;height:27px}.tp-tab button b{font-size:11px}
 .tp-dua-angka strong{font-size:26.5px}
 .tp-riwayat-baris{align-items:flex-start;flex-wrap:wrap}.tp-status{margin-left:60px}
 .tp-modal-hitung b{font-size:14px}.tp-modal-tombol{flex-direction:column-reverse}
 .tp-modal-tombol button{width:100%}
}
@media(max-width:380px){.tp-grid{grid-template-columns:1fr}.tp-dua-angka{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){
 .tp-akar *, .tp-akar *:before, .tp-akar *:after{animation:none!important;transition:none!important}
}
`;
