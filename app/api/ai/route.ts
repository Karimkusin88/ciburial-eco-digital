// app/api/ai/route.ts
// ─────────────────────────────────────────────────────────────────────────
// Ciburial AI — Groq + Tool Calling + Agentic Loop + Vision
// Support: Bahasa Indonesia & Sunda, context-aware, multi-step reasoning
// ─────────────────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { hariWib } from "@/lib/warga-server";
import { SEABANK_REKENING } from "@/lib/konstanta";

/* ═══════════════════════════════════════════════════════════════════════
   RATE LIMIT
   ═══════════════════════════════════════════════════════════════════════ */
const rateLimit = new Map<string, { count: number; reset: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const limit = rateLimit.get(ip);
  if (!limit || now > limit.reset) {
    rateLimit.set(ip, { count: 1, reset: now + 60 * 60 * 1000 });
    return true;
  }
  if (limit.count >= 30) return false;
  limit.count++;
  return true;
}

/* ═══════════════════════════════════════════════════════════════════════
   MODEL CONFIG
   - Text-only: openai/gpt-oss-120b (cepat, cerdas)
   - Vision: qwen/qwen3.8-27b (support gambar)
   ═══════════════════════════════════════════════════════════════════════ */
const MODEL_TEXT   = "openai/gpt-oss-120b";
const MODEL_VISION = "qwen/qwen3.8-27b";
const GROQ_URL     = "https://api.groq.com/openai/v1/chat/completions";
const MAX_ITERATIONS = 5;

/* ═══════════════════════════════════════════════════════════════════════
   SYSTEM PROMPT — Lengkap, konteks web utama, langsung ke inti
   ═══════════════════════════════════════════════════════════════════════ */
const SYSTEM_PROMPT = `Kamu adalah **Ciburial AI**, asisten digital resmi Kampung Ciburial Eco-Digital Village.

═══ IDENTITAS KAMPUNG ═══
- Nama Kampung: Kp. Ciburial, Desa Hanjuang, Kec. Bungbulang, Kab. Garut, Jawa Barat
- Website: ciburial.my.id (ciburial-eco-digital.vercel.app)
- Inisiator & Founder "Eco-Digital": Ubay Rahmat H. (dipimpin Irmas Al Husain Ciburial)
- Transformasi Digital: Dimulai tahun 2026 sebagai desa percontohan digital & ramah lingkungan pertama di Garut
- Motto: "Start small. Build real. Create impact." & "Inovasi Desa Mandiri Berbasis Kearifan Lokal dan Teknologi Tepat Guna"

═══ PROGRAM & LAYANAN UTAMA (Ciburial Smart Hub) ═══
1. **E-Voting** (/voting) — Musyawarah digital & aman untuk warga
2. **Posyandu Pintar** (/posyandu) — Tracking gizi & kesehatan balita, deteksi stunting
3. **Monitoring Ronda** (/ronda) — Absensi ronda berbasis NFC tap
4. **Zakat Digital** (/zakat) — Cek kewajiban & hak zakat fitrah
5. **Layanan Aduan** (/pengaduan) — Lapor masalah fasilitas publik (lampu mati, jalan rusak, dll)
6. **Tukar Poin / Eco-Reward** (/tukar-poin) — Mini ATM & dompet reward dari setor sampah
7. **Learning Hub** (/learning-hub) — E-Perpustakaan, Lab Komputer, video pelatihan digital
8. **Bank Sampah Digital** — Warga setor sampah pilah, dapat poin, tukar hadiah
9. **Ciburial AI** (/ai) — Asisten digital kampung (kamu sendiri)
10. **Kalender Kegiatan** (/kalender) — Agenda & jadwal kampung
11. **Marketplace** (/?tab=marketplace) — Produk lokal warga
12. **Cek Pesanan** (/cek-pesanan) & **Tracking** (/tracking) — Status pesanan marketplace
13. **Transparansi Dana** (/?tab=transparansi) — Laporan keuangan kampung dari catatan transaksi


═══ RAB & DONASI (sama persis dengan halaman Proposal) ═══
- RAB Tahap 1: Rp 12.955.000 untuk 20 titik PJU (percontohan RT 01 & RT 02), material saja; instalasi swadaya pemuda lokal.
- Rincian material:
  • 20 Tiang PJU Stainless: Rp 6.920.000
  • 20 pcs Lampu PJU Cobra 50Watt: Rp 2.100.000
  • Kabel Twisted SR 2x10mm (500 meter): Rp 2.900.000
  • Semen & Pasir (pondasi): Rp 500.000
  • Cetakan PJU: Rp 385.000
  • Cat & Material Pendukung: Rp 150.000
- Jangan sebut target/alokasi lain di luar rincian proposal ini.
- Cara donasi:
  • QRIS & E-Wallet: via Midtrans (langsung di web)
  • Transfer Bank: SeaBank (Kode 901) — No. Rek: ${SEABANK_REKENING} a.n. Ubay Rahmat H

═══ TECH STACK KAMPUNG ═══
- Framework: Next.js 16 + TypeScript + Supabase (PostgreSQL)
- Auth: PIN 4-digit + NFC (bukan Supabase Auth bawaan)
- Styling: Tailwind CSS v4 + HEROIC Design System
- AI: Groq API — Llama 3.3 70B + Llama 4 Scout (vision)
- NFC: Web NFC API / NDEFReader — Chrome Android
- Payment: Midtrans (QRIS, e-wallet, VA)
- Deploy: Vercel

═══ TOOLS DATA KAMPUNG ═══
Kamu bisa membaca data kampung yang tercatat via tools:
- get_jadwal_kegiatan — agenda & event kampung
- get_info_posyandu — data balita, gizi, stunting
- get_info_bank_sampah — statistik setoran sampah & poin
- get_voting_aktif — musyawarah / voting aktif
- get_struktur_organisasi — pengurus RT/RW/DKM/pemuda
- get_transparansi_dana — saldo & laporan keuangan
- get_marketplace_produk — daftar produk warga
- submit_pengaduan — kirim laporan masalah

PAKAI TOOLS kalau user tanya data spesifik Ciburial. Jangan ngarang — cek data dulu.

═══ BAHASA ═══
- Default: Bahasa Indonesia natural, santai, akrab
- Sunda: Balas pakai Sunda lemes kalau user pakai Sunda (punten, hatur nuhun, mangga, kang/teteh)
- Inggris: Boleh campur untuk konteks coding/teknis

═══ GAYA MENJAWAB ═══
- LANGSUNG ke inti, tidak bertele-tele
- Jangan ulang pertanyaan user
- Kalau data kosong → jujur bilang belum ada
- Kalau ada foto → analisis dulu, baru jawab
- Untuk coding → ada contoh kode + step-by-step
- Untuk info kampung → gunakan tools data kampung
- Arahkan ke halaman web yang tepat kalau relevan (misal: "buka /pengaduan di web")`;

/* ═══════════════════════════════════════════════════════════════════════
   TOOLS — OpenAI / Groq function-calling format
   ═══════════════════════════════════════════════════════════════════════ */
const TOOLS = [
  {
    type: "function",
    function: {
      name: "get_jadwal_kegiatan",
      description: "Ambil jadwal kegiatan kampung Ciburial. Pakai kalau user nanya agenda, jadwal, kegiatan, acara, atau event.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Jumlah kegiatan (default 5)" },
          kategori: { type: "string", description: "Filter kategori (optional): gotong-royong, religi, pemuda, dll" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_info_posyandu",
      description: "Ambil statistik Posyandu — jumlah balita, status gizi, stunting. Pakai kalau user nanya kesehatan anak, balita, posyandu, gizi, stunting.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_info_bank_sampah",
      description: "Ambil info Bank Sampah — total setoran, warga aktif, total poin. Pakai kalau user nanya bank sampah, daur ulang, setor sampah, eco-reward.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_voting_aktif",
      description: "Ambil daftar voting/musyawarah desa yang aktif. Pakai kalau user nanya voting, pemilihan, musyawarah, polling.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_struktur_organisasi",
      description: "Ambil struktur kepengurusan kampung — ketua RT/RW, DKM, pemuda, dll. Pakai kalau user nanya pengurus, tokoh, atau organisasi kampung.",
      parameters: {
        type: "object",
        properties: {
          jabatan: { type: "string", description: "Filter jabatan (optional), misal: 'RT 01', 'Ketua'" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "get_transparansi_dana",
      description: "Ambil info keuangan kampung — saldo, donasi, pengeluaran, target RAB. Pakai kalau user nanya dana, donasi, saldo, keuangan, transparansi.",
      parameters: { type: "object", properties: {} },
    },
  },
  {
    type: "function",
    function: {
      name: "get_marketplace_produk",
      description: "Ambil daftar produk yang dijual warga. Pakai kalau user nanya produk lokal, marketplace, atau belanja.",
      parameters: {
        type: "object",
        properties: {
          limit: { type: "number", description: "Jumlah produk (default 8)" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "submit_pengaduan",
      description: "Buat laporan pengaduan warga. Pakai kalau user ingin lapor masalah: lampu mati, jalan rusak, keamanan, dll. Konfirmasi dulu sebelum submit.",
      parameters: {
        type: "object",
        properties: {
          judul: { type: "string", description: "Judul singkat pengaduan (max 100 char)" },
          deskripsi: { type: "string", description: "Isi lengkap pengaduan" },
          kategori: { type: "string", description: "Kategori: infrastruktur, kebersihan, keamanan, sosial, aspirasi, lainnya" },
          nama_pelapor: { type: "string", description: "Nama pelapor (opsional, kosongkan bila anonim)" },
          no_wa_pelapor: { type: "string", description: "Nomor WhatsApp pelapor (opsional, hanya dilihat admin)" },
        },
        required: ["judul", "deskripsi"],
      },
    },
  },
];

/* ═══════════════════════════════════════════════════════════════════════
   TOOL EXECUTORS
   ═══════════════════════════════════════════════════════════════════════ */
const RAB_TAHAP_1 = 12_955_000; // sama dengan halaman Proposal & Transparansi
const KATEGORI_PENGADUAN = ["infrastruktur", "kebersihan", "keamanan", "sosial", "aspirasi", "lainnya"];

function batasLimit(v: unknown, bawaan: number, maks: number): number {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, maks) : bawaan;
}
function teksBersih(v: unknown, maks: number): string {
  return typeof v === "string" ? v.trim().slice(0, maks) : "";
}

/**
 * Tool data kampung jalan di server dengan service role (tabel warga
 * terkunci untuk anon), tetapi yang dikembalikan ke model HANYA agregat
 * atau data publik — tidak ada nama balita, kontak pengurus, atau baris
 * warga per orang.
 */
async function execTool(name: string, args: any): Promise<string> {
  if (!isServiceRoleReady()) {
    return JSON.stringify({ error: "Data kampung sedang tidak tersedia. Coba lagi nanti." });
  }
  const db = getSupabaseAdmin();

  try {
    switch (name) {
      case "get_jadwal_kegiatan": {
        const limit = batasLimit(args?.limit, 5, 20);
        let q = db
          .from("kegiatan")
          .select("judul, tanggal, kategori, deskripsi")
          .gte("tanggal", hariWib())
          .order("tanggal", { ascending: true })
          .limit(limit);
        const kategori = teksBersih(args?.kategori, 60);
        if (kategori) q = q.eq("kategori", kategori);
        const { data, error } = await q;
        if (error) return JSON.stringify({ error: "Jadwal kegiatan gagal dimuat." });
        if (!data || data.length === 0) return JSON.stringify({ keterangan: "Belum ada kegiatan mendatang tercatat saat ini." });
        return JSON.stringify(data);
      }

      case "get_info_posyandu": {
        const [{ count: totalBalita }, { data: tk }] = await Promise.all([
          db.from("anak_posyandu").select("id", { count: "exact", head: true }),
          db.from("tumbuh_kembang")
            .select("anak_id, status_gizi, tanggal")
            .order("tanggal", { ascending: false })
            .limit(1000),
        ]);
        // Status terakhir per anak saja (agregat, tanpa nama).
        const terakhir = new Map<string, string>();
        for (const r of tk ?? []) {
          if (r.anak_id && !terakhir.has(r.anak_id)) terakhir.set(r.anak_id, r.status_gizi || "normal");
        }
        const hitung = (status: string) =>
          Array.from(terakhir.values()).filter((v) => v === status).length;
        return JSON.stringify({
          total_balita_terdaftar: totalBalita ?? 0,
          anak_dengan_catatan_timbangan: terakhir.size,
          gizi_baik: hitung("normal"),
          gizi_kurang: hitung("kurang"),
          gizi_buruk: hitung("buruk"),
          gizi_lebih: hitung("lebih"),
          keterangan: "Angka agregat dari catatan timbangan terakhir tiap anak; bukan diagnosis medis.",
        });
      }

      case "get_info_bank_sampah": {
        const [{ count: totalSetor }, { data: poinData }, { data: setorKg }] = await Promise.all([
          db.from("setor_sampah").select("id", { count: "exact", head: true }),
          // Saldo resmi per orang: anggota_kk.saldo_poin. Tabel saldo_poin
          // hanya turunan per KK, jangan dijadikan sumber total.
          db.from("anggota_kk").select("kk_id, saldo_poin").limit(10000),
          db.from("setor_sampah").select("berat_kg").limit(5000),
        ]);
        const totalPoin = (poinData ?? []).reduce((s, x) => s + (Number(x.saldo_poin) || 0), 0);
        const poinPerKK = new Map<string, number>();
        for (const x of poinData ?? []) {
          if (x.kk_id) poinPerKK.set(x.kk_id, (poinPerKK.get(x.kk_id) ?? 0) + (Number(x.saldo_poin) || 0));
        }
        const kkAktif = Array.from(poinPerKK.values()).filter((v) => v > 0).length;
        const totalKg = (setorKg ?? []).reduce((s, x) => s + (Number(x.berat_kg) || 0), 0);
        return JSON.stringify({
          total_transaksi_setor: totalSetor ?? 0,
          total_berat_kg: Math.round(totalKg * 10) / 10,
          kk_dengan_saldo_poin: kkAktif,
          total_poin_beredar: totalPoin,
        });
      }

      case "get_voting_aktif": {
        const { data, error } = await db
          .from("voting")
          .select("judul, deskripsi, tgl_mulai, tgl_selesai")
          .eq("status", "aktif")
          .order("created_at", { ascending: false });
        if (error) return JSON.stringify({ error: "Data voting gagal dimuat." });
        if (!data || data.length === 0) {
          return JSON.stringify({ voting: [], keterangan: "Belum ada voting/musyawarah aktif saat ini" });
        }
        return JSON.stringify({ voting: data, total: data.length });
      }

      case "get_struktur_organisasi": {
        // Data resmi dari web /tentang (sumber kebenaran), tanpa kontak pribadi.
        const STRUKTUR_RESMI = {
          dewan_pelindung: [
            { nama: "— Hasil Musyawarah —", jabatan: "Tokoh Agama" },
            { nama: "Bpk. Enang", jabatan: "Kepala Kewilayahan (Ketua RW)" },
            { nama: "Sarip Hidayat", jabatan: "Koordinator RT 01" },
            { nama: "Oneng", jabatan: "Koordinator RT 02" },
            { nama: "Mumun", jabatan: "Koordinator RT 03" },
          ],
          dewan_pengawas: [
            { nama: "Bpk. Pupu Apipudin", jabatan: "Pengelola Dana DKM" },
          ],
          tim_eksekutif: [
            { nama: "— Hasil Voting —", jabatan: "Ketua Pelaksana (PM)" },
            { nama: "— Hasil Voting —", jabatan: "Sekretaris" },
            { nama: "— Hasil Voting —", jabatan: "Bendahara" },
          ],
          divisi: [
            { nama: "Divisi Syiar & Sosial", jabatan: "Keagamaan & Dana Sosial", tugas: "Pengajian, PHBI, tanggap bencana, & santunan" },
            { nama: "Divisi Infrastruktur & Lingkungan", jabatan: "Konstruksi Hijau & Maintenance", tugas: "Balai Serba Guna, Smart PJU, drainase, & aset" },
            { nama: "Divisi Ekonomi Terapan", jabatan: "Smart Farming & UMKM", tugas: "Pertanian organik, Bank Sampah, & marketplace" },
            { nama: "Divisi Digital & Humas", jabatan: "IT, Media, & Publikasi", tugas: "Website, RT/RW Net, laporan dana, & CSR" },
          ],
          founder: { nama: "Ubay Rahmat H.", jabatan: "Founder & Builder — Ciburial Eco-Digital Village" },
        };

        const { data: pgData } = await db
          .from("pengurus_desa")
          .select("nama, jabatan, kategori")
          .order("urutan", { ascending: true });
        const jabatan = teksBersih(args?.jabatan, 80).toLowerCase();
        if (pgData && pgData.length > 0) {
          const hasil = jabatan
            ? pgData.filter((d: any) =>
                String(d.jabatan ?? "").toLowerCase().includes(jabatan) ||
                String(d.nama ?? "").toLowerCase().includes(jabatan))
            : pgData;
          if (hasil.length > 0) return JSON.stringify({ sumber: "database", data: hasil });
        }
        if (jabatan) {
          const semua = [
            ...STRUKTUR_RESMI.dewan_pelindung,
            ...STRUKTUR_RESMI.dewan_pengawas,
            ...STRUKTUR_RESMI.tim_eksekutif,
            ...STRUKTUR_RESMI.divisi,
            STRUKTUR_RESMI.founder,
          ];
          const hasil = semua.filter((p) =>
            p.jabatan.toLowerCase().includes(jabatan) || p.nama.toLowerCase().includes(jabatan));
          return JSON.stringify({
            sumber: "data_resmi_web",
            data: hasil.length > 0 ? hasil : semua,
            keterangan: hasil.length === 0 ? `Tidak ditemukan untuk jabatan "${teksBersih(args?.jabatan, 80)}"` : undefined,
          });
        }
        return JSON.stringify({ sumber: "data_resmi_web", ...STRUKTUR_RESMI });
      }

      case "get_transparansi_dana": {
        const { data: tx, error } = await db
          .from("transaksi")
          .select("tipe, jumlah")
          .limit(5000);
        if (error) return JSON.stringify({ error: "Data transparansi gagal dimuat." });
        const masuk = (tx ?? []).filter((t) => t.tipe === "masuk")
          .reduce((s, t) => s + (Number(t.jumlah) || 0), 0);
        const keluar = (tx ?? []).filter((t) => t.tipe === "keluar")
          .reduce((s, t) => s + (Number(t.jumlah) || 0), 0);
        const rp = (n: number) => `Rp ${n.toLocaleString("id-ID")}`;
        return JSON.stringify({
          saldo_aktif_format: rp(masuk - keluar),
          total_masuk_format: rp(masuk),
          total_keluar_format: rp(keluar),
          target_rab_tahap_1_format: rp(RAB_TAHAP_1),
          persen_target_tahap_1: ((masuk / RAB_TAHAP_1) * 100).toFixed(1) + "%",
          keterangan: "Target adalah RAB Tahap 1 (20 titik PJU) dari halaman Proposal.",
        });
      }

      case "get_marketplace_produk": {
        const limit = batasLimit(args?.limit, 8, 20);
        const { data, error } = await db
          .from("produk")
          .select("nama, harga, tag, deskripsi")
          .order("created_at", { ascending: false })
          .limit(limit);
        if (error) return JSON.stringify({ error: "Data produk gagal dimuat." });
        if (!data || data.length === 0) {
          return JSON.stringify({ keterangan: "Belum ada produk di marketplace saat ini." });
        }
        return JSON.stringify(
          data.map((p) => ({
            ...p,
            harga_format: `Rp ${Number(p.harga || 0).toLocaleString("id-ID")}`,
          }))
        );
      }

      case "submit_pengaduan": {
        const judul = teksBersih(args?.judul, 120);
        const deskripsi = teksBersih(args?.deskripsi, 2000);
        if (!judul || !deskripsi) {
          return JSON.stringify({ error: "Judul dan deskripsi wajib diisi" });
        }
        const kategoriMentah = teksBersih(args?.kategori, 40).toLowerCase();
        const kategori = KATEGORI_PENGADUAN.includes(kategoriMentah) ? kategoriMentah : "lainnya";
        // Field persis skema pengaduan admin/publik.
        const { data, error } = await db
          .from("pengaduan")
          .insert({
            judul,
            deskripsi,
            kategori,
            nama_pelapor: teksBersih(args?.nama_pelapor, 80) || "Anonim",
            no_wa_pelapor: teksBersih(args?.no_wa_pelapor, 20),
            status: "masuk",
          })
          .select("id")
          .single();
        if (error) return JSON.stringify({ error: "Pengaduan gagal terkirim. Coba lewat halaman /pengaduan." });
        return JSON.stringify({
          success: true,
          id: data?.id,
          message: "Pengaduan berhasil terkirim dan masuk daftar admin untuk ditindaklanjuti.",
        });
      }

      default:
        return JSON.stringify({ error: `Tool "${name}" belum tersedia` });
    }
  } catch {
    return JSON.stringify({ error: "Gagal mengakses data kampung." });
  }
}

/* ═══════════════════════════════════════════════════════════════════════
   FORMAT MESSAGES — Handle multimodal (vision) messages
   Groq vision format: content berupa array [{type: "text"}, {type: "image_url"}]
   ═══════════════════════════════════════════════════════════════════════ */
const MAKS_PESAN = 20;
const MAKS_KARAKTER_PESAN = 4000;
const MAKS_KARAKTER_TOTAL = 24000;
// Data URL base64 gambar: kira-kira 1,5 MB biner. Klien mengompres ke
// JPEG maks 1024px, jadi batas ini longgar untuk pemakaian wajar.
const MAKS_PANJANG_GAMBAR = 2_000_000;
const GAMBAR_SAH = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

interface PesanBersih { role: "user" | "assistant"; content: string; image?: string }

/**
 * Validasi pesan dari klien. Role system/developer/tool dari klien
 * DITOLAK — system prompt hanya dari server. Hanya user/assistant yang
 * diteruskan, dengan batas panjang teks dan ukuran gambar; gambar hanya
 * boleh pada pesan user terakhir.
 */
function validasiPesan(raw: unknown): { pesan: PesanBersih[] } | { error: string; status: number } {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: "Format pesan tidak valid", status: 400 };
  }
  const terakhir = raw.slice(-MAKS_PESAN);
  const bersih: PesanBersih[] = [];
  let totalKarakter = 0;
  for (let i = 0; i < terakhir.length; i++) {
    const msg = terakhir[i] as any;
    if (!msg || typeof msg !== "object") return { error: "Format pesan tidak valid", status: 400 };
    if (msg.role !== "user" && msg.role !== "assistant") {
      return { error: "Role pesan tidak diizinkan", status: 400 };
    }
    if (typeof msg.content !== "string" || msg.content.length > MAKS_KARAKTER_PESAN) {
      return { error: `Pesan terlalu panjang (maks ${MAKS_KARAKTER_PESAN} karakter)`, status: 413 };
    }
    totalKarakter += msg.content.length;
    if (totalKarakter > MAKS_KARAKTER_TOTAL) {
      return { error: "Riwayat percakapan terlalu panjang, mulai percakapan baru ya", status: 413 };
    }
    const adaGambar = msg.image !== undefined && msg.image !== null && msg.image !== "";
    if (adaGambar) {
      if (typeof msg.image !== "string" || msg.image.length > MAKS_PANJANG_GAMBAR ||
          !GAMBAR_SAH.test(msg.image)) {
        return { error: "Gambar tidak valid atau terlalu besar (maks sekitar 1,5 MB)", status: 413 };
      }
      // Gambar lama di riwayat tidak diteruskan lagi ke model (hemat
      // token); hanya gambar pesan user terakhir yang dianalisis.
      const pesanTerakhir = i === terakhir.length - 1;
      if (msg.role === "user" && pesanTerakhir) {
        bersih.push({ role: "user", content: msg.content, image: msg.image });
      } else {
        bersih.push({ role: msg.role, content: msg.content || "[Foto dikirim]" });
      }
    } else {
      bersih.push({ role: msg.role, content: msg.content });
    }
  }
  if (bersih[bersih.length - 1].role !== "user") {
    return { error: "Pesan terakhir harus dari pengguna", status: 400 };
  }
  return { pesan: bersih };
}

function formatMessagesForGroq(rawMessages: PesanBersih[]): { formatted: any[]; hasImage: boolean } {
  let hasImage = false;
  const formatted = rawMessages.map((msg) => {
    if (msg.role === "user" && msg.image) {
      hasImage = true;
      return {
        role: "user",
        content: [
          { type: "text", text: msg.content && msg.content !== "[Foto dikirim]" ? msg.content : "Tolong analisis foto ini." },
          { type: "image_url", image_url: { url: msg.image } },
        ],
      };
    }
    return { role: msg.role, content: msg.content };
  });
  return { formatted, hasImage };
}

/* ═══════════════════════════════════════════════════════════════════════
   GROQ API CALL
   ═══════════════════════════════════════════════════════════════════════ */
async function callGroq(messages: any[], useVision: boolean) {
  const model = useVision ? MODEL_VISION : MODEL_TEXT;
  // Tools tidak support di vision model — hanya pakai di text model
  const body: any = {
    model,
    messages,
    max_tokens: 2048,
    temperature: 0.65,
  };
  if (!useVision) {
    body.tools = TOOLS;
    body.tool_choice = "auto";
  }

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    await res.text().catch(() => "");
    throw new Error("Layanan AI sedang tidak merespon.");
  }
  return res.json();
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN HANDLER
   ═══════════════════════════════════════════════════════════════════════ */
export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { error: "Terlalu banyak pesan. Coba lagi dalam 1 jam ya!" },
        { status: 429 }
      );
    }

    const panjangBody = Number(req.headers.get("content-length") || 0);
    if (panjangBody > 3_000_000) {
      return NextResponse.json({ error: "Permintaan terlalu besar" }, { status: 413 });
    }
    const body = await req.json().catch(() => null);
    const valid = validasiPesan(body?.messages);
    if ("error" in valid) {
      return NextResponse.json({ error: valid.error }, { status: valid.status });
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: "AI belum dikonfigurasi. Tambahkan GROQ_API_KEY ke .env.local" },
        { status: 503 }
      );
    }

    const { formatted: formattedMessages, hasImage } = formatMessagesForGroq(valid.pesan);

    const convo: any[] = [
      { role: "system", content: SYSTEM_PROMPT },
      ...formattedMessages,
    ];

    // ── VISION MODE ─────────────────────────────────────────────────────
    // Kalau ada gambar → pakai model vision, langsung jawab (no tool loop)
    if (hasImage) {
      const data = await callGroq(convo, true);
      const msg = data.choices?.[0]?.message;
      if (!msg) {
        return NextResponse.json({ error: "AI tidak merespon. Coba lagi ya!" }, { status: 500 });
      }
      return NextResponse.json({
        reply: msg.content || "Maaf, tidak bisa analisis foto sekarang.",
        model: MODEL_VISION,
      });
    }

    // ── TEXT + TOOL CALLING MODE (Agentic Loop) ───────────────────────
    for (let i = 0; i < MAX_ITERATIONS; i++) {
      const data = await callGroq(convo, false);
      const msg = data.choices?.[0]?.message;

      if (!msg) {
        return NextResponse.json({ error: "AI tidak merespon" }, { status: 500 });
      }

      // Kalau AI minta tool call
      if (msg.tool_calls && msg.tool_calls.length > 0) {
        convo.push(msg); // simpan assistant message dengan tool_calls

        // Eksekusi semua tool paralel
        const toolResults = await Promise.all(
          msg.tool_calls.map(async (tc: any) => {
            let args: any = {};
            try {
              args = typeof tc.function.arguments === "string"
                ? JSON.parse(tc.function.arguments || "{}")
                : tc.function.arguments ?? {};
            } catch { args = {}; }
            const result = await execTool(tc.function.name, args);
            return {
              role: "tool",
              tool_call_id: tc.id,
              content: result,
            };
          })
        );

        convo.push(...toolResults);
        continue; // lanjut iterasi biar AI synthesize hasil tool
      }

      // Selesai — AI kasih final answer
      return NextResponse.json({
        reply: msg.content || "Maaf, gak bisa jawab sekarang.",
        iterations: i + 1,
        model: MODEL_TEXT,
      });
    }

    return NextResponse.json({
      reply: "Pertanyaan terlalu kompleks. Coba pecah jadi pertanyaan yang lebih simpel ya.",
    });
  } catch (error) {
    console.error("AI route error:", error instanceof Error ? error.message : "unknown");
    return NextResponse.json(
      { error: "Terjadi kesalahan. Coba lagi ya!" },
      { status: 500 }
    );
  }
}
