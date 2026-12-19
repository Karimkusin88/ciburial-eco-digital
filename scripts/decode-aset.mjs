// Aset biner (font ramping, tekstur, ikon manifest) disimpan sebagai
// base64 teks di aset-b64/ karena jalur push snapshot hanya menerima
// UTF-8. Skrip ini mengembalikannya jadi berkas biner sebelum build.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const PETA = {
  "dm-sans.woff2.b64": "app/fonts/dm-sans.woff2",
  "fraunces-normal.woff2.b64": "app/fonts/fraunces-normal.woff2",
  "fraunces-italic.woff2.b64": "app/fonts/fraunces-italic.woff2",
  "tekstur-terrazzo.jpg.b64": "public/tekstur-terrazzo.jpg",
  "icon-192x192.png.b64": "public/icon-192x192.png",
  "icon-512x512.png.b64": "public/icon-512x512.png",
  "sponsor-iys-works.png.b64": "public/sponsor-iys-works.png",
  "og-ciburial.jpg.b64": "public/og-ciburial.jpg",
  "logo-paypal.png.b64": "public/logo-paypal.png",
  "logo-paypal-simbol.png.b64": "public/logo-paypal-simbol.png",
  "icon-admin-utama-192.png.b64": "public/icon-admin-utama-192.png",
  "icon-admin-utama-512.png.b64": "public/icon-admin-utama-512.png",
  "icon-admin-bendahara-192.png.b64": "public/icon-admin-bendahara-192.png",
  "icon-admin-bendahara-512.png.b64": "public/icon-admin-bendahara-512.png",
  "icon-admin-layanan-192.png.b64": "public/icon-admin-layanan-192.png",
  "icon-admin-layanan-512.png.b64": "public/icon-admin-layanan-512.png",
  "icon-admin-marketplace-192.png.b64": "public/icon-admin-marketplace-192.png",
  "icon-admin-marketplace-512.png.b64": "public/icon-admin-marketplace-512.png",
  "icon-admin-konten-192.png.b64": "public/icon-admin-konten-192.png",
  "icon-admin-konten-512.png.b64": "public/icon-admin-konten-512.png",
  "story-grid-ubay.jpg.b64": "public/story-grid-ubay.jpg",
};

for (const [sumber, tujuan] of Object.entries(PETA)) {
  const b64 = readFileSync(new URL(`../aset-b64/${sumber}`, import.meta.url), "utf8").trim();
  mkdirSync(dirname(tujuan), { recursive: true });
  writeFileSync(tujuan, Buffer.from(b64, "base64"));
}
console.log("aset biner dipulihkan:", Object.keys(PETA).length, "berkas");
