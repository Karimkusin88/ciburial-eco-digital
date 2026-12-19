// lib/paypal-server.ts — PayPal Checkout donasi, HANYA server.
//
// Alur: browser meminta server membuat order -> donatur menyetujui di
// popup PayPal -> server capture order -> capture COMPLETED dicatat ke
// buku kas Transparansi. Webhook PAYMENT.CAPTURE.COMPLETED adalah jalur
// cadangan bila browser tertutup sebelum capture selesai; keduanya
// dedupe per capture ID sehingga tidak pernah tercatat dua kali.
//
// Saldo PayPal tetap dolar. Yang masuk kolom jumlah buku kas adalah
// nilai rupiah PERKIRAAN (bersih sesudah fee PayPal bila tersedia,
// dikonversi kurs referensi saat transaksi) dan keterangan publiknya
// menyebut nilai dolar asli + kursnya, ditandai perkiraan. Penarikan
// ke bank dan kurs finalnya urusan pemilik akun PayPal.
//
// Env di Vercel (jangan pernah lewat chat / commit):
//   PAYPAL_CLIENT_ID      (boleh juga NEXT_PUBLIC_PAYPAL_CLIENT_ID)
//   PAYPAL_CLIENT_SECRET  rahasia server
//   PAYPAL_WEBHOOK_ID     dari app PayPal sesudah webhook didaftarkan
//   PAYPAL_ENV            "live" (bawaan) atau "sandbox"
import { randomUUID } from "crypto";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { namaDonaturBersih } from "@/lib/donasi";
import { insertTransaksiIdempoten } from "@/lib/buku-kas-server";

if (typeof window !== "undefined") {
  throw new Error("paypal-server hanya boleh dipakai di server.");
}

export interface PayPalConfig {
  clientId: string;
  clientSecret: string;
  webhookId: string;
  sandbox: boolean;
  apiBase: string;
}

export function paypalConfig(): PayPalConfig | null {
  const clientId =
    process.env.PAYPAL_CLIENT_ID || process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID || "";
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET || "";
  if (!clientId || !clientSecret) return null;
  const sandbox = (process.env.PAYPAL_ENV || "live").trim().toLowerCase() === "sandbox";
  return {
    clientId,
    clientSecret,
    webhookId: process.env.PAYPAL_WEBHOOK_ID || "",
    sandbox,
    apiBase: sandbox ? "https://api-m.sandbox.paypal.com" : "https://api-m.paypal.com",
  };
}

export const PAYPAL_MIN_USD = 1;
export const PAYPAL_MAKS_USD = 10_000;

/** Nominal USD sah: 1–10.000, maksimal 2 angka desimal. */
export function nominalUsdSah(nilai: unknown): number | null {
  const n = typeof nilai === "string" ? Number(nilai.replace(",", ".")) : Number(nilai);
  if (!Number.isFinite(n)) return null;
  const bulat = Math.round(n * 100) / 100;
  if (Math.abs(bulat - n) > 0.001) return null;
  if (bulat < PAYPAL_MIN_USD || bulat > PAYPAL_MAKS_USD) return null;
  return bulat;
}

// ── OAuth ──────────────────────────────────────────────────────────────
let tokenCache: { token: string; kedaluwarsa: number; clientId: string } | null = null;

async function accessToken(cfg: PayPalConfig): Promise<string> {
  if (
    tokenCache &&
    tokenCache.clientId === cfg.clientId &&
    tokenCache.kedaluwarsa > Date.now() + 60_000
  ) {
    return tokenCache.token;
  }
  const res = await fetch(`${cfg.apiBase}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${cfg.clientId}:${cfg.clientSecret}`).toString("base64")}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const data: any = await res.json().catch(() => null);
  if (!res.ok || !data?.access_token) {
    console.error("PayPal OAuth gagal:", res.status);
    throw new Error("PayPal belum bisa dihubungi.");
  }
  tokenCache = {
    token: data.access_token,
    kedaluwarsa: Date.now() + (Number(data.expires_in) || 3600) * 1000,
    clientId: cfg.clientId,
  };
  return data.access_token;
}

async function paypalApi(
  cfg: PayPalConfig,
  path: string,
  init: { method?: string; body?: unknown; requestId?: string } = {}
): Promise<{ status: number; data: any }> {
  const token = await accessToken(cfg);
  const res = await fetch(`${cfg.apiBase}${path}`, {
    method: init.method || "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init.requestId ? { "PayPal-Request-Id": init.requestId } : {}),
    },
    ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}

// ── Order ──────────────────────────────────────────────────────────────
// Nama donatur + program dititipkan di custom_id (maks 127 char) supaya
// webhook, yang hanya membawa capture, tetap tahu nama yang dicatat.
function kemasCustomId(nama: string, program: string): string {
  const json = JSON.stringify({ n: nama.slice(0, 40), p: program.slice(0, 40) });
  return Buffer.from(json, "utf8").toString("base64url").slice(0, 127);
}

function bukaCustomId(customId: unknown): { nama: string; program: string } {
  try {
    if (typeof customId !== "string" || !customId) return { nama: "", program: "" };
    const obj = JSON.parse(Buffer.from(customId, "base64url").toString("utf8"));
    return {
      nama: namaDonaturBersih(obj?.n),
      program: typeof obj?.p === "string" ? obj.p.replace(/[()<>]/g, " ").trim().slice(0, 60) : "",
    };
  } catch {
    return { nama: "", program: "" };
  }
}

export async function buatOrderPayPal(
  cfg: PayPalConfig,
  nominalUsd: number,
  nama: string,
  program: string
): Promise<string> {
  const invoiceId = `DONASI-PAYPAL-${Date.now()}-${randomUUID().slice(0, 8)}`;
  const { status, data } = await paypalApi(cfg, "/v2/checkout/orders", {
    method: "POST",
    requestId: invoiceId,
    body: {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: "donasi-ciburial",
          invoice_id: invoiceId,
          custom_id: kemasCustomId(nama, program),
          description: (program ? `Donasi ${program}` : "Donasi Karang Taruna Ciburial").slice(0, 127),
          amount: { currency_code: "USD", value: nominalUsd.toFixed(2) },
        },
      ],
      application_context: {
        brand_name: "Karang Taruna Ciburial",
        shipping_preference: "NO_SHIPPING",
        user_action: "PAY_NOW",
      },
    },
  });
  if (status >= 300 || !data?.id) {
    console.error("PayPal buat order gagal:", status, data?.name || "");
    throw new Error("Gagal memulai pembayaran PayPal. Coba lagi sebentar lagi.");
  }
  return String(data.id);
}

export async function ambilOrderPayPal(cfg: PayPalConfig, orderId: string): Promise<any> {
  const { status, data } = await paypalApi(
    cfg,
    `/v2/checkout/orders/${encodeURIComponent(orderId)}`
  );
  if (status >= 300 || !data?.id) throw new Error("Order PayPal tidak ditemukan.");
  return data;
}

/** Capture order yang sudah disetujui donatur. Idempoten per order. */
export async function captureOrderPayPal(cfg: PayPalConfig, orderId: string): Promise<any> {
  const { status, data } = await paypalApi(
    cfg,
    `/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
    { method: "POST", requestId: `capture-${orderId}`, body: {} }
  );
  if (status < 300 && data?.id) return data;
  // Sudah pernah di-capture (klik ganda / webhook duluan): ambil order
  // apa adanya, pencatatan di bawah dedupe per capture ID.
  const isu = JSON.stringify(data?.details || []);
  if (isu.includes("ORDER_ALREADY_CAPTURED")) return ambilOrderPayPal(cfg, orderId);
  console.error("PayPal capture gagal:", status, data?.name || "", isu.slice(0, 200));
  throw new Error("Pembayaran PayPal belum berhasil diselesaikan. Coba lagi.");
}

// ── Kurs USD -> IDR (referensi, untuk catatan saja) ───────────────────
let kursCache: { kurs: number; tanggal: string; diambil: number } | null = null;

export async function kursUsdIdr(): Promise<{ kurs: number; tanggal: string } | null> {
  if (kursCache && Date.now() - kursCache.diambil < 6 * 60 * 60 * 1000) {
    return { kurs: kursCache.kurs, tanggal: kursCache.tanggal };
  }
  try {
    const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD&symbols=IDR", {
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    const data: any = await res.json().catch(() => null);
    const kurs = Number(data?.rates?.IDR);
    if (!res.ok || !Number.isFinite(kurs) || kurs < 5_000 || kurs > 50_000) {
      throw new Error("kurs tidak wajar");
    }
    kursCache = { kurs, tanggal: String(data.date || ""), diambil: Date.now() };
    return { kurs, tanggal: kursCache.tanggal };
  } catch (e) {
    console.error("Kurs USD/IDR gagal diambil:", e instanceof Error ? e.message : e);
    const cadangan = Number(process.env.PAYPAL_KURS_IDR_CADANGAN);
    if (Number.isFinite(cadangan) && cadangan >= 5_000 && cadangan <= 50_000) {
      return { kurs: cadangan, tanggal: "cadangan" };
    }
    return null;
  }
}

// ── Pencatatan ke buku kas Transparansi ───────────────────────────────
function tanggalJakarta(iso: unknown): string {
  const d = typeof iso === "string" && iso ? new Date(iso) : new Date();
  const waktu = Number.isNaN(d.getTime()) ? new Date() : d;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(waktu);
}

function formatUsd(n: number): string {
  return `US$${n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export interface HasilCatatPayPal {
  tercatat: boolean;
  sudahAda: boolean;
  jumlahIdr: number;
  bersihUsd: number;
  kurs: number;
}

/**
 * Catat satu capture COMPLETED ke tabel transaksi. Dedupe per capture
 * ID di keterangan "(ID: PAYPAL-<captureId>)"; keteranganPublik()
 * membuang penanda itu sebelum tampil. Melempar error bila kurs tidak
 * tersedia supaya webhook PayPal mengirim ulang, bukan mencatat angka
 * karangan.
 */
export async function catatCapturePayPal(
  capture: any,
  konteks: { nama?: string; program?: string; payerNama?: string }
): Promise<HasilCatatPayPal> {
  const captureId = String(capture?.id || "");
  const mataUang = String(capture?.amount?.currency_code || "");
  const kotorUsd = Number(capture?.amount?.value);
  if (!captureId || mataUang !== "USD" || !Number.isFinite(kotorUsd) || kotorUsd <= 0) {
    throw new Error("Capture PayPal tidak valid.");
  }
  // Bersih sesudah fee PayPal adalah dana yang benar-benar masuk saldo.
  const bersihMentah = Number(capture?.seller_receivable_breakdown?.net_amount?.value);
  const bersihUsd =
    Number.isFinite(bersihMentah) && bersihMentah > 0 && bersihMentah <= kotorUsd
      ? bersihMentah
      : kotorUsd;

  if (!isServiceRoleReady()) throw new Error("Service role belum dikonfigurasi.");
  const db = getSupabaseAdmin();
  const penanda = `(ID: PAYPAL-${captureId})`;
  const { data: exist, error: cekError } = await db
    .from("transaksi")
    .select("id, jumlah")
    .like("keterangan", `%${penanda.replace(/[%_\\]/g, "\\$&")}%`)
    .maybeSingle();
  if (cekError) throw cekError;
  if (exist) {
    return {
      tercatat: false,
      sudahAda: true,
      jumlahIdr: Number(exist.jumlah) || 0,
      bersihUsd,
      kurs: 0,
    };
  }

  const kursInfo = await kursUsdIdr();
  if (!kursInfo) throw new Error("Kurs USD/IDR belum tersedia, pencatatan ditunda.");
  const jumlahIdr = Math.round(bersihUsd * kursInfo.kurs);
  const nama =
    namaDonaturBersih(konteks.nama) ||
    namaDonaturBersih(konteks.payerNama) ||
    "Hamba Allah";
  const program = (konteks.program || "").trim();
  const keterangan =
    `Donasi PayPal dari ${nama}` +
    (program ? ` untuk ${program}` : "") +
    ` sebesar ${formatUsd(kotorUsd)}` +
    (bersihUsd !== kotorUsd ? ` (bersih ${formatUsd(bersihUsd)} sesudah fee PayPal)` : "") +
    `, kurs perkiraan Rp${Math.round(kursInfo.kurs).toLocaleString("id-ID")}/US$ ` +
    `sehingga tercatat perkiraan Rp${jumlahIdr.toLocaleString("id-ID")} ` +
    `(saldo tetap dolar di PayPal) ${penanda}`;

  const tercatat = await insertTransaksiIdempoten(db, {
    tanggal: tanggalJakarta(capture?.create_time),
    keterangan,
    kategori: "Donasi Online",
    tipe: "masuk",
    jumlah: jumlahIdr,
  }, `paypal:capture:${captureId}:masuk`);
  if (!tercatat) {
    // Capture + webhook balapan: yang kalah mengambil nominal baris
    // pemenang agar responsnya sama dengan pencatatan pertama.
    const { data: pemenang } = await db.from("transaksi")
      .select("jumlah").eq("kunci_idempoten", `paypal:capture:${captureId}:masuk`)
      .maybeSingle();
    return {
      tercatat: false,
      sudahAda: true,
      jumlahIdr: Number(pemenang?.jumlah) || jumlahIdr,
      bersihUsd,
      kurs: kursInfo.kurs,
    };
  }
  return { tercatat: true, sudahAda: false, jumlahIdr, bersihUsd, kurs: kursInfo.kurs };
}

/** Ambil capture COMPLETED pertama dari order hasil capture/GET. */
export function captureSelesaiDariOrder(order: any): any | null {
  const units = Array.isArray(order?.purchase_units) ? order.purchase_units : [];
  for (const unit of units) {
    const captures = Array.isArray(unit?.payments?.captures) ? unit.payments.captures : [];
    const selesai = captures.find((c: any) => c?.status === "COMPLETED");
    if (selesai) return selesai;
  }
  return null;
}

export function konteksDariOrder(order: any): {
  nama: string; program: string; payerNama: string; invoiceId: string; referenceId: string;
} {
  const unit = Array.isArray(order?.purchase_units) ? order.purchase_units[0] : null;
  const { nama, program } = bukaCustomId(unit?.custom_id);
  const payer = order?.payer?.name;
  const payerNama = [payer?.given_name, payer?.surname].filter(Boolean).join(" ");
  return {
    nama, program, payerNama,
    invoiceId: String(unit?.invoice_id || ""),
    referenceId: String(unit?.reference_id || ""),
  };
}

export function orderPayPalDariCiburial(konteks: { invoiceId?: string; referenceId?: string }): boolean {
  return Boolean(
    konteks.invoiceId?.startsWith("DONASI-PAYPAL-") &&
    konteks.referenceId === "donasi-ciburial"
  );
}

/**
 * Refund/reversal penuh: balik catatan masuknya dengan baris keluar
 * sejumlah yang sama, dedupe per ID refund. Bila catatan masuknya
 * belum ada (refund mendahului pencatatan), tidak ada yang dibalik.
 */
export async function balikCapturePayPal(refund: any): Promise<boolean> {
  const refundId = String(refund?.id || "");
  const captureId = String(
    refund?.links?.find((l: any) => l?.rel === "up")?.href?.split("/").pop() || ""
  );
  if (!refundId || !captureId || !isServiceRoleReady()) return false;
  const db = getSupabaseAdmin();
  const penandaRefund = `(ID: PAYPAL-REFUND-${refundId})`;
  const { data: sudah } = await db
    .from("transaksi")
    .select("id")
    .like("keterangan", `%${penandaRefund.replace(/[%_\\]/g, "\\$&")}%`)
    .maybeSingle();
  if (sudah) return false;
  const penandaAsal = `(ID: PAYPAL-${captureId})`;
  const { data: asal } = await db
    .from("transaksi")
    .select("id, jumlah, keterangan")
    .like("keterangan", `%${penandaAsal.replace(/[%_\\]/g, "\\$&")}%`)
    .maybeSingle();
  if (!asal) {
    // Refund mendahului pencatatan capture: lempar agar webhook PayPal
    // mengirim ulang, bukan hilang diam-diam.
    throw new Error("Catatan asal PayPal belum ada; refund ditunda untuk retry.");
  }
  // Refund parsial membalik sebesar nominal refund aktual (konversi
  // kurs yang sama dengan catatan asal), bukan seluruh donasi.
  const jumlahAsal = Number(asal.jumlah) || 0;
  const refundUsd = Number(refund?.amount?.value);
  const captureUsd = Number(
    String(asal.keterangan ?? "").match(/US\$([0-9]+(?:\.[0-9]+)?)/)?.[1]
  );
  const jumlahBalik =
    Number.isFinite(refundUsd) && refundUsd > 0 && Number.isFinite(captureUsd) && captureUsd > 0
      ? Math.min(jumlahAsal, Math.round(jumlahAsal * (refundUsd / captureUsd)))
      : jumlahAsal;
  return insertTransaksiIdempoten(db, {
    tanggal: tanggalJakarta(refund?.create_time),
    keterangan: `Pengembalian donasi PayPal (refund) ${penandaRefund}`,
    kategori: "Donasi Online",
    tipe: "keluar",
    jumlah: jumlahBalik,
  }, `paypal:refund:${refundId}:keluar`);
}

// ── Verifikasi webhook ─────────────────────────────────────────────────
export async function webhookPayPalSah(
  cfg: PayPalConfig,
  headers: Headers,
  event: any
): Promise<boolean> {
  if (!cfg.webhookId) return false;
  const { status, data } = await paypalApi(cfg, "/v1/notifications/verify-webhook-signature", {
    method: "POST",
    body: {
      auth_algo: headers.get("paypal-auth-algo") || "",
      cert_url: headers.get("paypal-cert-url") || "",
      transmission_id: headers.get("paypal-transmission-id") || "",
      transmission_sig: headers.get("paypal-transmission-sig") || "",
      transmission_time: headers.get("paypal-transmission-time") || "",
      webhook_id: cfg.webhookId,
      webhook_event: event,
    },
  });
  return status < 300 && data?.verification_status === "SUCCESS";
}
