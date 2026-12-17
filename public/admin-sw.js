// Service worker LAMA scope /admin — sekarang hanya membersihkan diri.
//
// Dulu satu worker scope /admin melayani kelima portal, sehingga Chrome
// hanya mau memasang satu aplikasi admin. Sekarang tiap portal punya
// worker sendiri di /admin/apps/<portal>/sw.js dengan scope sibling.
// Worker lama ini, begitu ter-update di HP yang pernah memasangnya,
// menghapus cache ikon lama dan membatalkan registrasinya sendiri agar
// tidak lagi mengendalikan halaman admin atau menghalangi pemasangan
// lima aplikasi portal yang baru. Aplikasi lama yang terpasang tetap
// perlu dihapus manual dari layar utama (lihat halaman Pasang Admin).
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith("admin-ciburial-ikon"))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.registration.unregister())
      .then(() => self.clients.claim())
  );
});

// Tidak menangani fetch: semua permintaan langsung ke jaringan.
