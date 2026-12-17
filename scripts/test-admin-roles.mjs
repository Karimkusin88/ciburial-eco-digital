// Uji matriks peran admin lima portal + badge.
// Jalankan: node --experimental-strip-types scripts/test-admin-roles.mjs
import assert from "node:assert/strict";
import {
  parseAdminRoles,
  peranUntukEmail,
  bolehHalamanAdmin,
  bolehDataAdmin,
  bolehBucketAdmin,
  tugasUntukPeran,
} from "../lib/admin-portal.ts";
import { formatBadge, totalBadge } from "../lib/admin-badge.ts";

// Parsing konfigurasi operator
const peta = parseAdminRoles(
  "Bendahara@Contoh.id:bendahara; operator@contoh.id:layanan+konten ; rusak; x@y.id:superadmin"
);
assert.deepEqual(peta.get("bendahara@contoh.id"), ["bendahara"]);
assert.deepEqual(peta.get("operator@contoh.id"), ["layanan", "konten"]);
assert.equal(peta.has("x@y.id"), false);

// ADMIN_EMAILS selalu utama, tidak bisa diturunkan ADMIN_ROLES
assert.deepEqual(
  peranUntukEmail("ubay@contoh.id", ["ubay@contoh.id"], "ubay@contoh.id:konten"),
  ["utama"]
);
assert.deepEqual(peranUntukEmail("asing@contoh.id", ["ubay@contoh.id"], ""), []);

// Halaman: tiap peran hanya portalnya; Darurat/Pengurus khusus utama
for (const [peran, boleh, tolak] of [
  [["bendahara"], ["/admin/zakat"], ["/admin/warga", "/admin/orders", "/admin/darurat"]],
  [["layanan"], ["/admin/warga", "/admin/posyandu", "/admin/kalender"], ["/admin/zakat", "/admin/darurat", "/admin/toko"]],
  [["marketplace"], ["/admin/orders", "/admin/toko"], ["/admin/warga", "/admin/zakat", "/admin/sponsor"]],
  [["konten"], ["/admin/sponsor", "/admin/kalender"], ["/admin/warga", "/admin/orders", "/admin/darurat"]],
]) {
  for (const h of boleh) assert.equal(bolehHalamanAdmin(peran, h), true, `${peran} ${h}`);
  for (const h of tolak) assert.equal(bolehHalamanAdmin(peran, h), false, `${peran} ${h}`);
}
assert.equal(bolehHalamanAdmin(["utama"], "/admin/darurat"), true);
assert.equal(bolehHalamanAdmin(["bendahara"], "/admin", "?tab=transaksi"), true);
assert.equal(bolehHalamanAdmin(["bendahara"], "/admin", "?tab=pengurus"), false);
assert.equal(bolehHalamanAdmin(["konten"], "/admin", "?tab=kegiatan"), true);
assert.equal(bolehHalamanAdmin(["layanan"], "/admin", ""), true);
assert.equal(bolehHalamanAdmin(["layanan"], "/admin/rute-asing"), false);
assert.equal(bolehHalamanAdmin(["bendahara"], "/admin/portal/bendahara"), true);
assert.equal(bolehHalamanAdmin(["bendahara"], "/admin/portal/layanan"), false);
assert.equal(bolehHalamanAdmin(["utama"], "/admin/portal/konten"), true);

// Data: bendahara catat saja; transaksi lama tidak bisa ubah/hapus
assert.equal(bolehDataAdmin(["bendahara"], "transaksi", "select"), true);
assert.equal(bolehDataAdmin(["bendahara"], "transaksi", "insert"), true);
assert.equal(bolehDataAdmin(["bendahara"], "transaksi", "update"), false);
assert.equal(bolehDataAdmin(["bendahara"], "transaksi", "delete"), false);
assert.equal(bolehDataAdmin(["bendahara"], "transaksi", "upsert"), false);
assert.equal(bolehDataAdmin(["utama"], "transaksi", "delete"), true);
// Default deny lintas portal
assert.equal(bolehDataAdmin(["layanan"], "transaksi", "select"), false);
assert.equal(bolehDataAdmin(["marketplace"], "keluarga", "select"), false);
assert.equal(bolehDataAdmin(["konten"], "pengurus_desa", "select"), false);
assert.equal(bolehDataAdmin(["bendahara"], "keluarga", "select"), false);
// Area sendiri diterima; mutasi terkunci tetap baca-saja generik
assert.equal(bolehDataAdmin(["layanan"], "keluarga", "update"), true);
assert.equal(bolehDataAdmin(["layanan"], "voting", "update"), false);
assert.equal(bolehDataAdmin(["marketplace"], "orders_marketplace", "update"), true);
assert.equal(bolehDataAdmin(["marketplace"], "orders_marketplace", "delete"), false);
assert.equal(bolehDataAdmin(["konten"], "kegiatan", "delete"), true);
assert.equal(bolehDataAdmin(["layanan", "konten"], "iklan", "insert"), true);

// Bucket storage per portal
assert.equal(bolehBucketAdmin(["layanan"], "foto-kandidat"), true);
assert.equal(bolehBucketAdmin(["konten"], "foto-kandidat"), false);
assert.equal(bolehBucketAdmin(["bendahara"], "ciburial-assets"), false);
assert.equal(bolehBucketAdmin(["utama"], "dokumen-hub"), true);

// Menu hanya tugas peran; utama melihat Darurat+Pengurus
assert.equal(tugasUntukPeran(["bendahara"]).some((t) => t.href === "/admin/darurat"), false);
assert.equal(tugasUntukPeran(["utama"]).some((t) => t.href === "/admin/darurat"), true);
assert.equal(tugasUntukPeran(["utama"]).some((t) => t.href === "/admin?tab=pengurus"), true);

// Badge: padat 99+, total per daftar
assert.equal(formatBadge(0), "");
assert.equal(formatBadge(2), "2");
assert.equal(formatBadge(99), "99");
assert.equal(formatBadge(100), "99+");
assert.equal(totalBadge({ a: 2, b: 3 }, ["a"]), 2);
assert.equal(totalBadge({ a: 2, b: 3 }), 5);

console.log("test-admin-roles: semua lulus");
