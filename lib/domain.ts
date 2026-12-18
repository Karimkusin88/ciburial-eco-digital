// Domain utama situs. Saklar migrasi ciburial.my.id -> ciburial.org:
// selama NEXT_PUBLIC_SITUS_URL belum diset ke domain baru di Vercel,
// semua canonical/tautan tetap memakai domain lama yang hidup.
// Setelah DNS ciburial.org mengarah ke Vercel dan HTTPS terbit, set
// NEXT_PUBLIC_SITUS_URL=https://www.ciburial.org lalu redeploy:
// canonical, sitemap, robots, tautan WA, dan redirect domain lama
// (next.config.mjs) berpindah serentak. Nilai selain dua domain resmi
// diabaikan agar salah ketik env tidak memutus situs.
const DOMAIN_BARU = "https://www.ciburial.org";
const DOMAIN_LAMA = "https://www.ciburial.my.id";
export const SITUS =
  process.env.NEXT_PUBLIC_SITUS_URL === DOMAIN_BARU ? DOMAIN_BARU : DOMAIN_LAMA;
export const DOMAIN_TAMPIL = SITUS.replace("https://", "");
