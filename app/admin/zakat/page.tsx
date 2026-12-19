"use client";
import { selCsvAman } from "@/lib/angka";
import { useCallback, useEffect, useMemo, useState } from "react";
import "../admin-styles-heroic.css";

// Admin Zakat lengkap (17 Des 2026): satu sistem Ciburial seperti
// Posyandu/Ronda. Semua data lewat /api/zakat/admin (sesi admin,
// server-side); angka kewajiban/jatah dari pengaturan tahunan yang
// sama dengan kiosk dan WA. Dana zakat terpisah dari Dukung Ciburial.

const ASNAF = [
  ["fakir", "Fakir"], ["miskin", "Miskin"], ["amil", "Amil"], ["muallaf", "Muallaf"],
  ["riqab", "Riqab"], ["gharimin", "Gharimin"], ["fisabilillah", "Fisabilillah"],
  ["ibnu_sabil", "Ibnu Sabil"],
] as const;
const labelAsnaf = (v: string) => ASNAF.find(([k]) => k === v)?.[1] ?? "Belum dikategorikan";
// Pembagian dobel/tripel per KK (setuju Ubay 17 Des 2026): tiap jalur
// tercatat sendiri dengan alasan, termasuk catatan kosong berjudul
// bebas yang admin beri judul sendiri.
const JALUR = [
  ["utama", "Jatah utama asnaf"], ["bantu_masjid", "Rajin bantu masjid"],
  ["panitia", "Panitia pembagian"], ["setoran_desa", "Setoran beras ke desa"],
  ["sendiri", "Catatan sendiri (judul bebas)"],
] as const;
// Setoran ke desa dan catatan sendiri tidak wajib penerima KK
// (Ubay 17 Des 2026 01:30 WIB): cukup judul + alasan.
const TANPA_KK = ["setoran_desa", "sendiri"];
const labelJalur = (a: any) =>
  TANPA_KK.includes(a?.jalur) && a?.judul ? a.judul
  : JALUR.find(([k]) => k === a?.jalur)?.[1] ?? "Jatah utama asnaf";
const hariWib = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
const TAHUN_INI = Number(hariWib().slice(0, 4));
const fmtRp = (n: number) => "Rp" + Math.round(Number(n) || 0).toLocaleString("id-ID");
const fmtKg = (n: number) => (Number(n) || 0).toLocaleString("id-ID", { maximumFractionDigits: 2 }) + " kg";

const LS = { fontSize: 11.5, fontWeight: 800 as const, color: "var(--warna-teks-lembut)", letterSpacing: "0.08em", textTransform: "uppercase" as const, display: "block", marginBottom: 6 };
const IS = { width: "100%", padding: "12px 14px", borderRadius: 14, border: "1.5px solid var(--warna-garis)", fontSize: 16.5, background: "var(--warna-permukaan)", outline: "none", boxSizing: "border-box" as const, fontFamily: "inherit", color: "var(--warna-teks)", fontWeight: 600, minHeight: 48 };
const BTN = { minHeight: 44, padding: "0 16px", borderRadius: 12, border: "none", background: "var(--warna-aksi)", color: "white", fontSize: 14.5, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" } as const;
const BTN_LEMBUT = { ...BTN, background: "var(--warna-permukaan)", color: "var(--warna-utama)", border: "1.5px solid var(--warna-garis)" } as const;
const BTN_BAHAYA = { ...BTN, background: "var(--warna-bahaya-latar)", color: "var(--warna-bahaya)", border: "1.5px solid var(--warna-garis)" } as const;
const KARTU = { background: "var(--warna-permukaan)", border: "1px solid var(--warna-garis)", borderRadius: 18, padding: 18, boxShadow: "var(--bayangan-kartu)" } as const;

function unduhCsv(nama: string, baris: (string | number)[][]) {
  const esc = (v: string | number) => selCsvAman(v);
  const url = URL.createObjectURL(new Blob(["\uFEFF" + baris.map((r) => r.map(esc).join(";")).join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a"); a.href = url; a.download = nama; a.click();
  URL.revokeObjectURL(url);
}

export default function AdminZakatPage() {
  const [tab, setTab] = useState<"rekap" | "setoran" | "pembagian" | "mal" | "infaq" | "pengambilan" | "pengaturan">("rekap");
  const [tahun, setTahun] = useState(TAHUN_INI);
  const [data, setData] = useState<any>(null);
  const [toast, setToast] = useState({ msg: "", ok: true });
  const [sibuk, setSibuk] = useState(false);
  const [cari, setCari] = useState("");
  const [form, setForm] = useState<any>({ id: "", kk_id: "", jumlah_jiwa: 1, jenis: "beras", nominal_kg: "", nominal_uang: "", infaq_uang: "", tgl_bayar: hariWib() });
  const [formMal, setFormMal] = useState<any>({ kk_id: "", nama: "", jenis: "mal", nominal: "", metode: "tunai", tgl_bayar: hariWib(), catatan: "" });
  const [atur, setAtur] = useState<any>(null);
  const [serah, setSerah] = useState<any>({ kk_id: "", tipe: "zakat_beras", jumlah: "", amil_nama: "", jalur: "utama", judul: "", alasan_jalur: "" });
  const [kkYatim, setKkYatim] = useState("");
  const [editSerah, setEditSerah] = useState<any>(null);
  const formInfaqKosong = { id: "", arah: "masuk", kk_id: "", nama: "", nominal: "", metode: "tunai", peruntukan: "", penyalur: "", catatan: "", tgl: hariWib() };
  const [formInfaq, setFormInfaq] = useState<any>(formInfaqKosong);

  const showToast = (msg: string, ok = true) => {
    setToast({ msg, ok }); setTimeout(() => setToast({ msg: "", ok: true }), 4500);
  };
  const muat = useCallback(async () => {
    const res = await fetch(`/api/zakat/admin?tahun=${tahun}`);
    const d = await res.json().catch(() => ({}));
    if (!res.ok || !d.ok) { showToast(d.error || "Data zakat gagal dimuat.", false); return; }
    setData(d); setAtur(d.ringkas.pengaturan);
  }, [tahun]);
  useEffect(() => { muat(); }, [muat]);

  async function aksi(body: any) {
    setSibuk(true);
    try {
      const res = await fetch("/api/zakat/admin", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tahun, ...body }),
      });
      const d = await res.json().catch(() => ({}));
      showToast(d.msg || d.error || "Selesai.", res.ok && d.ok);
      if (res.ok && d.ok) await muat();
      return res.ok && d.ok;
    } catch { showToast("Tidak bisa menghubungi server.", false); return false; }
    finally { setSibuk(false); }
  }

  const kk: any[] = data?.kk ?? [];
  const anggota: any[] = data?.anggota ?? [];
  const setoran: any[] = data?.setoran ?? [];
  const mal: any[] = data?.mal ?? [];
  const ambil: any[] = data?.pengambilan ?? [];
  const infaqRows: any[] = data?.infaq ?? [];
  const ringkas = data?.ringkas;
  const p = ringkas?.pengaturan ?? {};
  const jiwaPerKk = useMemo(() => {
    const m = new Map<string, number>();
    for (const a of anggota) m.set(a.kk_id, (m.get(a.kk_id) ?? 0) + 1);
    return m;
  }, [anggota]);
  const namaKk = (id: string) => kk.find((k) => k.id === id)?.kepala_keluarga ?? "-";
  const rtKk = (id: string) => kk.find((k) => k.id === id)?.rt ?? "";
  const porsiKk = (id: string) => {
    const jiwa = jiwaPerKk.get(id) || 1;
    return setoran.filter((z) => z.kk_id === id && z.status !== "dibatalkan")
      .reduce((s, z) => s + (z.jenis === "beras"
        ? (Number(z.nominal_kg) || 0) / (jiwa * (p.kewajibanKgPerJiwa || 2.5))
        : (Number(z.nominal_uang) || 0) / (jiwa * (p.kewajibanUangPerJiwa || 40000))), 0);
  };
  // Isi otomatis (arahan Ubay 17 Des 2026): KK dipilih, jumlah jiwa
  // ketahuan, beras/uang langsung terisi sisa kewajiban keluarga itu.
  // Tetap bisa diubah manual untuk bayar sebagian atau lebih.
  const nominalOtomatis = (kkId: string, jiwa: number) => {
    const sisa = kkId ? Math.max(0, 1 - porsiKk(kkId)) : 1;
    const faktor = sisa > 0 ? sisa : 1;
    return {
      nominal_kg: String(Math.round(jiwa * (p.kewajibanKgPerJiwa || 2.5) * faktor * 100) / 100),
      nominal_uang: String(Math.round(jiwa * (p.kewajibanUangPerJiwa || 40000) * faktor)),
    };
  };
  const pilihKkSetoran = (kkId: string, baru = false) => {
    const jiwa = jiwaPerKk.get(kkId) || 1;
    setForm({
      ...form, ...(baru ? { id: "" } : {}), kk_id: kkId, jumlah_jiwa: jiwa,
      ...(kkId ? nominalOtomatis(kkId, jiwa) : { nominal_kg: "", nominal_uang: "" }),
    });
  };
  // Pembagian otomatis terisi sesuai jiwa KK (arahan Ubay 17 Des 2026):
  // beras = jiwa x jatah dasar x bobot asnaf x pro-rata stok (sama
  // dengan hitungan server), santunan = anak yatim x santunan,
  // uang = jiwa x kewajiban uang x bobot, tetap bisa diubah manual.
  const jatahSerah = (kkId: string) => {
    const k = kk.find((x) => x.id === kkId);
    const jiwa = jiwaPerKk.get(kkId) || 1;
    const yatim = anggota.filter((a) => a.kk_id === kkId && a.is_yatim).length;
    const kategori = k?.golongan_zakat === "amil" ? "amil" : String(k?.kategori_mustahiq || "");
    const bobot = p.bobotAsnaf?.[kategori] ?? 1;
    const proRata = ringkas?.faktorProRata ?? 1;
    return {
      jiwa, yatim, kategori, bobot, proRata,
      berasKg: Math.round(Math.min(ringkas?.stokBerasKg ?? Infinity, jiwa * (p.jatahKgPerJiwa || 2) * bobot * proRata) * 100) / 100,
      santunanRp: yatim * (p.santunanPerYatim || 50000),
      uangRp: Math.round(jiwa * (p.kewajibanUangPerJiwa || 40000) * bobot),
    };
  };
  const pilihPenerima = (kkId: string, tipe = serah.tipe) => {
    const j = kkId ? jatahSerah(kkId) : null;
    setSerah({ ...serah, kk_id: kkId, tipe,
      jumlah: !j ? "" : tipe === "zakat_beras" ? String(j.berasKg) : tipe === "santunan_uang" ? String(j.santunanRp) : String(j.uangRp) });
  };
  // Jalur yang sudah diterima KK ini untuk jenis yang dipilih.
  const jalurSudah = (kkId: string, tipe: string) =>
    ambil.filter((a) => a.kk_id === kkId && a.tipe === tipe && a.status !== "dibatalkan");
  const belumLunas = kk.filter((k) => k.golongan_zakat === "muzakki" && porsiKk(k.id) < 1);
  const mustahiq = kk.filter((k) => ["mustahiq", "amil"].includes(k.golongan_zakat));
  const cocok = (nama: string) => !cari.trim() || nama.toLowerCase().includes(cari.trim().toLowerCase());

  const tabs = [
    ["rekap", "Rekap"], ["setoran", "Catat Setoran"], ["pembagian", "Pembagian"],
    ["mal", "Zakat Mal"], ["infaq", "Infaq"], ["pengambilan", "Pengambilan"], ["pengaturan", "Pengaturan"],
  ] as const;

  return (
    <div style={{ minHeight: "100vh", background: "var(--warna-latar, #FAF7F1)", color: "var(--warna-teks)", fontFamily: "inherit" }}>
      {toast.msg && <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: toast.ok ? "var(--warna-utama-pekat)" : "var(--warna-bahaya)", color: "white", padding: "12px 24px", borderRadius: 99, zIndex: 999, fontSize: 14.5, fontWeight: 700, width: "max-content", maxWidth: "calc(100vw - 32px)", textAlign: "center", lineHeight: 1.45 }}>{toast.msg}</div>}
      <header style={{ background: "var(--warna-utama-pekat)", color: "#FFFDF8", padding: "22px 20px 44px", borderBottomLeftRadius: 24, borderBottomRightRadius: 24, marginBottom: -28 }}>
        <div style={{ maxWidth: 1000, margin: "0 auto" }}>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: "0.12em", opacity: 0.75 }}>ADMIN ZAKAT · CIBURIAL ECO DIGITAL</div>
          <h1 style={{ margin: "6px 0 4px", fontSize: 26.5 }}>Zakat {p.musim || tahun}</h1>
          <div style={{ fontSize: 14.5, opacity: 0.85 }}>Fitrah, mal, pembagian asnaf, dan stok dalam satu catatan. Terpisah dari dana dukungan.</div>
        </div>
      </header>

      <main style={{ maxWidth: 1000, margin: "0 auto", padding: "0 16px 40px", position: "relative" }}>
        <div style={{ display: "flex", gap: 8, overflowX: "auto", padding: "6px 2px 14px", position: "sticky", top: 0, zIndex: 5 }}>
          {tabs.map(([k, l]) => (
            <button key={k} onClick={() => setTab(k)} style={{ ...BTN, whiteSpace: "nowrap", background: tab === k ? "var(--warna-aksi)" : "var(--warna-permukaan)", color: tab === k ? "white" : "var(--warna-utama)", border: "1.5px solid var(--warna-garis)" }}>{l}</button>
          ))}
        </div>

        <div style={{ ...KARTU, display: "flex", gap: 12, alignItems: "end", flexWrap: "wrap", marginBottom: 16 }}>
          <label style={{ minWidth: 140 }}><span style={LS}>Tahun</span>
            <select value={tahun} onChange={(e) => setTahun(Number(e.target.value))} style={IS}>
              {[TAHUN_INI + 1, TAHUN_INI, TAHUN_INI - 1, TAHUN_INI - 2].map((t) => <option key={t} value={t}>{t}</option>)}
            </select></label>
          <div style={{ fontSize: 13.5, lineHeight: 1.6, flex: "1 1 260px" }}>
            Kewajiban {fmtKg(p.kewajibanKgPerJiwa || 2.5)} atau {fmtRp(p.kewajibanUangPerJiwa || 40000)} per jiwa.
            Jatah dasar {fmtKg(p.jatahKgPerJiwa || 2)} per jiwa, bobot asnaf dan pro-rata stok berlaku.
            {!data?.sqlSiap && <b> SQL zakat lengkap belum dijalankan, pengaturan dan zakat mal belum tersimpan.</b>}
          </div>
          <button style={BTN_LEMBUT} onClick={() => unduhCsv(`zakat-ciburial-${tahun}.csv`, [
            ["Kepala Keluarga", "RT", "Jenis", "Beras kg", "Uang Rp", "Infaq Rp", "Tanggal", "Sumber"],
            ...setoran.map((z) => [namaKk(z.kk_id), rtKk(z.kk_id), z.jenis, z.nominal_kg || 0, z.nominal_uang || 0, z.infaq_uang || 0, z.tgl_bayar || "", z.sumber || "manual"]),
            [], ["Zakat Mal", "", "Jenis", "", "Nominal Rp", "", "Tanggal", "Metode"],
            ...mal.map((m) => [m.nama, "", m.jenis, "", m.nominal, "", m.tgl_bayar || "", m.metode || ""]),
            [], ["Penyerahan", "RT", "Tipe", "Jumlah", "Asnaf", "Jalur", "Alasan jalur", "Amil", "Status", "Tanggal"],
            ...ambil.map((a) => [a.kk_id ? namaKk(a.kk_id) : labelJalur(a), a.kk_id ? rtKk(a.kk_id) : "", a.tipe, a.jumlah, a.kategori_asnaf || "", labelJalur(a), a.alasan || "", a.amil_nama || "", a.status || "aktif", a.tgl_ambil || ""]),
          ])}>Unduh CSV</button>
        </div>

        {!data ? <div style={KARTU}>Memuat data zakat...</div> : (<>
        {tab === "rekap" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              {[
                ["Beras terkumpul", fmtKg(ringkas.berasMasukKg)],
                ["Beras disalurkan", fmtKg(ringkas.berasKeluarKg)],
                ["Stok beras", fmtKg(ringkas.stokBerasKg)],
                ["Target jatah asnaf", fmtKg(ringkas.targetJatahKg)],
                ["Uang zakat fitrah", fmtRp(ringkas.uangFitrah)],
                ["Zakat mal", fmtRp(ringkas.uangMal)],
                ["Infaq terkumpul", fmtRp(ringkas.infaqMasuk)],
                ["Infaq tersalurkan", fmtRp(ringkas.infaqKeluar)],
                ["Saldo infaq", fmtRp(ringkas.saldoInfaq)],
                ["Sisa uang zakat", fmtRp(ringkas.sisaUang)],
              ].map(([l, v]) => (
                <div key={l} style={KARTU}><div style={LS}>{l}</div><div style={{ fontSize: 22.5, fontWeight: 900, color: "var(--warna-utama)" }}>{v}</div></div>
              ))}
            </div>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Pembagian per asnaf</h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.7 }}>Faktor pro-rata stok saat ini <b>{Math.round((ringkas.faktorProRata || 0) * 100)}%</b>. Selisih kewajiban dan jatah dasar menjadi cadangan amil/operasional penyaluran serta sisa stok yang tetap terlihat di rekap.</p>
              {(ringkas.perAsnaf ?? []).map((a: any) => (
                <div key={a.kategori} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderTop: "1px solid var(--warna-garis)", fontSize: 14.5 }}>
                  <span>{a.label}</span><b>{a.kk} KK · {a.jiwa} jiwa · bobot {a.bobot}</b>
                </div>
              ))}
              {!ringkas.perAsnaf?.length && <p>Belum ada mustahiq terdaftar.</p>}
            </div>
            <div style={KARTU}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <h3 style={{ margin: 0 }}>Riwayat setoran</h3>
                <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari kepala keluarga" style={{ ...IS, maxWidth: 280 }} />
              </div>
              {setoran.filter((z) => cocok(namaKk(z.kk_id))).map((z) => (
                <div key={z.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                  <div><b>{namaKk(z.kk_id)}</b><div style={{ fontSize: 12.5, opacity: 0.7 }}>RT {rtKk(z.kk_id)} · {z.tgl_bayar} · {z.sumber || "manual"}</div></div>
                  <b>{z.jenis === "beras" ? fmtKg(z.nominal_kg) : fmtRp(z.nominal_uang)}{z.infaq_uang > 0 ? ` + infaq ${fmtRp(z.infaq_uang)}` : ""}</b>
                  <div style={{ display: "flex", gap: 6 }}>
                    <button style={BTN_LEMBUT} onClick={() => { setForm({ ...z, nominal_kg: z.nominal_kg || "", nominal_uang: z.nominal_uang || "", infaq_uang: z.infaq_uang || "" }); setTab("setoran"); }}>Ubah</button>
                    <button style={BTN_BAHAYA} onClick={() => { const alasan = prompt("Alasan menghapus setoran ini? Data lama dan alasan tercatat di audit."); if (alasan) aksi({ aksi: "hapus_setoran", id: z.id, alasan }); }}>Hapus</button>
                  </div>
                </div>
              ))}
              {!setoran.length && <p>Belum ada setoran tahun ini.</p>}
            </div>
          </div>
        )}

        {tab === "setoran" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>{form.id ? "Ubah setoran" : "Catat setoran fitrah"}</h3>
              <label><span style={LS}>Kepala keluarga</span>
                <select value={form.kk_id} onChange={(e) => pilihKkSetoran(e.target.value)} style={IS}>
                  <option value="">Pilih KK</option>
                  {kk.map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt}){porsiKk(k.id) >= 1 ? " · lunas" : ""}</option>)}
                </select></label>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 12 }}>
                <label><span style={LS}>Jiwa</span><input type="number" min="1" value={form.jumlah_jiwa} onChange={(e) => { const jiwa = Number(e.target.value) || 0; setForm({ ...form, jumlah_jiwa: e.target.value, ...(jiwa > 0 ? nominalOtomatis(form.kk_id, jiwa) : {}) }); }} style={IS} /></label>
                <label><span style={LS}>Media</span><select value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value })} style={IS}><option value="beras">Beras</option><option value="uang">Uang</option></select></label>
                {form.jenis === "beras"
                  ? <label><span style={LS}>Beras diterima (kg)</span><input type="number" step="0.1" min="0" value={form.nominal_kg} onChange={(e) => setForm({ ...form, nominal_kg: e.target.value })} style={IS} /></label>
                  : <label><span style={LS}>Uang diterima (Rp)</span><input type="number" min="0" value={form.nominal_uang} onChange={(e) => setForm({ ...form, nominal_uang: e.target.value })} style={IS} /></label>}
                <label><span style={LS}>Infaq tambahan (Rp)</span><input type="number" min="0" value={form.infaq_uang} onChange={(e) => setForm({ ...form, infaq_uang: e.target.value })} style={IS} /></label>
                <label><span style={LS}>Tanggal bayar</span><input type="date" value={form.tgl_bayar} onChange={(e) => setForm({ ...form, tgl_bayar: e.target.value })} style={IS} /></label>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                {form.kk_id ? <>Kewajiban {form.jumlah_jiwa} jiwa: <b>{fmtKg((Number(form.jumlah_jiwa) || 0) * (p.kewajibanKgPerJiwa || 2.5))}</b> atau <b>{fmtRp((Number(form.jumlah_jiwa) || 0) * (p.kewajibanUangPerJiwa || 40000))}</b>
                  {porsiKk(form.kk_id) >= 1 ? ", keluarga ini sudah lunas" : porsiKk(form.kk_id) > 0 ? `, sudah terbayar ${Math.round(porsiKk(form.kk_id) * 100)}% jadi yang terisi sisa kewajibannya` : ", terisi otomatis di atas"}. </> : null}
                Ubah manual bila yang diterima sebagian atau lebih. Kwitansi WA pribadi terkirim ke keluarga.
              </p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button disabled={sibuk} style={BTN} onClick={async () => {
                  if (await aksi({ aksi: form.id ? "ubah_setoran" : "setoran", ...form })) setForm({ id: "", kk_id: "", jumlah_jiwa: 1, jenis: "beras", nominal_kg: "", nominal_uang: "", infaq_uang: "", tgl_bayar: hariWib() });
                }}>Simpan setoran</button>
                {form.id && <button style={BTN_LEMBUT} onClick={() => setForm({ id: "", kk_id: "", jumlah_jiwa: 1, jenis: "beras", nominal_kg: "", nominal_uang: "", infaq_uang: "", tgl_bayar: hariWib() })}>Batal ubah</button>}
              </div>
            </div>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Muzakki belum lunas ({belumLunas.length})</h3>
              {belumLunas.map((k) => (
                <button key={k.id} onClick={() => pilihKkSetoran(k.id, true)}
                  style={{ display: "flex", width: "100%", justifyContent: "space-between", padding: "12px 0", border: "none", borderTop: "1px solid var(--warna-garis)", background: "transparent", color: "inherit", cursor: "pointer", fontSize: 14.5, textAlign: "left" }}>
                  <span><b>{k.kepala_keluarga}</b><br /><small>RT {k.rt} · {jiwaPerKk.get(k.id) || 1} jiwa</small></span>
                  <b>{Math.round(porsiKk(k.id) * 100)}%</b>
                </button>
              ))}
              {!belumLunas.length && <p>Semua muzakki terdaftar sudah lunas.</p>}
            </div>
          </div>
        )}

        {tab === "pembagian" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Serahkan jatah</h3>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                <label><span style={LS}>Jalur pembagian</span><select value={serah.jalur} onChange={(e) => {
                  const jalur = e.target.value;
                  // Jalur tanpa KK: penerima dikosongkan, jumlah manual.
                  setSerah(TANPA_KK.includes(jalur)
                    ? { ...serah, jalur, kk_id: "", jumlah: "" }
                    : { ...serah, jalur, judul: "" });
                }} style={IS}>
                  {JALUR.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select></label>
                {!TANPA_KK.includes(serah.jalur) && (
                <label><span style={LS}>Penerima (atas nama KK)</span><select value={serah.kk_id} onChange={(e) => pilihPenerima(e.target.value)} style={IS}>
                  <option value="">{serah.jalur === "utama" ? "Pilih mustahiq/amil" : "Pilih KK penerima"}</option>
                  {(serah.jalur === "utama" ? mustahiq : kk).map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt}) · {k.golongan_zakat === "amil" ? "Amil" : k.golongan_zakat === "mustahiq" ? labelAsnaf(k.kategori_mustahiq) : k.golongan_zakat || "netral"}</option>)}
                </select></label>)}
                <label><span style={LS}>Jenis</span><select value={serah.tipe} onChange={(e) => TANPA_KK.includes(serah.jalur)
                  ? setSerah({ ...serah, tipe: e.target.value })
                  : pilihPenerima(serah.kk_id, e.target.value)} style={IS}>
                  <option value="zakat_beras">Beras zakat</option><option value="santunan_uang">Santunan yatim</option><option value="zakat_uang">Uang zakat</option>
                </select></label>
                <label><span style={LS}>{serah.tipe === "zakat_beras" ? "Beras diserahkan (kg)" : "Uang diserahkan (Rp)"}</span>
                  <input type="number" step="any" min="0" value={serah.jumlah} onChange={(e) => setSerah({ ...serah, jumlah: e.target.value })} style={IS} /></label>
                {TANPA_KK.includes(serah.jalur) && <label><span style={LS}>Judul catatan</span>
                  <input value={serah.judul} onChange={(e) => setSerah({ ...serah, judul: e.target.value })}
                    placeholder={serah.jalur === "setoran_desa" ? "Mis. Setoran ke Desa Hanjuang" : "Judul bebas, mis. Bantuan guru ngaji"} style={IS} /></label>}
                <label><span style={LS}>Alasan jalur{serah.jalur === "utama" ? " (boleh kosong)" : ""}</span>
                  <input value={serah.alasan_jalur} onChange={(e) => setSerah({ ...serah, alasan_jalur: e.target.value })}
                    placeholder={TANPA_KK.includes(serah.jalur) ? "Kenapa penyerahan ini dicatat" : "Mis. anaknya rajin bantu masjid, jadi panitia"} style={IS} /></label>
                <label><span style={LS}>Nama amil</span><input value={serah.amil_nama} onChange={(e) => setSerah({ ...serah, amil_nama: e.target.value })} style={IS} /></label>
              </div>
              <p style={{ fontSize: 13.5, lineHeight: 1.6 }}>
                {serah.kk_id ? (() => { const j = jatahSerah(serah.kk_id); return <>
                  {j.jiwa} jiwa{j.kategori ? ` · ${labelAsnaf(j.kategori)} bobot ${j.bobot}` : ""}: jatah terisi otomatis{" "}
                  <b>{serah.tipe === "zakat_beras" ? `${fmtKg(j.berasKg)} beras` : serah.tipe === "santunan_uang" ? `${fmtRp(j.santunanRp)} santunan (${j.yatim} anak yatim)` : `${fmtRp(j.uangRp)} uang`}</b>
                  {serah.tipe === "zakat_beras" ? ` (jatah dasar ${fmtKg(p.jatahKgPerJiwa || 2)}/jiwa, pro-rata stok ${Math.round(j.proRata * 100)}%)` : serah.tipe === "zakat_uang" ? ", ubah manual bila perlu" : ""}.{" "}
                </>; })() : null}
                {TANPA_KK.includes(serah.jalur)
                  ? "Jalur ini tanpa penerima KK: cukup judul, alasan, jumlah manual, dan nama amil. "
                  : ""}
                Server menjaga stok dan saldo, mencatat amil{TANPA_KK.includes(serah.jalur) ? "." : ", lalu mengirim tanda terima WA pribadi."}
                {serah.kk_id && jalurSudah(serah.kk_id, serah.tipe).length > 0 && <>
                  {" "}KK ini sudah menerima jenis ini {jalurSudah(serah.kk_id, serah.tipe).length} jalur
                  ({jalurSudah(serah.kk_id, serah.tipe).map((a) => labelJalur(a)).join(", ")}).
                  Dobel atau tripel boleh, pilih jalur tambahannya dan isi alasannya supaya tiap jalur jelas.
                </>}
              </p>
              <button disabled={sibuk} style={BTN} onClick={async () => {
                if (await aksi({ aksi: "serahkan", ...serah })) setSerah({ ...serah, judul: "", alasan_jalur: "", ...(TANPA_KK.includes(serah.jalur) ? { jumlah: "" } : {}) });
              }}>Catat penyerahan</button>
            </div>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Golongan dan kategori asnaf</h3>
              <input type="search" value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari kepala keluarga" style={{ ...IS, marginBottom: 12 }} />
              {kk.filter((k) => cocok(k.kepala_keluarga)).map((k) => (
                <div key={k.id} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--warna-garis)" }}>
                  <div><b>{k.kepala_keluarga}</b><div style={{ fontSize: 12.5, opacity: 0.7 }}>RT {k.rt} · {jiwaPerKk.get(k.id) || 1} jiwa</div></div>
                  <select aria-label={`Golongan ${k.kepala_keluarga}`} value={k.golongan_zakat || "netral"}
                    onChange={(e) => aksi({ aksi: "kategori", kk_id: k.id, golongan: e.target.value, kategori: k.kategori_mustahiq || "miskin" })} style={IS}>
                    <option value="muzakki">Muzakki</option><option value="mustahiq">Mustahiq</option>
                    <option value="amil">Amil</option><option value="netral">Netral</option>
                  </select>
                  {k.golongan_zakat === "mustahiq" && (
                    <select aria-label={`Asnaf ${k.kepala_keluarga}`} value={k.kategori_mustahiq || ""}
                      onChange={(e) => aksi({ aksi: "kategori", kk_id: k.id, golongan: "mustahiq", kategori: e.target.value })} style={IS}>
                      <option value="">Pilih asnaf</option>
                      {ASNAF.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                    </select>
                  )}
                </div>
              ))}
            </div>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Santunan anak yatim</h3>
              <select value={kkYatim} onChange={(e) => setKkYatim(e.target.value)} style={IS}>
                <option value="">Pilih KK</option>
                {kk.map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt})</option>)}
              </select>
              {anggota.filter((a) => a.kk_id === kkYatim).map((a) => (
                <div key={a.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--warna-garis)" }}>
                  <b>{a.nama}</b>
                  <button style={a.is_yatim ? BTN : BTN_LEMBUT} onClick={() => aksi({ aksi: "yatim", anggota_id: a.id, is_yatim: !a.is_yatim })}>
                    {a.is_yatim ? "Terdata yatim" : "Tandai yatim"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "mal" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Catat zakat mal dan lainnya</h3>
              <div style={{ display: "grid", gap: 12 }}>
                <label><span style={LS}>Jenis</span><select value={formMal.jenis} onChange={(e) => setFormMal({ ...formMal, jenis: e.target.value })} style={IS}>
                  <option value="mal">Zakat mal</option><option value="profesi">Zakat profesi</option>
                  <option value="perdagangan">Zakat perdagangan</option><option value="fidyah">Fidyah</option>
                  <option value="kafarat">Kafarat</option><option value="infaq">Infaq</option>
                </select></label>
                <label><span style={LS}>Keluarga (boleh kosong)</span><select value={formMal.kk_id} onChange={(e) => setFormMal({ ...formMal, kk_id: e.target.value })} style={IS}>
                  <option value="">Bukan warga terdata / anonim</option>
                  {kk.map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt})</option>)}
                </select></label>
                <label><span style={LS}>Nama pembayar</span><input value={formMal.nama} onChange={(e) => setFormMal({ ...formMal, nama: e.target.value })} style={IS} /></label>
                <label><span style={LS}>Nominal (Rp)</span><input type="number" value={formMal.nominal} onChange={(e) => setFormMal({ ...formMal, nominal: e.target.value })} style={IS} /></label>
                <label><span style={LS}>Metode</span><select value={formMal.metode} onChange={(e) => setFormMal({ ...formMal, metode: e.target.value })} style={IS}>
                  <option value="tunai">Tunai</option><option value="transfer">Transfer</option><option value="qris">QRIS</option>
                </select></label>
                <label><span style={LS}>Tanggal</span><input type="date" value={formMal.tgl_bayar} onChange={(e) => setFormMal({ ...formMal, tgl_bayar: e.target.value })} style={IS} /></label>
                <button disabled={sibuk} style={BTN} onClick={async () => {
                  if (await aksi({ aksi: "mal", ...formMal })) setFormMal({ kk_id: "", nama: "", jenis: "mal", nominal: "", metode: "tunai", tgl_bayar: hariWib(), catatan: "" });
                }}>Simpan zakat mal</button>
              </div>
            </div>
            <div style={KARTU}>
              <h3 style={{ marginTop: 0 }}>Riwayat zakat mal</h3>
              {mal.map((m) => (
                <div key={m.id} style={{ display: "flex", justifyContent: "space-between", padding: "12px 0", borderTop: "1px solid var(--warna-garis)", fontSize: 14.5 }}>
                  <span><b>{m.nama}</b><br /><small>{m.jenis} · {m.tgl_bayar} · {m.metode}</small></span><b>{fmtRp(m.nominal)}</b>
                </div>
              ))}
              {!mal.length && <p>Belum ada zakat mal tercatat.</p>}
            </div>
          </div>
        )}

        {tab === "infaq" && (
          <div style={{ display: "grid", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 12 }}>
              {[["Infaq terkumpul", fmtRp(ringkas.infaqMasuk)], ["Infaq tersalurkan", fmtRp(ringkas.infaqKeluar)], ["Saldo infaq", fmtRp(ringkas.saldoInfaq)]].map(([l, v]) => (
                <div key={l} style={KARTU}><div style={LS}>{l}</div><div style={{ fontSize: 22.5, fontWeight: 900, color: "var(--warna-utama)" }}>{v}</div></div>
              ))}
            </div>
            {!data?.infaqSqlSiap && <div style={KARTU}><b>Penyimpanan infaq belum siap.</b> Hubungi Admin Utama supaya menu ini bisa menyimpan.</div>}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
              <div style={KARTU}>
                <h3 style={{ marginTop: 0 }}>{formInfaq.id ? "Ubah catatan infaq" : "Catat infaq"}</h3>
                <div style={{ display: "grid", gap: 12 }}>
                  <label><span style={LS}>Arah</span><select value={formInfaq.arah} onChange={(e) => setFormInfaq({ ...formInfaq, arah: e.target.value })} style={IS}>
                    <option value="masuk">Infaq masuk</option><option value="keluar">Penyaluran infaq</option>
                  </select></label>
                  <label><span style={LS}>{formInfaq.arah === "masuk" ? "Keluarga pemberi (boleh kosong)" : "Keluarga penerima (boleh kosong)"}</span>
                    <select value={formInfaq.kk_id} onChange={(e) => setFormInfaq({ ...formInfaq, kk_id: e.target.value, nama: e.target.value ? namaKk(e.target.value) : formInfaq.nama })} style={IS}>
                      <option value="">Bukan warga terdata / anonim</option>
                      {kk.map((k) => <option key={k.id} value={k.id}>{k.kepala_keluarga} (RT {k.rt})</option>)}
                    </select></label>
                  <label><span style={LS}>{formInfaq.arah === "masuk" ? "Nama pemberi" : "Nama penerima"}</span>
                    <input value={formInfaq.nama} onChange={(e) => setFormInfaq({ ...formInfaq, nama: e.target.value })} placeholder="Hamba Allah bila anonim" style={IS} /></label>
                  <label><span style={LS}>Nominal (Rp)</span><input type="number" min="0" value={formInfaq.nominal} onChange={(e) => setFormInfaq({ ...formInfaq, nominal: e.target.value })} style={IS} /></label>
                  <label><span style={LS}>Peruntukan</span><input value={formInfaq.peruntukan} onChange={(e) => setFormInfaq({ ...formInfaq, peruntukan: e.target.value })} placeholder="Mis. santunan, kegiatan masjid, bantuan warga" style={IS} /></label>
                  {formInfaq.arah === "keluar" && <label><span style={LS}>Nama penyalur</span><input value={formInfaq.penyalur} onChange={(e) => setFormInfaq({ ...formInfaq, penyalur: e.target.value })} style={IS} /></label>}
                  <label><span style={LS}>Metode</span><select value={formInfaq.metode} onChange={(e) => setFormInfaq({ ...formInfaq, metode: e.target.value })} style={IS}>
                    <option value="tunai">Tunai</option><option value="transfer">Transfer</option><option value="qris">QRIS</option>
                  </select></label>
                  <label><span style={LS}>Tanggal</span><input type="date" value={formInfaq.tgl} onChange={(e) => setFormInfaq({ ...formInfaq, tgl: e.target.value })} style={IS} /></label>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button disabled={sibuk} style={BTN} onClick={async () => {
                      if (await aksi({ aksi: formInfaq.id ? "ubah_infaq" : "infaq", ...formInfaq })) setFormInfaq(formInfaqKosong);
                    }}>{formInfaq.arah === "masuk" ? "Simpan infaq masuk" : "Simpan penyaluran"}</button>
                    {formInfaq.id && <button style={BTN_LEMBUT} onClick={() => setFormInfaq(formInfaqKosong)}>Batal ubah</button>}
                  </div>
                  <p style={{ fontSize: 13.5, lineHeight: 1.6, margin: 0 }}>Saldo infaq terpisah dari uang zakat dan dijaga server. Ringkasan publik di halaman Zakat hanya total terkumpul, tersalurkan, dan sisa, tanpa nama penerima.</p>
                </div>
              </div>
              <div style={KARTU}>
                <h3 style={{ marginTop: 0 }}>Riwayat infaq</h3>
                {infaqRows.map((r) => (
                  <div key={r.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap" }}>
                    <div><b>{r.nama}</b>
                      <div style={{ fontSize: 12.5, opacity: 0.7 }}>{r.arah === "masuk" ? "Masuk" : "Penyaluran"} · {r.tgl} · {r.metode}{r.peruntukan ? ` · ${r.peruntukan}` : ""}{r.penyalur ? ` · penyalur ${r.penyalur}` : ""}</div></div>
                    <b style={{ color: r.arah === "masuk" ? "var(--warna-utama)" : "var(--warna-bahaya)" }}>{r.arah === "masuk" ? "+" : "−"}{fmtRp(r.nominal)}</b>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button style={BTN_LEMBUT} onClick={() => setFormInfaq({ ...formInfaqKosong, ...r, kk_id: r.kk_id || "", peruntukan: r.peruntukan || "", penyalur: r.penyalur || "", catatan: r.catatan || "" })}>Ubah</button>
                      <button style={BTN_BAHAYA} onClick={() => { const alasan = prompt("Alasan menghapus catatan infaq ini? Data lama dan alasan tercatat di audit."); if (alasan) aksi({ aksi: "hapus_infaq", id: r.id, alasan }); }}>Hapus</button>
                    </div>
                  </div>
                ))}
                {!infaqRows.length && <p>Belum ada catatan infaq di menu ini. Infaq tambahan dari setoran fitrah tetap terhitung di saldo.</p>}
              </div>
            </div>
          </div>
        )}

        {tab === "pengambilan" && (
          <div style={KARTU}>
            <h3 style={{ marginTop: 0 }}>Catatan penyerahan</h3>
            {ambil.map((a) => (
              <div key={a.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", padding: "12px 0", borderTop: "1px solid var(--warna-garis)", flexWrap: "wrap", opacity: a.status === "dibatalkan" ? 0.55 : 1 }}>
                <div><b>{a.kk_id ? namaKk(a.kk_id) : labelJalur(a)}</b>
                  <div style={{ fontSize: 12.5, opacity: 0.75 }}>
                    {a.tipe === "zakat_beras" ? "Beras zakat" : a.tipe === "santunan_uang" ? "Santunan yatim" : "Uang zakat"}
                    {a.kategori_asnaf ? ` · ${labelAsnaf(a.kategori_asnaf)}` : ""}
                    {` · jalur ${labelJalur(a)}`}{a.alasan ? ` (${a.alasan})` : ""}
                    {a.amil_nama ? ` · amil ${a.amil_nama}` : ""} · {a.status || "aktif"}
                    {a.alasan_batal ? ` · batal: ${a.alasan_batal}` : ""}
                  </div></div>
                <b>{a.tipe === "zakat_beras" ? fmtKg(a.jumlah) : fmtRp(a.jumlah)}</b>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {a.status !== "dibatalkan" && (
                    <button style={BTN_LEMBUT} onClick={() => setEditSerah({ id: a.id, tipe: a.tipe, jumlah: a.jumlah, amil_nama: a.amil_nama || "", alasan: "", jalur: a.jalur || "utama", judul: a.judul || "", alasan_jalur: a.alasan || "" })}>Ubah</button>
                  )}
                  {a.status !== "dibatalkan" && (
                    <button style={BTN_BAHAYA} onClick={() => {
                      const alasan = prompt("Alasan pembatalan penyerahan:");
                      if (alasan) aksi({ aksi: "batal_serahkan", id: a.id, alasan });
                    }}>Batalkan</button>
                  )}
                  <button style={BTN_BAHAYA} onClick={() => {
                    const alasan = prompt("Alasan menghapus catatan pembagian ini? Data lama dan alasan tercatat di audit.");
                    if (alasan) aksi({ aksi: "hapus_serahkan", id: a.id, alasan });
                  }}>Hapus</button>
                </div>
                {editSerah?.id === a.id && (
                  <div style={{ flexBasis: "100%", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10, paddingTop: 10 }}>
                    <label><span style={LS}>{a.tipe === "zakat_beras" ? "Beras diserahkan (kg)" : "Uang diserahkan (Rp)"}</span>
                      <input type="number" step="any" min="0" value={editSerah.jumlah} onChange={(e) => setEditSerah({ ...editSerah, jumlah: e.target.value })} style={IS} /></label>
                    <label><span style={LS}>Nama amil</span>
                      <input value={editSerah.amil_nama} onChange={(e) => setEditSerah({ ...editSerah, amil_nama: e.target.value })} style={IS} /></label>
                    <label><span style={LS}>Jalur pembagian</span>
                      <select value={editSerah.jalur} onChange={(e) => setEditSerah({ ...editSerah, jalur: e.target.value })} style={IS}>
                        {JALUR.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select></label>
                    {TANPA_KK.includes(editSerah.jalur) && <label><span style={LS}>Judul catatan</span>
                      <input value={editSerah.judul} onChange={(e) => setEditSerah({ ...editSerah, judul: e.target.value })} placeholder="Judul bebas catatan ini" style={IS} /></label>}
                    <label><span style={LS}>Alasan jalur</span>
                      <input value={editSerah.alasan_jalur} onChange={(e) => setEditSerah({ ...editSerah, alasan_jalur: e.target.value })}
                        placeholder={TANPA_KK.includes(editSerah.jalur) ? "Kenapa penyerahan ini dicatat" : "Kenapa KK ini menerima jalur ini"} style={IS} /></label>
                    <label><span style={LS}>Alasan perubahan</span>
                      <input value={editSerah.alasan} onChange={(e) => setEditSerah({ ...editSerah, alasan: e.target.value })} placeholder="Wajib, tercatat di audit" style={IS} /></label>
                    <div style={{ display: "flex", gap: 6, alignItems: "end" }}>
                      <button disabled={sibuk} style={BTN} onClick={async () => { if (await aksi({ aksi: "ubah_serahkan", ...editSerah })) setEditSerah(null); }}>Simpan perubahan</button>
                      <button style={BTN_LEMBUT} onClick={() => setEditSerah(null)}>Batal</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {!ambil.length && <p>Belum ada penyerahan tahun ini.</p>}
            {!!data.audit?.length && <>
              <h3>Audit terakhir</h3>
              {data.audit.slice(0, 20).map((a: any) => (
                <div key={a.id} style={{ fontSize: 13.5, padding: "8px 0", borderTop: "1px solid var(--warna-garis)" }}>
                  {new Date(a.created_at).toLocaleString("id-ID")} · {a.aksi} · {a.oleh}
                </div>
              ))}
            </>}
          </div>
        )}

        {tab === "pengaturan" && atur && (
          <div style={KARTU}>
            <h3 style={{ marginTop: 0 }}>Pengaturan musim {tahun}</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
              {([
                ["musim", "Nama musim", "text"], ["kewajibanKgPerJiwa", "Kewajiban kg per jiwa", "number"],
                ["kewajibanUangPerJiwa", "Kewajiban Rp per jiwa", "number"], ["jatahKgPerJiwa", "Jatah dasar kg per jiwa", "number"],
                ["santunanPerYatim", "Santunan per yatim (Rp)", "number"], ["hargaEmasPerGram", "Harga emas per gram (Rp)", "number"],
                ["nisabEmasGram", "Nisab emas (gram)", "number"], ["persenAmil", "Persen amil", "number"],
                ["penerimaanMulai", "Penerimaan mulai", "date"], ["penerimaanSelesai", "Penerimaan selesai", "date"],
                ["pembagianTanggal", "Tanggal pembagian", "date"],
              ] as const).map(([k, l, tipe]) => (
                <label key={k}><span style={LS}>{l}</span>
                  <input type={tipe} step="any" inputMode={tipe === "number" ? "decimal" : undefined} value={atur[k] ?? ""} onFocus={(e) => e.target.select()} onChange={(e) => setAtur({ ...atur, [k]: e.target.value })} style={IS} /></label>
              ))}
            </div>
            <h4>Bobot asnaf</h4>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12 }}>
              {ASNAF.map(([v, l]) => (
                <label key={v}><span style={LS}>{l}</span>
                  <input type="number" step="0.05" min="0" inputMode="decimal" value={atur.bobotAsnaf?.[v] ?? ""}
                    onFocus={(e) => e.target.select()} onChange={(e) => setAtur({ ...atur, bobotAsnaf: { ...atur.bobotAsnaf, [v]: e.target.value } })} style={IS} /></label>
              ))}
            </div>
            <p style={{ fontSize: 13.5, lineHeight: 1.7 }}>Harga emas bawaan Rp2.483.000 per gram (Antam Logam Mulia, 16 Desember 2026); ubah bila harga terbaru berbeda.</p>
            <p style={{ fontSize: 13.5, lineHeight: 1.7 }}>Pengingat WA muzakki terkirim H-3, H-1, dan hari terakhir penerimaan. Mustahiq diingatkan H-1 dan hari pembagian.</p>
            <button disabled={sibuk} style={BTN} onClick={() => aksi({ aksi: "pengaturan", pengaturan: atur })}>Simpan pengaturan</button>
          </div>
        )}
        </>)}
      </main>
    </div>
  );
}
