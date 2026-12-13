// lib/api-guard.ts — helper server untuk API verifikasi warga:
// rate limit per IP (in-memory) + validasi input. Hanya server.
import { NextRequest, NextResponse } from "next/server";

if (typeof window !== "undefined") {
  throw new Error("api-guard hanya boleh dipakai di server.");
}

// ── Rate limit sederhana: jendela geser per IP per bucket ──────────────
// In-memory cukup untuk kiosk kampung; reset tiap instance serverless
// bangun ulang, jadi ini rem kasar anti brute-force, bukan pagar mutlak.
const hits = new Map<string, number[]>();

export function rateLimited(req: NextRequest, bucket: string, max = 20, windowMs = 60_000): boolean {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "unknown";
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  arr.push(now);
  hits.set(key, arr);
  if (hits.size > 5000) hits.clear(); // jaga memori
  return arr.length > max;
}

export function tooMany(): NextResponse {
  return NextResponse.json(
    { ok: false, error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." },
    { status: 429 }
  );
}

export function badRequest(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 400 });
}

export function notFound(error: string): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 404 });
}

export function serverError(error = "Layanan sedang tidak tersedia. Coba lagi nanti."): NextResponse {
  return NextResponse.json({ ok: false, error }, { status: 503 });
}

/** Normalisasi UID NFC: buang pemisah, huruf besar, hanya heksadesimal. */
export function parseNfcId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  if (clean.length < 4 || clean.length > 32) return null;
  return clean;
}

const UUID_RE = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
export function parseUuid(value: unknown): string | null {
  return typeof value === "string" && UUID_RE.test(value) ? value : null;
}

export async function readJson(req: NextRequest): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
