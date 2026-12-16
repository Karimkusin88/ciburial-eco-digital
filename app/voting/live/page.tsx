"use client";
import { useState, useEffect, useCallback } from "react";
import { formatHitungMundur, formatJadwalWib, parseKandidatVoting } from "@/lib/voting-meta";
import { 
  Signal, Vote, Scale, Trophy, Inbox, User, 
  Leaf, CheckCircle, Smartphone, Mail, Lock, 
  Megaphone, Clock
} from "@/components/ui/IkonTangan";

interface Voting {
  id: string; judul: string; deskripsi: string; status: string; fase?: string;
  jadwal_mulai?: string | null; jadwal_selesai?: string | null;
  berita_acara?: { diterbitkanPada: string; catatan?: string } | null;
  partisipasi?: { total: number; per_rt: { rt: string; suara: number }[] };
}
interface Pilihan { id: string; voting_id: string; teks: string; jumlah_vote: number | null; }

function parseJudul(j: string) {
  const m = j?.match(/^\[(PEMILU|MUSYAWARAH)\]\s*(.+)/);
  return { tipe: m?.[1] || "PEMILU", text: m?.[2] || j };
}
function parseKandidat(teks: string) {
  const k = parseKandidatVoting(teks);
  return { nama: k.nama, foto: k.foto ?? undefined, visiMisi: k.visiMisi, nomor: k.nomor };
}
function pct(votes: number, total: number) {
  return total > 0 ? Math.round((votes / total) * 100) : 0;
}

const CANDS = ["var(--warna-aksi)", "var(--warna-aksen)", "var(--warna-info)", "var(--warna-bahaya)", "var(--warna-utama-sedang)", "var(--warna-tanah)"];

export default function LiveVotingBroadcast() {
  const [votings, setVotings] = useState<Voting[]>([]);
  const [pilihan, setPilihan] = useState<Record<string, Pilihan[]>>({});
  const [totalDPT, setTotalDPT] = useState<number | null>(null);
  const [dptPerRt, setDptPerRt] = useState<{ rt: string; dpt: number }[]>([]);
  const [lastUpdate, setLast] = useState("");
  const [live, setLive] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  // Live clock
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  const clockStr = now.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
  const dateStr = now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const refresh = useCallback(async () => {
    try {
      const [pubRes, dptRes] = await Promise.all([
        fetch("/api/voting/publik").then(r => r.json()).catch(() => null),
        fetch("/api/voting/dpt").then(r => r.json()).catch(() => ({})),
      ]);
      const vsRes = { data: pubRes?.ok ? pubRes.votings : [] };
      // Agenda berjalan tampil lebih dulu; agenda ditutup tampil sebagai
      // hasil final setelahnya.
      const vs = [...(vsRes.data || [])].sort((a: Voting, b: Voting) =>
        (a.status === "aktif" ? 0 : 1) - (b.status === "aktif" ? 0 : 1));
      if (!vs.length) { setVotings([]); setLive(true); setLast(new Date().toLocaleTimeString("id-ID")); return; }
      setVotings(vs);
      if (typeof dptRes.total_dpt === "number") setTotalDPT(dptRes.total_dpt);
      if (Array.isArray(dptRes.per_rt)) setDptPerRt(dptRes.per_rt);

      const allPilihan: Record<string, Pilihan[]> = {};
      for (const v of vs) {
        allPilihan[v.id] = [...(pubRes?.pilihan?.[v.id] ?? [])]
          .sort((a: Pilihan, b: Pilihan) =>
            (parseKandidat(a.teks).nomor ?? 99) - (parseKandidat(b.teks).nomor ?? 99));
      }
      setPilihan(allPilihan);
      setLive(true);
      setLast(new Date().toLocaleTimeString("id-ID"));
    } catch (e) {}
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 5000); // Polling lebih cepat
    return () => clearInterval(t);
  }, [refresh]);

  useEffect(() => {
    if (votings.length <= 1) return;
    const t = setInterval(() => setActiveIdx(i => (i + 1) % votings.length), 20000);
    return () => clearInterval(t);
  }, [votings.length]);

  const active = votings[activeIdx];
  const aktifPilihan = active ? (pilihan[active.id] || []) : [];
  const totalSuaraKandidat = aktifPilihan.reduce((s, p) => s + (p.jumlah_vote || 0), 0);
  const totalVotes = active?.partisipasi?.total ?? totalSuaraKandidat;
  const parsed = active ? parseJudul(active.judul) : null;
  const isPemilu = parsed?.tipe === "PEMILU";
  const partisipasi = totalDPT ? pct(totalVotes, totalDPT) : 0;
  const isFinal = active?.status === "tutup";
  const suaraTertinggi = isFinal ? Math.max(0, ...aktifPilihan.map(p => p.jumlah_vote || 0)) : 0;
  const pemenang = isFinal && suaraTertinggi > 0
    ? aktifPilihan.filter(p => (p.jumlah_vote || 0) === suaraTertinggi) : [];
  const seri = pemenang.length > 1;
  const leading = pemenang.length === 1 ? pemenang[0] : undefined;
  const belumMulai = active?.fase === "belum";
  const sisaMs = active?.jadwal_selesai ? Date.parse(active.jadwal_selesai) - now.getTime() : null;
  const mulaiMs = active?.jadwal_mulai ? Date.parse(active.jadwal_mulai) - now.getTime() : null;

  function unduhBeritaAcara() {
    if (!active || !parsed) return;
    const baris = [
      "BERITA ACARA HASIL E-VOTING CIBURIAL",
      parsed.text,
      `Jadwal: ${formatJadwalWib(active.jadwal_mulai)} — ${formatJadwalWib(active.jadwal_selesai)}`,
      `Partisipasi: ${totalVotes} dari ${totalDPT ?? "-"} DPT (${partisipasi}%)`,
      "",
      ...aktifPilihan.map(p => {
        const k = parseKandidat(p.teks);
        return `${k.nomor ? `Nomor ${k.nomor} · ` : ""}${k.nama}: ${p.jumlah_vote ?? 0} suara (${pct(p.jumlah_vote || 0, totalSuaraKandidat)}%)`;
      }),
      "",
      seri
        ? `Hasil seri antara ${pemenang.map(p => parseKandidat(p.teks).nama).join(", ")}; penetapan dilanjutkan musyawarah warga.`
        : leading
          ? `Perolehan terbanyak: ${parseKandidat(leading.teks).nama} (${suaraTertinggi} suara).`
          : "Belum ada suara masuk.",
      active.berita_acara
        ? `Diterbitkan ${formatJadwalWib(active.berita_acara.diterbitkanPada)}${active.berita_acara.catatan ? ` — ${active.berita_acara.catatan}` : ""}`
        : "Pengumuman hasil resmi; berita acara panitia menyusul.",
      "",
      "Penanda sudah-memilih dan hitungan pilihan disimpan terpisah; hitungan tidak memuat nama pemilih.",
    ];
    const url = URL.createObjectURL(new Blob([baris.join("\n")], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = "berita-acara-e-voting-ciburial.txt"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="papan-live">
      <style>{`
        .papan-live{min-height:100vh;display:flex;flex-direction:column;color:var(--warna-teks);font-family:var(--font-dm-sans,'DM Sans'),sans-serif}
        .papan-header{background-color:var(--warna-hijau-kiva);background-image:linear-gradient(rgba(23,138,76,.9),rgba(23,138,76,.9)),var(--tekstur-terrazzo);background-size:auto,520px auto;color:#FFFDF8}
        .papan-header-in{max-width:1152px;margin:0 auto;padding:28px 20px 22px;display:flex;flex-wrap:wrap;align-items:flex-end;gap:18px 32px}
        .papan-live-pill{display:inline-flex;align-items:center;gap:8px;background:#FFFDF8;color:var(--warna-utama-pekat);border-radius:99px;padding:7px 14px;font-size:12px;font-weight:800;letter-spacing:.14em}
        .papan-live-dot{width:9px;height:9px;border-radius:50%;background:var(--warna-bahaya);animation:papanKedip 1.6s ease-in-out infinite}
        @keyframes papanKedip{0%,100%{opacity:1}50%{opacity:.25}}
        .papan-judul{font-size:clamp(30px,5vw,44px);font-weight:500;line-height:1.08;margin-top:12px}
        .papan-sub{font-size:14px;color:rgba(255,253,248,.85);margin-top:6px}
        .papan-jam{margin-left:auto;text-align:right}
        .papan-jam-angka{font-size:clamp(28px,4vw,40px);font-weight:700;font-variant-numeric:tabular-nums;line-height:1}
        .papan-jam-tanggal{font-size:13px;color:rgba(255,253,248,.85);margin-top:5px}
        .papan-status{background:var(--warna-permukaan-lembut);border-bottom:1px solid var(--warna-garis)}
        .papan-status-in{max-width:1152px;margin:0 auto;padding:10px 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 18px;font-size:13px;color:var(--warna-teks-lembut)}
        .papan-tab{border:1px solid var(--warna-garis);background:var(--warna-permukaan);color:var(--warna-teks-lembut);border-radius:99px;padding:8px 14px;font-size:12.5px;font-weight:600;cursor:pointer;font-family:inherit;min-height:36px}
        .papan-tab-aktif{background:var(--warna-utama-pekat);border-color:var(--warna-utama-pekat);color:#FFFDF8}
        .papan-main{flex:1;width:100%;max-width:1152px;margin:0 auto;padding:28px 20px 110px}
        @media(min-width:1024px){.papan-main{padding-bottom:48px}}
        .papan-ringkas{display:grid;grid-template-columns:1fr;gap:16px;margin-bottom:28px}
        @media(min-width:860px){.papan-ringkas{grid-template-columns:1.5fr 1fr 1fr}}
        .papan-kartu{background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:18px;box-shadow:var(--bayangan-kartu);padding:24px}
        .papan-kartu-agenda{background-color:var(--warna-utama-pekat);background-image:linear-gradient(rgba(14,77,46,.92),rgba(14,77,46,.92)),var(--tekstur-terrazzo);background-size:auto,520px auto;border-color:var(--warna-utama-pekat);color:#FFFDF8}
        .papan-label{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--warna-teks-samar)}
        .papan-kartu-agenda .papan-label{color:var(--warna-aksen-terang)}
        .papan-agenda-judul{font-size:clamp(24px,3.4vw,34px);font-weight:500;line-height:1.15;margin-top:10px}
        .papan-agenda-desc{font-size:14.5px;line-height:1.65;color:rgba(255,253,248,.85);margin-top:10px;max-width:52ch}
        .papan-angka{font-size:clamp(44px,6vw,64px);font-weight:600;line-height:1;color:var(--warna-utama);margin-top:12px;font-variant-numeric:tabular-nums}
        .papan-ket{font-size:13.5px;line-height:1.55;color:var(--warna-teks-lembut);margin-top:10px}
        .papan-bar{height:8px;border-radius:99px;background:var(--warna-permukaan-lembut);overflow:hidden;margin-top:16px}
        .papan-bar-isi{height:100%;border-radius:99px;transition:width 1s cubic-bezier(.22,1,.36,1)}
        .papan-grid{display:grid;grid-template-columns:1fr;gap:16px}
        @media(min-width:640px){.papan-grid{grid-template-columns:1fr 1fr}}
        @media(min-width:1024px){.papan-grid{grid-template-columns:repeat(3,1fr)}}
        .papan-kandidat{background:var(--warna-permukaan);border:1px solid var(--warna-garis);border-radius:18px;overflow:hidden;box-shadow:var(--bayangan-kartu)}
        .papan-kandidat-unggul{border:2px solid var(--warna-aksen)}
        .papan-foto{position:relative;aspect-ratio:4/3;background:var(--warna-permukaan-lembut);display:flex;align-items:center;justify-content:center;color:var(--warna-utama-lembut)}
        .papan-foto img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top}
        .papan-nomor{position:absolute;top:12px;left:12px;z-index:2;background:#FFFDF8;color:var(--warna-utama);border:1px solid var(--warna-garis);border-radius:99px;padding:5px 12px;font-size:12px;font-weight:700}
        .papan-tertinggi{position:absolute;top:12px;right:12px;z-index:2;background:var(--warna-aksen);color:#FFFDF8;border-radius:99px;padding:5px 12px;font-size:12px;font-weight:700;display:inline-flex;align-items:center;gap:5px}
        .papan-kandidat-isi{padding:20px 22px 22px}
        .papan-nama{font-size:22px;font-weight:600;line-height:1.2;color:var(--warna-utama)}
        .papan-persen{font-size:48px;font-weight:600;line-height:1;margin-top:14px;font-variant-numeric:tabular-nums}
        .papan-suara{font-size:13.5px;color:var(--warna-teks-lembut);margin-top:10px}
        .papan-kosong{text-align:center;padding:64px 20px;color:var(--warna-teks-lembut);display:flex;flex-direction:column;align-items:center;gap:14px}
        .papan-kosong h2{font-size:clamp(24px,4vw,34px);font-weight:500;color:var(--warna-utama);max-width:26ch;line-height:1.25}
        .papan-musyawarah{display:flex;flex-direction:column;gap:14px;max-width:820px;margin:0 auto}
        .papan-ticker{background:var(--warna-utama-pekat);color:#FFFDF8;display:flex;align-items:stretch;overflow:hidden}
        .papan-ticker-label{background:var(--warna-aksen);color:#FFFDF8;font-weight:700;font-size:13px;padding:14px 18px;display:flex;align-items:center;gap:8px;white-space:nowrap;z-index:2}
        .papan-ticker-jalan{flex:1;overflow:hidden;display:flex;align-items:center}
        .papan-ticker-isi{display:flex;gap:48px;white-space:nowrap;font-size:14px;padding-left:48px;animation:papanTicker 46s linear infinite}
        .papan-ticker-isi span{display:inline-flex;align-items:center;gap:8px}
        @keyframes papanTicker{0%{transform:translateX(0)}100%{transform:translateX(-50%)}}
        @media(max-width:1023px){.papan-ticker{margin-bottom:76px}}
        @media(max-width:640px){.papan-jam{margin-left:0;text-align:left}.papan-main{padding-top:20px}}
        @media(prefers-reduced-motion:reduce){.papan-ticker-isi,.papan-live-dot{animation:none}}
      `}</style>

      <header className="papan-header">
        <div className="papan-header-in">
          <div>
            <span className="papan-live-pill"><span className="papan-live-dot" />{isFinal ? "FINAL" : belumMulai ? "BELUM DIMULAI" : active ? "LIVE" : "STANDBY"}</span>
            <h1 className="fnt papan-judul">Papan Hasil E-Voting</h1>
            <div className="papan-sub">Ciburial Eco Digital · RW 08</div>
          </div>
          <div className="papan-jam">
            <div className="papan-jam-angka">{clockStr}</div>
            <div className="papan-jam-tanggal">{dateStr}</div>
          </div>
        </div>
      </header>

      <div className="papan-status">
        <div className="papan-status-in">
          <strong style={{ color: "var(--warna-utama)" }}>
            {live ? (isFinal ? "Agenda ditutup — hasil final" : belumMulai ? "Agenda belum dimulai" : active ? "Agenda berjalan — partisipasi saja, hasil dibuka sesudah tutup" : "Belum ada agenda") : "Menghubungkan…"}
          </strong>
          {lastUpdate && <span>Diperbarui {lastUpdate}</span>}
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}><Clock size={13} /> tiap 5 detik</span>
          {votings.length > 1 && (
            <div style={{ marginLeft: "auto", display: "flex", gap: 8, overflowX: "auto", paddingBottom: 2 }}>
              {votings.map((v, i) => (
                <button key={v.id} onClick={() => setActiveIdx(i)} className={`papan-tab${i === activeIdx ? " papan-tab-aktif" : ""}`}>
                  {parseJudul(v.judul).text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <main className="papan-main">
        {!live && (
          <div className="papan-kosong">
            <Signal size={44} />
            <h2 className="fnt">Menghubungkan ke papan hasil…</h2>
          </div>
        )}
        {!active && live && (
          <div className="papan-kosong animate-masuk">
            <Signal size={44} />
            <h2 className="fnt">Belum ada agenda berjalan atau hasil final yang ditampilkan.</h2>
          </div>
        )}

        {active && (
          <div className="animate-masuk">
            <div className="papan-ringkas">
              <section className="papan-kartu papan-kartu-agenda">
                <div className="papan-label" style={{ display: "flex", alignItems: "center", gap: 7 }}>
                  {isPemilu ? <><Vote size={15} /> Pemilihan</> : <><Scale size={15} /> Musyawarah</>}
                </div>
                <h2 className="fnt papan-agenda-judul">{parsed?.text}</h2>
                {active.deskripsi && <p className="papan-agenda-desc">{active.deskripsi}</p>}
                {active.jadwal_mulai && active.jadwal_selesai && (
                  <p className="papan-agenda-desc">
                    {formatJadwalWib(active.jadwal_mulai)} — {formatJadwalWib(active.jadwal_selesai)}
                    {!isFinal && (belumMulai && mulaiMs !== null
                      ? ` · Dibuka dalam ${formatHitungMundur(mulaiMs)}`
                      : sisaMs !== null ? ` · Tutup dalam ${formatHitungMundur(sisaMs)}` : "")}
                  </p>
                )}
              </section>

              <section className="papan-kartu">
                <div className="papan-label">Suara masuk</div>
                <div className="fnt papan-angka">{totalVotes.toLocaleString("id-ID")}</div>
                <div className="papan-ket">
                  {totalDPT === null ? "DPT belum termuat" : `dari ${totalDPT.toLocaleString("id-ID")} DPT 18+ terverifikasi tanggal lahir`}
                </div>
              </section>

              {isPemilu && isFinal && leading ? (
                <section className="papan-kartu">
                  <div className="papan-label">Perolehan terbanyak</div>
                  <div className="fnt" style={{ fontSize: 24, fontWeight: 600, lineHeight: 1.2, color: "var(--warna-utama)", marginTop: 12 }}>
                    {parseKandidat(leading.teks).nama}
                  </div>
                  <div className="fnt papan-angka" style={{ color: "var(--warna-aksen)", fontSize: "clamp(38px,5vw,52px)" }}>
                    {pct(leading.jumlah_vote || 0, totalSuaraKandidat)}%
                  </div>
                </section>
              ) : (
                <section className="papan-kartu">
                  <div className="papan-label">Partisipasi</div>
                  <div className="fnt papan-angka">{partisipasi}%</div>
                  <div className="papan-bar">
                    <div className="papan-bar-isi" style={{ width: `${Math.min(100, partisipasi)}%`, background: "var(--warna-aksi)" }} />
                  </div>
                </section>
              )}
            </div>

            {!isFinal && (
              <section className="papan-kartu" style={{ marginBottom: 16 }}>
                <div className="papan-label">Partisipasi per RT</div>
                {(active.partisipasi?.per_rt?.length ?? 0) === 0 && dptPerRt.length === 0
                  ? <p className="papan-ket">Belum ada suara masuk.</p>
                  : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 14 }}>
                      {dptPerRt.map(r => {
                        const suara = active.partisipasi?.per_rt.find(x => x.rt === r.rt)?.suara ?? 0;
                        const persen = pct(suara, r.dpt);
                        return (
                          <div key={r.rt}>
                            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 14, fontWeight: 700 }}>
                              <span>RT {r.rt}</span>
                              <span>{suara.toLocaleString("id-ID")} dari {r.dpt.toLocaleString("id-ID")} DPT · {persen}%</span>
                            </div>
                            <div className="papan-bar">
                              <div className="papan-bar-isi" style={{ width: `${Math.min(100, persen)}%`, background: "var(--warna-aksi)" }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                <p className="papan-ket">Hasil per kandidat dibuka sesudah agenda tutup, supaya tidak mempengaruhi pemilih berikutnya.</p>
              </section>
            )}

            {isFinal && (
              <section className="papan-kartu" style={{ marginBottom: 16, border: "2px solid var(--warna-aksen)" }}>
                <div className="papan-label">Pengumuman Hasil Resmi</div>
                <h3 className="fnt" style={{ fontSize: 26, fontWeight: 600, lineHeight: 1.25, color: "var(--warna-utama)", marginTop: 10 }}>
                  {seri
                    ? `Hasil seri: ${pemenang.map(p => parseKandidat(p.teks).nama).join(" dan ")}`
                    : leading
                      ? `${parseKandidat(leading.teks).nama} memperoleh suara terbanyak`
                      : "Pemungutan suara selesai"}
                </h3>
                <p className="papan-ket">
                  Partisipasi {totalVotes.toLocaleString("id-ID")} dari {totalDPT?.toLocaleString("id-ID") ?? "-"} DPT ({partisipasi}%).
                  {seri ? " Penetapan dilanjutkan musyawarah warga." : ""}
                  {active.berita_acara
                    ? ` Berita acara diterbitkan ${formatJadwalWib(active.berita_acara.diterbitkanPada)}${active.berita_acara.catatan ? ` — ${active.berita_acara.catatan}` : ""}`
                    : " Berita acara panitia menyusul."}
                </p>
                {(active.partisipasi?.per_rt?.length ?? 0) > 0 && (
                  <p className="papan-ket">
                    Partisipasi per RT: {active.partisipasi!.per_rt.map(r => `RT ${r.rt} ${r.suara.toLocaleString("id-ID")}`).join(" · ")}
                  </p>
                )}
                <button onClick={unduhBeritaAcara} className="papan-tab papan-tab-aktif" style={{ marginTop: 14, minHeight: 44 }}>
                  Unduh Berita Acara
                </button>
              </section>
            )}

            {aktifPilihan.length === 0 ? (
              <div className="papan-kosong papan-kartu">
                <Inbox size={40} />
                <p>Belum ada pilihan tercatat untuk agenda ini.</p>
              </div>
            ) : isPemilu ? (
              <div className="papan-grid">
                {aktifPilihan.map((p, i) => {
                  const { nama, foto, visiMisi, nomor } = parseKandidat(p.teks);
                  const perc = pct(p.jumlah_vote || 0, totalSuaraKandidat);
                  const isGolput = nama.toLowerCase().includes("golput") || nama.toLowerCase().includes("kosong");
                  const isLeading = isFinal && (p.jumlah_vote || 0) === suaraTertinggi && suaraTertinggi > 0;
                  const col = CANDS[i % CANDS.length];
                  return (
                    <article key={p.id} className={`papan-kandidat${isLeading ? " papan-kandidat-unggul" : ""}`}>
                      <div className="papan-foto">
                        <span className="papan-nomor">Nomor {nomor ?? i + 1}</span>
                        {isLeading && <span className="papan-tertinggi"><Trophy size={13} /> Tertinggi</span>}
                        {foto ? <img src={foto} alt={nama} /> : isGolput ? <Inbox size={72} /> : <User size={72} />}
                      </div>
                      <div className="papan-kandidat-isi">
                        <h3 className="fnt papan-nama">{nama}</h3>
                        {visiMisi && <p className="papan-ket">{visiMisi}</p>}
                        {isFinal ? (
                          <>
                            <div className="fnt papan-persen" style={{ color: col }}>{perc}%</div>
                            <div className="papan-bar">
                              <div className="papan-bar-isi" style={{ width: `${perc}%`, background: col }} />
                            </div>
                            <div className="papan-suara">{(p.jumlah_vote || 0).toLocaleString("id-ID")} suara tercatat</div>
                          </>
                        ) : (
                          <div className="papan-suara">Hasil dibuka sesudah agenda tutup</div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="papan-musyawarah">
                {aktifPilihan.map((p) => {
                  const { nama, nomor } = parseKandidat(p.teks);
                  const perc = pct(p.jumlah_vote || 0, totalSuaraKandidat);
                  const isSetuju = nama.toLowerCase().includes("setuju") && !nama.toLowerCase().includes("tidak");
                  const isTolak = nama.toLowerCase().includes("tidak") || nama.toLowerCase().includes("tolak");
                  const col = isSetuju ? "var(--warna-aksi)" : isTolak ? "var(--warna-bahaya)" : "var(--warna-aksen)";
                  return (
                    <article key={p.id} className="papan-kartu" style={isFinal && perc > 50 ? { border: `2px solid ${col}` } : undefined}>
                      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: 10 }}>
                        <h3 className="fnt papan-nama">{nomor ? `Nomor ${nomor} · ` : ""}{nama}</h3>
                        {isFinal && <div className="fnt" style={{ fontSize: 40, fontWeight: 600, lineHeight: 1, color: col }}>{perc}%</div>}
                      </div>
                      {isFinal ? (
                        <>
                          <div className="papan-bar">
                            <div className="papan-bar-isi" style={{ width: `${perc}%`, background: col }} />
                          </div>
                          <div className="papan-suara">{(p.jumlah_vote || 0).toLocaleString("id-ID")} suara</div>
                        </>
                      ) : (
                        <div className="papan-suara">Hasil dibuka sesudah agenda tutup</div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="papan-ticker">
        <div className="papan-ticker-label"><Megaphone size={16} /> Info</div>
        <div className="papan-ticker-jalan">
          <div className="papan-ticker-isi">
            {[0, 1].map((dup) => (
              <span key={dup} style={{ display: "contents" }}>
                <span><Leaf size={15} /> Pemilihan Kampung Ciburial — gunakan Kartu Warga NFC Anda di bilik suara saat agenda berjalan.</span>
                <span><CheckCircle size={15} /> Penanda sudah-memilih dan hitungan pilihan disimpan terpisah; hitungan tidak memuat nama pemilih.</span>
                <span><Smartphone size={15} /> Belum punya Kartu Warga? Hubungi pengurus RT/RW setempat.</span>
                <span><Lock size={15} /> Satu orang satu suara per agenda — kartu KK dan kartu anggota kepala keluarga yang sama tidak bisa memilih dua kali.</span>
                <span><Trophy size={15} /> Selama agenda berjalan papan ini hanya menampilkan partisipasi; hasil per kandidat dibuka setelah agenda ditutup.</span>
              </span>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
