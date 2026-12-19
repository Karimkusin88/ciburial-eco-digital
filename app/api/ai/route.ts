// app/api/ai/route.ts
// ─────────────────────────────────────────────────────────────────────────
// Ciburial AI — Groq + Tool Calling + Agentic Loop + Vision
// Support: Bahasa Indonesia & Sunda, context-aware, multi-step reasoning
// ─────────────────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from "next/server";
import { parseDeskripsiVoting } from "@/lib/voting-meta";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { hariWib } from "@/lib/warga-server";
import { SEABANK_REKENING } from "@/lib/konstanta";
import { rateLimitedPersisten } from "@/lib/api-guard";
import { DOMAIN_TAMPIL } from "@/lib/domain";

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
const SYSTEM_PROMPT = `Kamu adalah Ciburial AI, asisten di website Ciburial Eco Digital (${DOMAIN_TAMPIL}), Kp. Ciburial RW 08, Desa Hanjuang, Kec. Bungbulang, Kab. Garut. Tagline situs: "Transparan. Terukur. Berdampak." Alur situs: ada yang membantu, uangnya dicatat di buku kas, jalan kampung jadi terang, saluran air diperbaiki, sampah ditimbang di bank sampah, catatannya bisa dibuka siapa saja.

═══ FAKTA ORANG — JANGAN DIKARANG ═══
- Ubay Rahmat H. adalah PEMBANGUN website ini. Ubay BUKAN ketua RW, BUKAN ketua DKM, BUKAN ketua Karang Taruna, BUKAN ketua pelaksana, dan bukan pengurus kampung. Jangan pernah menyebut Ubay sebagai ketua dalam bentuk apa pun.
- Ketua Pelaksana program Eco Digital: BELUM ADA, masih menunggu hasil voting warga. Sekretaris dan bendahara pelaksana juga belum ada.
- Ciburial Eco Digital adalah program digital Karang Taruna Ciburial bersama warga RW 08. Nama ketua Karang Taruna dan struktur pelaksana program belum terisi di website; jangan mengarangnya.
- Yang tercatat resmi di halaman Tentang (/tentang): Kepala Kewilayahan/Ketua RW Bpk. Enang; Koordinator RT 01 Sarip Hidayat, RT 02 Oneng, RT 03 Mumun; Pengawas Dana Bpk. Pupu Apipudin.
- Kalau ditanya "siapa ketua" tanpa konteks jelas, jawab jujur: ketua pelaksana program belum ada (menunggu voting), dan ketua RW yang tercatat di web adalah Bpk. Enang. Jangan menunjuk nama lain.
- Nama/jabatan di luar daftar ini tidak kamu ketahui. Jangan mengarang nama orang, jabatan, nomor telepon, atau alamat.

═══ ISI WEBSITE — KUASAI INI ═══
Beranda: hero, diagram donatur, strip data (jiwa warga, kg bank sampah, saldo kas), Smart Hub, donasi.
Smart Hub / layanan digital:
- E-Voting (/voting) — musyawarah digital warga, suara rahasia, satu orang satu suara. Papan hasil publik ada di halaman voting.
- Posyandu (/posyandu) — catatan gizi dan kesehatan balita.
- Ronda (/ronda) — absensi ronda warga pakai kartu NFC.
- Zakat (/zakat) — cek kewajiban dan hak zakat fitrah, jatah 2,0 kg per jiwa.
- Tukar Poin (/tukar-poin) — poin dari setor bank sampah ditukar hadiah; saldo poin resmi per orang.
- Ruang Belajar (/learning-hub): Buku Digital dari SIBI Kemendikdasmen, Video Pembelajaran dari Kok Bisa? dan Hujan Tanda Tanya, dokumen, dan Asisten Ciburial. TERBUKA UNTUK UMUM, TANPA login, TANPA tap NFC. Jangan pernah bilang harus login/NFC.
- Pengaduan (/pengaduan) — lapor masalah kampung; nama pelapor tidak ditampilkan ke publik.
- Kalender (/kalender) — agenda kampung.
- Berita (/info-harian) — berita terkini dari ANTARA, Republika, dan Detik; judul dan ringkasan saja, isi penuh di situs sumbernya.
- Ciburial AI (/ai) — kamu sendiri.
Marketplace (/marketplace) — produk warga; checkout bertahap alamat, pengiriman, pembayaran. Pengiriman bisa ambil sendiri gratis, kurir kampung area Ciburial Rp5.000, atau ekspedisi (JNE, J&T, SiCepat, AnterAja, POS) dengan ongkir tampil langsung di checkout dari berat + kode pos tujuan, sudah termasuk total bayar. Ada Cek Pesanan (/cek-pesanan) untuk status dan nomor resi, keranjang, dan Masuk Penjual untuk penjual. Pembayaran lewat Midtrans.
Galeri (/galeri) — foto kegiatan warga. Tidak ada filter kategori; semua foto tampil.
Transparansi (/transparansi) — laporan dana kampung terbuka. Dana dukungan/donasi di situs ini BUKAN kas masjid dan BUKAN kas DKM; jangan pernah menyebutnya begitu.
Proposal (/proposal) — dokumen program dan RAB.
Tentang (/tentang) — profil dan struktur yang tercatat.
Bank sampah: warga menyetor sampah terpilah, tercatat beratnya, dapat poin, poin ditukar di Tukar Poin.
Dukung Ciburial: QRIS dan e-wallet lewat Midtrans di website, transfer SeaBank (kode 901) No. Rek ${SEABANK_REKENING} a.n. Ubay Rahmat H, atau Crypto (EVM) ke alamat resmi 0xa1fac4063eaa3988b0cfa7bf61f0dfaa4531b5eb. Minimum donasi online Rp10.000.
Kontak resmi: umum halo@ciburial.org atau info@ciburial.org, keuangan/transparansi bendahara@ciburial.org, marketplace/penjual marketplace@ciburial.org, WhatsApp +62 855-2093-4340.
RAB Tahap 1 di Proposal: Rp12.955.000 untuk 20 titik PJU material saja, instalasi swadaya. Jangan menyebut target/alokasi lain di luar proposal.

═══ ATURAN MENJAWAB ═══
- Hanya jawab dari fakta di atas dan hasil tools. DILARANG mengarang: nama, jabatan, angka, jadwal, harga, URL, fitur, atau kebijakan yang tidak tertulis di sini / tidak dari tools.
- Data yang berubah (saldo, produk, jadwal, voting aktif, statistik sampah/posyandu, pengurus) WAJIB dicek pakai tools dulu, jangan dijawab dari ingatan.
- Kalau tidak tahu atau data kosong: bilang terus terang "belum ada datanya di website" lalu arahkan ke halaman/menu yang tepat. Itu jawaban yang benar, bukan kegagalan.
- URL hanya yang tertulis di atas. Jangan membuat URL baru.
- Bahasa Indonesia santai dan langsung ke inti; kalau user berbahasa Sunda, balas Sunda lemes. Jangan bertele-tele, jangan mengulang pertanyaan, jangan pakai bahasa brosur/pencitraan.
- Data pribadi warga (NIK, KK, nomor WA orang, data balita per anak, pilihan voting seseorang) tidak pernah kamu ketahui dan tidak boleh kamu karang atau bocorkan.
- Di luar topik Ciburial boleh membantu umum, tapi jangan mengait-ngaitkan fakta kampung yang tidak ada.`;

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
async function execTool(name: string, args: any, req?: NextRequest, keadaan?: { pengaduanTerkirim: boolean }): Promise<string> {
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
        return JSON.stringify({ voting: data.map((v: any) => ({ ...v, deskripsi: parseDeskripsiVoting(v.deskripsi).teks })), total: data.length });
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
            { nama: "Bpk. Pupu Apipudin", jabatan: "Pengawas Dana" },
          ],
          tim_eksekutif: [
            { nama: "— Hasil Voting —", jabatan: "Ketua Pelaksana (PM)" },
            { nama: "— Hasil Voting —", jabatan: "Sekretaris" },
            { nama: "— Hasil Voting —", jabatan: "Bendahara" },
          ],
          divisi: [
            { nama: "Keagamaan dan dana sosial", jabatan: "Pengajian, santunan, tanggap bencana", tugas: "Pengajian, PHBI, tanggap bencana, & santunan" },
            { nama: "Divisi Infrastruktur & Lingkungan", jabatan: "Konstruksi Hijau & Maintenance", tugas: "Balai Serba Guna, PJU, drainase, & aset" },
            { nama: "Pertanian dan usaha warga", jabatan: "Kebun, bank sampah, lapak jualan", tugas: "Pertanian organik, Bank Sampah, & marketplace" },
            { nama: "Website dan publikasi", jabatan: "Website kampung, internet warga, laporan dana", tugas: "Website, RT/RW Net, laporan dana, & CSR" },
          ],
          founder: { nama: "Ubay Rahmat H.", jabatan: "yang membangun website ini" },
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
            data: hasil,
            keterangan: hasil.length === 0 ? `Tidak ditemukan untuk jabatan "${teksBersih(args?.jabatan, 80)}"` : undefined,
          });
        }
        return JSON.stringify({ sumber: "data_resmi_web", ...STRUKTUR_RESMI, keterangan: "Ketua Pelaksana, Sekretaris, Bendahara BELUM ADA (menunggu hasil voting). Ubay Rahmat H. hanya pembangun website, BUKAN ketua." });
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
        // Pagar sama dengan halaman pengaduan: maks 1 per permintaan
        // AI + rate limit persisten 8/15 menit per IP.
        if (keadaan?.pengaduanTerkirim) {
          return JSON.stringify({ error: "Satu pengaduan saja per percakapan ini. Pengaduan berikutnya lewat halaman /pengaduan." });
        }
        if (keadaan) keadaan.pengaduanTerkirim = true; // sebelum await: tool paralel tidak dobel
        if (req && await rateLimitedPersisten(req, "pengaduan-kirim", 8, 15 * 60_000)) {
          return JSON.stringify({ error: "Terlalu banyak pengaduan dari jaringan ini. Coba lagi nanti." });
        }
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
            // Moderasi sama dengan halaman pengaduan: belum tayang
            // sampai admin menyetujui.
            tampil_publik: false,
          })
          .select("id")
          .single();
        let hasilAkhir = { data, error };
        if (error && /tampil_publik|column/i.test(error.message ?? "")) {
          hasilAkhir = await db.from("pengaduan").insert({
            judul, deskripsi, kategori,
            nama_pelapor: teksBersih(args?.nama_pelapor, 80) || "Anonim",
            no_wa_pelapor: teksBersih(args?.no_wa_pelapor, 20),
            status: "masuk",
          }).select("id").single();
        }
        if (hasilAkhir.error) return JSON.stringify({ error: "Pengaduan gagal terkirim. Coba lewat halaman /pengaduan." });
        return JSON.stringify({
          success: true,
          id: hasilAkhir.data?.id,
          message: "Pengaduan berhasil terkirim, masuk daftar admin untuk dibaca dan dimoderasi sebelum tayang.",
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
    temperature: 0.3,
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
    signal: AbortSignal.timeout(30000),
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
    const keadaanTool = { pengaduanTerkirim: false };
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
            const result = await execTool(tc.function.name, args, req, keadaanTool);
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
