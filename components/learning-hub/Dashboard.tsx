"use client";
import { useEffect, useMemo, useState } from "react";
import { urlAman } from "@/lib/url-aman";
import { useBahasa, t as teks, type Bahasa } from "@/lib/bahasa";
import {
  BookOpen, PlaySquare, FileText, Bot, Search, CheckCircle, Inbox,
} from "@/components/ui/IkonTangan";
import { supabase, isSupabaseReady } from "@/lib/supabase";
import { TEMPLAT_SURAT } from "./templatSurat";
import {
  AKTIVITAS_LEARNING,
  PLAFON_POIN_LEARNING_HARIAN,
  POIN_LEARNING_PER_SESI,
  type AktivitasLearning,
} from "@/lib/ecoReward";

interface User {
  id: string;
  nama: string;
  kk_id: string;
  saldo_poin: number;
  nfc_id?: string;
  tipe: "warga" | "external";
}

interface Buku {
  id: string;
  judul: string;
  penulis?: string;
  kategori?: string;
  jenis_buku?: string;
  file_url?: string;
  foto_sampul?: string | null;
  sumber?: string;
}

interface Video {
  id: string;
  judul: string;
  url: string;
  kategori?: string;
  sumber?: string;
  durasi?: string;
}

interface Dokumen {
  id: string;
  judul: string;
  url: string;
  tipe?: string;
  ukuran?: string;
}

type Tab = "awal" | "buku" | "video" | "surat" | "asisten" | "hasil";

const RAK = ["Buku Anak", "SD/MI", "SMP/MTs", "SMA/SMK", "Bacaan Umum"];
const KANAL = ["Kok Bisa?", "Hujan Tanda Tanya"];

function namaRak(bahasa: Bahasa, rak: string) {
  if (rak === "Buku Anak") return teks(bahasa, rak, "Children's Books");
  if (rak === "Bacaan Umum") return teks(bahasa, rak, "General Reading");
  return rak;
}

function getYtId(url: string) {
  if (!url) return null;
  const match = url.match(/^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/);
  return match && match[2].length === 11 ? match[2] : null;
}

export function Dashboard({
  user,
  onLogout,
  showToast,
}: {
  user: User;
  onLogout: () => void;
  showToast: (m: string, ok?: boolean) => void;
}) {
  const [bahasa] = useBahasa();
  const [tab, setTab] = useState<Tab>("awal");
  const [books, setBooks] = useState<Buku[]>([]);
  const [videos, setVideos] = useState<Video[]>([]);
  const [docs, setDocs] = useState<Dokumen[]>([]);
  const [memuat, setMemuat] = useState(true);
  const [gagalMuat, setGagalMuat] = useState(false);
  const [poinUser, setPoinUser] = useState(user.saldo_poin || 0);
  const [searchQuery, setSearchQuery] = useState("");
  const [rakAktif, setRakAktif] = useState("Semua");
  const [kanalAktif, setKanalAktif] = useState("Semua");
  const [jumlahRak, setJumlahRak] = useState<Record<string, number>>({});
  const [suratTerbuka, setSuratTerbuka] = useState<string | null>(null);
  const [sesiSelesai, setSesiSelesai] = useState<Set<string>>(new Set());
  const [sesiMengirim, setSesiMengirim] = useState<string | null>(null);

  useEffect(() => {
    let batal = false;
    fetch("/api/learning-hub/konten")
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        if (batal) return;
        if (Array.isArray(d.ebook)) setBooks(d.ebook);
        if (Array.isArray(d.video)) setVideos(d.video);
        setGagalMuat(false);
      })
      .catch(() => {
        if (!batal) setGagalMuat(true);
      })
      .finally(() => {
        if (!batal) setMemuat(false);
      });

    if (isSupabaseReady()) {
      supabase
        .from("dokumen_hub")
        .select("*")
        .order("created_at", { ascending: false })
        .then(({ data }) => {
          if (!batal && data) setDocs(data as Dokumen[]);
        });
    }
    return () => {
      batal = true;
    };
  }, []);

  useEffect(() => {
    const elemen = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".lh-sec-head, .lh-book, .lh-video, .lh-surat-baris, .lh-note",
      ),
    ).filter((item) => !item.classList.contains("terlihat"));

    if (!elemen.length) return;
    if (
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      !("IntersectionObserver" in window)
    ) {
      elemen.forEach((item) => item.classList.add("terlihat"));
      return;
    }

    elemen.forEach((item, indeks) => {
      item.classList.add("lh-reveal");
      item.style.setProperty("--lh-delay", `${Math.min((indeks % 6) * 45, 225)}ms`);
    });

    const pengamat = new IntersectionObserver(
      (entri) => {
        entri.forEach((item) => {
          if (!item.isIntersecting) return;
          item.target.classList.add("terlihat");
          pengamat.unobserve(item.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );

    elemen.forEach((item) => pengamat.observe(item));
    return () => pengamat.disconnect();
  }, [tab, memuat, books.length, videos.length, searchQuery, rakAktif, kanalAktif, jumlahRak]);

  const eBooks = useMemo(
    () => books.filter((b) => !b.jenis_buku || b.jenis_buku === "ebook"),
    [books],
  );
  const bukuAnak = useMemo(
    () => eBooks.filter((b) => b.kategori === "Buku Anak"),
    [eBooks],
  );
  const sampulKipas = useMemo(() => {
    const pilihan = ["Gelembung Gupita", "Pulang", "Istana Rapuh Bawah Laut"]
      .map((judul) => eBooks.find((b) => b.judul === judul && b.foto_sampul))
      .filter(Boolean) as Buku[];
    if (pilihan.length === 3) return pilihan;
    return [...pilihan, ...bukuAnak.filter((b) => b.foto_sampul && !pilihan.includes(b))].slice(0, 3);
  }, [bukuAnak, eBooks]);

  const kata = searchQuery.trim().toLowerCase();
  const bukuHasil = useMemo(
    () =>
      eBooks.filter((b) =>
        `${b.judul} ${b.penulis || ""} ${b.kategori || ""} ${b.sumber || ""}`
          .toLowerCase()
          .includes(kata),
      ),
    [eBooks, kata],
  );
  const videoHasil = useMemo(
    () =>
      videos.filter((v) =>
        `${v.judul} ${v.kategori || ""} ${v.sumber || ""}`.toLowerCase().includes(kata),
      ),
    [videos, kata],
  );

  function pindahTab(berikut: Tab) {
    if (berikut !== "hasil") setSearchQuery("");
    setTab(berikut);
    window.requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  }

  function cariGlobal(e?: React.FormEvent) {
    e?.preventDefault();
    if (!searchQuery.trim()) return;
    pindahTab("hasil");
  }

  function bukaRak(rak: string) {
    setRakAktif(rak);
    setSearchQuery("");
    pindahTab("buku");
  }

  async function selesaikanSesi(aktivitas: AktivitasLearning) {
    if (user.tipe !== "warga" || !user.nfc_id) {
      showToast(
        teks(
          bahasa,
          "Poin sesi hanya untuk warga berkartu. Masuk dengan e-KTP untuk mengumpulkan poin.",
          "Session points are only for residents with a card. Sign in with an e-KTP to collect points.",
        ),
        false,
      );
      return;
    }
    if (sesiMengirim) return;
    setSesiMengirim(aktivitas);
    try {
      const res = await fetch("/api/learning-hub/sesi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nfc_id: user.nfc_id, aktivitas }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        showToast(
          data.error ||
            teks(bahasa, "Sesi belum tercatat. Coba lagi sebentar.", "The session has not been recorded yet. Please try again in a moment."),
          false,
        );
        return;
      }
      setSesiSelesai((prev) => new Set(prev).add(aktivitas));
      if (data.poin > 0) {
        setPoinUser((prev) => (typeof data.saldo_poin === "number" ? data.saldo_poin : prev + data.poin));
      }
      showToast(
        data.pesan ||
          (data.poin > 0
            ? `+${data.poin} ${teks(bahasa, "poin", "points")}.`
            : teks(bahasa, "Sesi tercatat.", "Session recorded.")),
      );
    } catch {
      showToast(
        teks(
          bahasa,
          "Gagal menghubungi server. Sesi belum tercatat, coba lagi.",
          "Failed to reach the server. The session has not been recorded yet, please try again.",
        ),
        false,
      );
    } finally {
      setSesiMengirim(null);
    }
  }

  const tombolSelesai = (aktivitas: AktivitasLearning) => {
    if (user.tipe !== "warga") return null;
    const selesai = sesiSelesai.has(aktivitas);
    const mengirim = sesiMengirim === aktivitas;
    return (
      <div className="lh-session">
        <div style={{ flex: "1 1 240px", fontSize: 13.5, color: "var(--warna-teks-lembut)", lineHeight: 1.6 }}>
          {teks(bahasa, "Sudah selesai belajar di", "Finished learning in")} {AKTIVITAS_LEARNING[aktivitas]}?{" "}
          {teks(bahasa, "Selesaikan sesinya untuk mencatat", "Complete the session to record")}{" "}
          <strong style={{ color: "var(--warna-teks)" }}>
            +{POIN_LEARNING_PER_SESI} {teks(bahasa, "poin", "points")}
          </strong>{" "}
          {teks(bahasa, "ke saldo kamu.", "to your balance.")}{" "}
          {teks(
            bahasa,
            `Sekali per aktivitas per hari, maksimal ${PLAFON_POIN_LEARNING_HARIAN} poin Ruang Belajar per hari.`,
            `Once per activity per day, up to ${PLAFON_POIN_LEARNING_HARIAN} Learning Space points per day.`,
          )}
        </div>
        <button
          type="button"
          className="lh-btn lh-primary-btn"
          disabled={selesai || mengirim}
          onClick={() => selesaikanSesi(aktivitas)}
          style={{
            background: selesai ? "var(--warna-permukaan)" : undefined,
            color: selesai ? "var(--warna-sukses)" : undefined,
            cursor: selesai || mengirim ? "default" : "pointer",
            display: "flex",
            alignItems: "center",
            gap: 8,
          }}
        >
          <CheckCircle size={16.5} />
          {selesai
            ? teks(bahasa, "Sesi selesai", "Session completed")
            : mengirim
              ? teks(bahasa, "Mencatat…", "Recording…")
              : teks(bahasa, "Selesaikan sesi", "Complete session")}
        </button>
      </div>
    );
  };

  const kosong = (pesan: string) => (
    <div className="lh-empty">
      <Inbox size={40.5} style={{ opacity: 0.35 }} />
      <span>{pesan}</span>
    </div>
  );

  const skeletonBuku = (jumlah = 6) => (
    <div className="lh-shelf" aria-label={teks(bahasa, "Memuat buku", "Loading books")}>
      {Array.from({ length: jumlah }).map((_, i) => (
        <div key={i} aria-hidden="true">
          <div className="lh-skeleton lh-skeleton-cover" />
          <div className="lh-skeleton lh-skeleton-line" />
          <div className="lh-skeleton lh-skeleton-line pendek" />
        </div>
      ))}
    </div>
  );

  const kartuBuku = (b: Buku, tampilKategori = false) => {
    const href = urlAman(b.file_url || "") || "#";
    const meta = [b.penulis, tampilKategori && b.kategori ? namaRak(bahasa, b.kategori) : ""]
      .filter(Boolean)
      .join(" · ");
    return (
      <a
        key={b.id}
        className="lh-book"
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${teks(bahasa, "Baca", "Read")} ${b.judul}`}
      >
        {b.foto_sampul ? (
          <img
            className="lh-book-cover"
            src={b.foto_sampul}
            alt={`${teks(bahasa, "Sampul buku", "Book cover")} ${b.judul}`}
            loading="lazy"
          />
        ) : (
          <div className="lh-book-cover-kosong" aria-hidden="true">
            <small>{b.kategori ? namaRak(bahasa, b.kategori) : teks(bahasa, "Buku Digital", "Digital Book")}</small>
            <strong>{b.judul}</strong>
          </div>
        )}
        <h3>{b.judul}</h3>
        {meta && <span>{meta}</span>}
      </a>
    );
  };

  const kartuVideo = (v: Video) => {
    const ytId = getYtId(v.url);
    const thumbUrl = ytId ? `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` : null;
    return (
      <a
        key={v.id}
        className="lh-video"
        href={urlAman(v.url) || "#"}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${teks(bahasa, "Tonton", "Watch")} ${v.judul}`}
      >
        <div className="lh-thumb">
          {thumbUrl ? (
            <img src={thumbUrl} alt={`${teks(bahasa, "Thumbnail video", "Video thumbnail")} ${v.judul}`} loading="lazy" />
          ) : (
            <div style={{ aspectRatio: "16/9", display: "grid", placeItems: "center", color: "var(--warna-utama-sedang)" }}>
              <PlaySquare size={44.5} />
            </div>
          )}
          <div className="lh-play" aria-hidden="true">
            <span>
              <svg width="18.5" height="18.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
            </span>
          </div>
          {v.durasi && (
            <div
              style={{
                position: "absolute",
                bottom: 8,
                right: 8,
                background: "var(--warna-pekat)",
                color: "var(--warna-latar)",
                fontSize: 11.5,
                fontWeight: 650,
                padding: "3px 6px",
                borderRadius: 4,
              }}
            >
              {v.durasi}
            </div>
          )}
        </div>
        <h3>{v.judul}</h3>
        <span>{v.kategori || v.sumber || teks(bahasa, "Video Pembelajaran", "Learning Video")}</span>
      </a>
    );
  };

  const kotakCari = (placeholder: string) => (
    <div className="lh-search-box">
      <span className="lh-search-ikon" aria-hidden="true">
        <Search size={18.5} />
      </span>
      <input
        type="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </div>
  );

  function renderAwal() {
    const jumlahBuku = eBooks.length || 300;
    const jumlahVideo = videos.length || 30;
    return (
      <>
        <section className="lh-hero">
          <div>
            <h1>
              {bahasa === "en" ? (
                <>
                  What would you
                  <br />
                  <em>like to read today?</em>
                </>
              ) : (
                <>
                  Mau baca apa
                  <br />
                  <em>hari ini?</em>
                </>
              )}
            </h1>
            <p>
              {teks(
                bahasa,
                `${jumlahBuku} buku SIBI Kemendikdasmen, ${jumlahVideo} video Kok Bisa? dan Hujan Tanda Tanya, plus contoh surat buat warga. Tinggal pilih, langsung buka.`,
                `${jumlahBuku} SIBI books from the Ministry of Education, ${jumlahVideo} videos from Kok Bisa? and Hujan Tanda Tanya, plus sample letters for residents. Just choose and open.`,
              )}
            </p>
            <form className="lh-search-hero" onSubmit={cariGlobal}>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={teks(bahasa, "Cari judul buku atau video…", "Search book or video titles…")}
                aria-label={teks(bahasa, "Cari judul buku atau video", "Search book or video titles")}
              />
              <button type="submit">{teks(bahasa, "Cari", "Search")}</button>
            </form>
            <div className="lh-chips" aria-label={teks(bahasa, "Rak buku", "Book shelves")}>
              {RAK.map((rak) => (
                <button key={rak} type="button" className="lh-chip" onClick={() => bukaRak(rak)}>
                  {namaRak(bahasa, rak)}
                </button>
              ))}
            </div>
          </div>
          <div className="lh-fan" aria-hidden={sampulKipas.length === 0}>
            {memuat ? (
              <div className="lh-fan-kosong">{teks(bahasa, "Mengambil sampul buku…", "Loading book covers…")}</div>
            ) : sampulKipas.length ? (
              sampulKipas.map((b) => (
                <img key={b.id} src={b.foto_sampul || ""} alt="" loading="eager" />
              ))
            ) : (
              <div className="lh-fan-kosong">
                {teks(
                  bahasa,
                  "Sampul buku belum bisa dimuat. Contoh surat tetap bisa dibuka.",
                  "Book covers could not be loaded yet. The sample letters are still available.",
                )}
              </div>
            )}
          </div>
        </section>

        <section className="lh-section" aria-labelledby="rak-anak">
          <div className="lh-sec-head">
            <h2 id="rak-anak">{teks(bahasa, "Rak anak", "Children's shelf")}</h2>
            <p>
              {teks(
                bahasa,
                "Cerita bergambar buat dibaca sendiri atau bareng orang tua",
                "Picture stories to read alone or with parents",
              )}
            </p>
            <button type="button" className="lh-sec-link" onClick={() => bukaRak("Buku Anak")}>
              {teks(bahasa, `Lihat ${bukuAnak.length || 60} buku`, `See ${bukuAnak.length || 60} books`)} →
            </button>
          </div>
          {memuat ? (
            skeletonBuku()
          ) : bukuAnak.length ? (
            <>
              <div className="lh-shelf">{bukuAnak.slice(0, 12).map((b) => kartuBuku(b, true))}</div>
              <div className="lh-plank" aria-hidden="true" />
            </>
          ) : (
            kosong(
              gagalMuat
                ? teks(bahasa, "Buku belum bisa dimuat. Coba muat ulang halaman sebentar lagi.", "Books could not be loaded yet. Please reload the page in a moment.")
                : teks(bahasa, "Rak anak belum tersedia.", "The children's shelf is not available yet."),
            )
          )}
        </section>

        <div className="lh-cols">
          <section className="lh-section" aria-labelledby="nonton-sebentar">
            <div className="lh-sec-head">
              <h2 id="nonton-sebentar">{teks(bahasa, "Nonton sebentar", "Watch for a while")}</h2>
              <button type="button" className="lh-sec-link" onClick={() => pindahTab("video")}>
                {jumlahVideo} {teks(bahasa, "video", "videos")} →
              </button>
            </div>
            {memuat ? (
              <div className="lh-vids" aria-label={teks(bahasa, "Memuat video", "Loading videos")}>
                {[0, 1].map((i) => (
                  <div key={i} aria-hidden="true">
                    <div className="lh-skeleton lh-skeleton-video" />
                    <div className="lh-skeleton lh-skeleton-line" />
                    <div className="lh-skeleton lh-skeleton-line pendek" />
                  </div>
                ))}
              </div>
            ) : videos.length ? (
              <div className="lh-vids">{videos.slice(0, 2).map(kartuVideo)}</div>
            ) : (
              kosong(teks(bahasa, "Video belum tersedia.", "Videos are not available yet."))
            )}
          </section>

          <section className="lh-section" aria-labelledby="surat-warga">
            <div className="lh-sec-head">
              <h2 id="surat-warga">{teks(bahasa, "Surat warga", "Resident letters")}</h2>
              <button type="button" className="lh-sec-link" onClick={() => pindahTab("surat")}>
                {TEMPLAT_SURAT.length} {teks(bahasa, "contoh", "samples")} →
              </button>
            </div>
            <div className="lh-surat-list">
              {TEMPLAT_SURAT.filter((t) => ["domisili", "pengantar-rt-rw", "keterangan-usaha", "proposal-kegiatan"].includes(t.id)).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="lh-surat-baris"
                  onClick={() => {
                    setSuratTerbuka(t.id);
                    pindahTab("surat");
                  }}
                >
                  <span>{t.judul}</span>
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="lh-note">
          <div>
            <b>{teks(bahasa, "Bingung mulai dari mana?", "Not sure where to start?")}</b>
            <p>
              {teks(
                bahasa,
                "Tanya Asisten Ciburial. Sebut umur anak atau topiknya, nanti diarahkan ke buku dan video yang pas.",
                "Ask the Ciburial Assistant. Mention a child's age or a topic, and it will point you to suitable books and videos.",
              )}
            </p>
          </div>
          <a href={bahasa === "en" ? "/ai?lang=en" : "/ai"}>
            {teks(bahasa, "Tanya asisten", "Ask the assistant")}
          </a>
        </div>
      </>
    );
  }

  function renderBuku() {
    const rakTampil = rakAktif === "Semua" ? RAK : [rakAktif];
    return (
      <div className="lh-view">
        <div className="lh-view-head">
          <div>
            <h1 className="lh-page-title">{teks(bahasa, "Buku", "Books")}</h1>
            <p>
              {teks(
                bahasa,
                "Buku SIBI Kemendikdasmen, gratis dan terbuka untuk umum. Ketuk sampulnya untuk membaca.",
                "Free SIBI books from the Ministry of Education, open to everyone. Tap a cover to read.",
              )}
            </p>
          </div>
        </div>
        <div className="lh-toolbar">
          {kotakCari(teks(bahasa, "Cari judul, jenjang, atau rak…", "Search by title, level, or shelf…"))}
          <div className="lh-filter-chips" aria-label={teks(bahasa, "Pilih rak", "Choose a shelf")}>
            {["Semua", ...RAK].map((rak) => (
              <button
                key={rak}
                type="button"
                className={`lh-chip gelap ${rakAktif === rak ? "aktif" : ""}`}
                onClick={() => setRakAktif(rak)}
                aria-pressed={rakAktif === rak}
              >
                {rak === "Semua" ? teks(bahasa, "Semua rak", "All shelves") : namaRak(bahasa, rak)}
              </button>
            ))}
          </div>
        </div>

        {memuat ? (
          <div className="lh-book-grid" aria-label={teks(bahasa, "Memuat buku", "Loading books")}>
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} aria-hidden="true">
                <div className="lh-skeleton lh-skeleton-cover" />
                <div className="lh-skeleton lh-skeleton-line" />
                <div className="lh-skeleton lh-skeleton-line pendek" />
              </div>
            ))}
          </div>
        ) : kata ? (
          bukuHasil.length ? (
            <>
              <p style={{ color: "var(--warna-teks-samar)", fontSize: 14.5 }}>
                {bukuHasil.length} {teks(bahasa, "buku ditemukan", "books found")}
              </p>
              <div className="lh-book-grid">{bukuHasil.map((b) => kartuBuku(b, true))}</div>
            </>
          ) : (
            kosong(teks(bahasa, "Buku tidak ditemukan. Coba kata lain.", "No books found. Try another word."))
          )
        ) : (
          rakTampil.map((rak) => {
            const isi = eBooks.filter((b) => b.kategori === rak);
            if (!isi.length) return null;
            const batas = jumlahRak[rak] || 12;
            const tampil = isi.slice(0, batas);
            return (
              <section key={rak} className="lh-rak-blok" aria-label={namaRak(bahasa, rak)}>
                <div className="lh-rak-head">
                  <h3>{namaRak(bahasa, rak)}</h3>
                  <span>
                    {isi.length} {teks(bahasa, "buku", "books")}
                  </span>
                  {batas < isi.length && (
                    <button
                      type="button"
                      className="lh-sec-link"
                      onClick={() => setJumlahRak((prev) => ({ ...prev, [rak]: isi.length }))}
                    >
                      {teks(bahasa, `Lihat semua (${isi.length})`, `See all (${isi.length})`)} →
                    </button>
                  )}
                </div>
                {batas <= 12 ? (
                  <>
                    <div className="lh-shelf">{tampil.map((b) => kartuBuku(b))}</div>
                    <div className="lh-plank" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <div className="lh-book-grid">{tampil.map((b) => kartuBuku(b))}</div>
                    <div className="lh-more">
                      <button
                        type="button"
                        onClick={() => setJumlahRak((prev) => ({ ...prev, [rak]: 12 }))}
                      >
                        {teks(bahasa, "Tampilkan lebih sedikit", "Show fewer")}
                      </button>
                    </div>
                  </>
                )}
              </section>
            );
          })
        )}
        {!memuat && !eBooks.length &&
          kosong(
            gagalMuat
              ? teks(bahasa, "Buku belum bisa dimuat. Coba muat ulang halaman sebentar lagi.", "Books could not be loaded yet. Please reload the page in a moment.")
              : teks(bahasa, "Buku belum tersedia.", "Books are not available yet."),
          )}
        {tombolSelesai("ebook")}
      </div>
    );
  }

  function renderVideo() {
    const tampil = videos.filter(
      (v) =>
        (kanalAktif === "Semua" || v.kategori === kanalAktif) &&
        `${v.judul} ${v.kategori || ""}`.toLowerCase().includes(kata),
    );
    return (
      <div className="lh-view">
        <div className="lh-view-head">
          <div>
            <h1 className="lh-page-title">{teks(bahasa, "Video", "Videos")}</h1>
            <p>
              {teks(
                bahasa,
                "Video Kok Bisa? dan Hujan Tanda Tanya. Ketuk thumbnail-nya untuk menonton.",
                "Videos from Kok Bisa? and Hujan Tanda Tanya. Tap a thumbnail to watch.",
              )}
            </p>
          </div>
        </div>
        <div className="lh-toolbar">
          {kotakCari(teks(bahasa, "Cari judul video atau kanal…", "Search video titles or channels…"))}
          <div className="lh-filter-chips" aria-label={teks(bahasa, "Pilih kanal", "Choose a channel")}>
            {["Semua", ...KANAL].map((kanal) => (
              <button
                key={kanal}
                type="button"
                className={`lh-chip gelap ${kanalAktif === kanal ? "aktif" : ""}`}
                onClick={() => setKanalAktif(kanal)}
                aria-pressed={kanalAktif === kanal}
              >
                {kanal === "Semua" ? teks(bahasa, "Semua kanal", "All channels") : kanal}
              </button>
            ))}
          </div>
        </div>
        {memuat ? (
          <div className="lh-video-grid" aria-label={teks(bahasa, "Memuat video", "Loading videos")}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} aria-hidden="true">
                <div className="lh-skeleton lh-skeleton-video" />
                <div className="lh-skeleton lh-skeleton-line" />
                <div className="lh-skeleton lh-skeleton-line pendek" />
              </div>
            ))}
          </div>
        ) : tampil.length ? (
          <div className="lh-video-grid">{tampil.map(kartuVideo)}</div>
        ) : (
          kosong(
            videos.length
              ? teks(bahasa, "Video tidak ditemukan. Coba kata atau kanal lain.", "No videos found. Try another word or channel.")
              : teks(bahasa, "Video belum tersedia.", "Videos are not available yet."),
          )
        )}
        {tombolSelesai("video")}
      </div>
    );
  }

  function renderSurat() {
    return (
      <div className="lh-view">
        <div className="lh-view-head">
          <div>
            <h1 className="lh-page-title">{teks(bahasa, "Surat warga", "Resident letters")}</h1>
            <p>
              {teks(
                bahasa,
                "Contoh surat resmi untuk warga. Bagian dalam kurung siku [ ... ] diganti dengan data sendiri, lalu dicetak dan ditandatangani pengurus RT/RW atau desa.",
                "Sample official letters for residents, written in Indonesian. Replace the parts in square brackets [ ... ] with your own details, then print and have them signed by the RT/RW or village managers.",
              )}
            </p>
          </div>
        </div>
        <div>
          {TEMPLAT_SURAT.map((t) => {
            const terbuka = suratTerbuka === t.id;
            return (
              <div key={t.id}>
                <button
                  type="button"
                  className="lh-surat-baris"
                  onClick={() => setSuratTerbuka(terbuka ? null : t.id)}
                  aria-expanded={terbuka}
                >
                  <span>{t.judul}</span>
                  <span aria-hidden="true">{terbuka ? "↑" : "→"}</span>
                </button>
                {terbuka && (
                  <div className="lh-surat-detail">
                    <p className="lh-surat-guna">{t.guna}</p>
                    <pre className="lh-surat-isi">{t.isi}</pre>
                    <div className="lh-surat-aksi">
                      <button
                        type="button"
                        className="lh-btn lh-primary-btn"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(t.isi);
                            showToast(teks(bahasa, "Teks surat disalin.", "Letter text copied."));
                          } catch {
                            showToast(
                              teks(
                                bahasa,
                                "Gagal menyalin. Salin manual dari teks di atas.",
                                "Failed to copy. Please copy manually from the text above.",
                              ),
                              false,
                            );
                          }
                        }}
                      >
                        {teks(bahasa, "Salin teks", "Copy text")}
                      </button>
                      <button
                        type="button"
                        className="lh-btn lh-outline-btn"
                        onClick={() => {
                          const blob = new Blob([t.isi], { type: "text/plain;charset=utf-8" });
                          const a = document.createElement("a");
                          a.href = URL.createObjectURL(blob);
                          a.download = t.judul.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".txt";
                          a.click();
                          URL.revokeObjectURL(a.href);
                        }}
                      >
                        {teks(bahasa, "Unduh", "Download")}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {docs.map((d) => (
            <a
              key={d.id}
              className="lh-doc-link"
              href={urlAman(d.url) || "#"}
              target="_blank"
              rel="noopener noreferrer"
            >
              <span className="lh-doc-ikon" aria-hidden="true">
                <FileText size={22.5} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: "block", fontSize: 15.5 }}>{d.judul}</strong>
                <span style={{ display: "block", fontSize: 13, color: "var(--warna-teks-samar)", marginTop: 2 }}>
                  {d.tipe || "PDF"} · {d.ukuran || "—"}
                </span>
              </span>
              <span style={{ color: "var(--warna-aksi)", fontWeight: 750, fontSize: 13.5 }}>
                {teks(bahasa, "Unduh", "Download")} →
              </span>
            </a>
          ))}
        </div>
        {tombolSelesai("dokumen")}
      </div>
    );
  }

  function renderAsisten() {
    return (
      <div className="lh-view">
        <div className="lh-assistant">
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: "var(--warna-permukaan)",
              color: "var(--warna-aksi)",
              display: "grid",
              placeItems: "center",
              marginBottom: 18,
            }}
            aria-hidden="true"
          >
            <Bot size={27.5} />
          </div>
          <h2>{teks(bahasa, "Bingung mulai dari mana?", "Not sure where to start?")}</h2>
          <p>
            {teks(
              bahasa,
              "Tanya Asisten Ciburial. Sebut umur anak atau topiknya, nanti diarahkan ke buku dan video yang pas. Bisa juga tanya soal kampung dan layanan Ciburial.",
              "Ask the Ciburial Assistant. Mention a child's age or a topic, and it will point you to suitable books and videos. You can also ask about the village and Ciburial services.",
            )}
          </p>
          <a
            className="lh-primary-btn"
            href={bahasa === "en" ? "/ai?lang=en" : "/ai"}
            style={{ display: "inline-flex", alignItems: "center", textDecoration: "none" }}
          >
            {teks(bahasa, "Tanya asisten", "Ask the assistant")}
          </a>
        </div>
      </div>
    );
  }

  function renderHasil() {
    return (
      <div className="lh-view">
        <div className="lh-view-head">
          <div>
            <h1 className="lh-page-title">{teks(bahasa, "Hasil pencarian", "Search results")}</h1>
            <p>
              {teks(
                bahasa,
                `Untuk “${searchQuery.trim()}”: ${bukuHasil.length} buku dan ${videoHasil.length} video.`,
                `For “${searchQuery.trim()}”: ${bukuHasil.length} books and ${videoHasil.length} videos.`,
              )}
            </p>
          </div>
        </div>
        <form
          className="lh-toolbar"
          onSubmit={(e) => e.preventDefault()}
          role="search"
        >
          {kotakCari(teks(bahasa, "Cari judul buku atau video…", "Search book or video titles…"))}
        </form>
        {memuat ? (
          skeletonBuku()
        ) : !bukuHasil.length && !videoHasil.length ? (
          kosong(teks(bahasa, "Tidak ada buku atau video yang cocok. Coba kata lain.", "No matching books or videos. Try another word."))
        ) : (
          <>
            {bukuHasil.length > 0 && (
              <section className="lh-section" style={{ paddingTop: 18 }}>
                <div className="lh-sec-head">
                  <h2>{teks(bahasa, "Buku", "Books")}</h2>
                  <p>
                    {bukuHasil.length} {teks(bahasa, "hasil", "results")}
                  </p>
                </div>
                <div className="lh-book-grid">{bukuHasil.map((b) => kartuBuku(b, true))}</div>
              </section>
            )}
            {videoHasil.length > 0 && (
              <section className="lh-section">
                <div className="lh-sec-head">
                  <h2>{teks(bahasa, "Video", "Videos")}</h2>
                  <p>
                    {videoHasil.length} {teks(bahasa, "hasil", "results")}
                  </p>
                </div>
                <div className="lh-video-grid">{videoHasil.map(kartuVideo)}</div>
              </section>
            )}
          </>
        )}
      </div>
    );
  }

  const tabs: Array<{ key: Exclude<Tab, "awal" | "hasil">; label: string; icon: React.ReactNode }> = [
    { key: "buku", label: teks(bahasa, "Buku", "Books"), icon: <BookOpen size={16.5} /> },
    { key: "video", label: teks(bahasa, "Video", "Videos"), icon: <PlaySquare size={16.5} /> },
    { key: "surat", label: teks(bahasa, "Surat warga", "Resident letters"), icon: <FileText size={16.5} /> },
    { key: "asisten", label: teks(bahasa, "Asisten", "Assistant"), icon: <Bot size={16.5} /> },
  ];
  const indeksTabAktif = tab === "awal" ? 0 : tabs.findIndex((item) => item.key === tab);

  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      <header className="lh-top">
        <div className="lh-wrap lh-top-isi">
          <button
            type="button"
            onClick={() => pindahTab("awal")}
            aria-label={teks(bahasa, "Kembali ke awal Ruang Belajar", "Back to the Learning Space home")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              border: 0,
              background: "transparent",
              padding: 0,
              cursor: "pointer",
              font: "inherit",
              textAlign: "left",
              minHeight: 44,
            }}
          >
            <img className="lh-logo" src="/logo-ciburial.svg" alt="" />
            <span className="lh-brand">
              <span className="lh-brand-judul" style={{ display: "block" }}>
                {teks(bahasa, "Ruang Belajar", "Learning Space")}
              </span>
              <span className="lh-brand-sub" style={{ display: "block" }}>
                Karang Taruna Ciburial
              </span>
            </span>
          </button>

          {user.tipe === "warga" && (
            <div className="lh-user">
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 13.5, fontWeight: 700, color: "var(--warna-teks)" }}>{user.nama}</div>
                <div style={{ fontSize: 11.5, color: "var(--warna-aksi)", fontWeight: 650 }}>
                  {poinUser} {teks(bahasa, "poin", "points")}
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="lh-btn"
                style={{
                  padding: "9px 16px",
                  borderRadius: 99,
                  background: "var(--warna-bahaya-latar)",
                  border: "1px solid var(--warna-garis)",
                  color: "var(--warna-bahaya)",
                  fontSize: 13.5,
                  fontWeight: 700,
                }}
              >
                {teks(bahasa, "Keluar", "Sign out")}
              </button>
            </div>
          )}

          <nav
            className={`lh-tabs ${indeksTabAktif < 0 ? "tanpa-aktif" : ""}`}
            style={{ "--lh-tab-aktif": Math.max(indeksTabAktif, 0) } as React.CSSProperties}
            aria-label={teks(bahasa, "Bagian Ruang Belajar", "Learning Space sections")}
          >
            {tabs.map((item) => {
              const aktif = tab === item.key || (tab === "awal" && item.key === "buku");
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`lh-tab ${aktif ? "aktif" : ""}`}
                  onClick={() => pindahTab(item.key)}
                  aria-pressed={tab === item.key}
                >
                  <span className="lh-tab-isi">
                    {item.icon}
                    <span>{item.label}</span>
                  </span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="lh-wrap lh-main">
        {tab === "awal" && renderAwal()}
        {tab === "buku" && renderBuku()}
        {tab === "video" && renderVideo()}
        {tab === "surat" && renderSurat()}
        {tab === "asisten" && renderAsisten()}
        {tab === "hasil" && renderHasil()}
      </main>
    </div>
  );
}
