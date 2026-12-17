/* Midtrans Snap dimuat hanya saat pengguna benar-benar membayar,
   bukan di setiap halaman. Sebelumnya snap.js (pihak ketiga)
   ikut dimuat lazyOnload di layout untuk semua pengunjung,
   menekan Best Practices/performa mobile beranda. */

type Snap = { pay: (token: string, opsi: Record<string, unknown>) => void };

let janji: Promise<Snap | null> | null = null;

export function ambilSnap(): Promise<Snap | null> {
  const w = window as unknown as { snap?: Snap };
  if (w.snap?.pay) return Promise.resolve(w.snap);
  if (janji) return janji;
  janji = new Promise((selesai) => {
    const skrip = document.createElement("script");
    skrip.src = process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === "true"
      ? "https://app.midtrans.com/snap/snap.js"
      : "https://app.sandbox.midtrans.com/snap/snap.js";
    skrip.dataset.clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? "";
    skrip.onload = () => selesai(w.snap?.pay ? w.snap : null);
    skrip.onerror = () => { janji = null; selesai(null); };
    document.head.appendChild(skrip);
  });
  return janji;
}
