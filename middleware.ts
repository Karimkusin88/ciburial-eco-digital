import { NextRequest, NextResponse } from "next/server";

// Middleware admin (edge): teruskan pathname+query ke layout, arahkan
// /admin/* tanpa sesi ke /admin/login?next=<halaman semula>, dan perbarui
// sesi diam-diam saat access token kedaluwarsa tetapi refresh_token masih
// ada. Verifikasi token penuh tetap di layout/API (server); di sini exp
// JWT hanya dibaca (tanpa verifikasi tanda tangan) untuk memutuskan perlu
// refresh atau tidak — token hasil refresh tetap dicek emailnya terhadap
// ADMIN_EMAILS + ADMIN_ROLES, dan layout memverifikasi access token baru.
//
// Nama cookie harus sama dengan lib/admin-auth.ts (middleware edge tidak
// mengimpor file itu karena memakai next/headers).
const ACCESS_COOKIE = "ciburial_admin_token";
const REFRESH_COOKIE = "ciburial_admin_refresh";
const REFRESH_MAX_AGE = 30 * 24 * 60 * 60;
// Refresh sedikit sebelum kedaluwarsa agar halaman tidak sempat 401.
const SKEW_MS = 30_000;

interface TokensBaru { accessToken: string; refreshToken: string; expiresIn: number }

function cookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

function setCookies(res: NextResponse, t: TokensBaru) {
  res.cookies.set(ACCESS_COOKIE, t.accessToken, cookieOptions(t.expiresIn));
  res.cookies.set(REFRESH_COOKIE, t.refreshToken, cookieOptions(REFRESH_MAX_AGE));
}

function clearCookies(res: NextResponse) {
  res.cookies.set(ACCESS_COOKIE, "", cookieOptions(0));
  res.cookies.set(REFRESH_COOKIE, "", cookieOptions(0));
}

/** exp JWT (ms) tanpa verifikasi; null bila token tidak terbaca. */
function jwtExpMs(token: string | undefined): number | null {
  if (!token) return null;
  const bagian = token.split(".");
  if (bagian.length !== 3) return null;
  try {
    const payload = bagian[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, "="));
    const exp = (JSON.parse(json) as { exp?: unknown }).exp;
    return typeof exp === "number" ? exp * 1000 : null;
  } catch { return null; }
}

/** Tujuan kembali yang aman: hanya path /admin internal (anti open-redirect). */
function safeAdminNext(next: string | null): string {
  if (!next) return "/admin";
  const v = next.trim();
  if (!v || v.length > 512 || /[\s\\]/.test(v) || /[\u0000-\u001f\u007f]/.test(v)) return "/admin";
  if (!v.startsWith("/admin")) return "/admin";
  const rest = v.slice("/admin".length);
  if (rest !== "" && !rest.startsWith("/") && !rest.startsWith("?") && !rest.startsWith("#"))
    return "/admin";
  if (rest.startsWith("//")) return "/admin";
  const pathOnly = v.split(/[?#]/)[0];
  if (pathOnly === "/admin/login" || pathOnly === "/admin/atur-password") return "/admin";
  return v;
}

/** Tukar refresh_token via REST Supabase Auth (aman di edge). */
async function refreshSession(refreshToken: string): Promise<TokensBaru | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const dariUtama = (process.env.ADMIN_EMAILS ?? "")
    .split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  // Operator ADMIN_ROLES: email:peran+peran;entri-lain. Di sini cukup
  // daftar emailnya; peran pastinya diperiksa layout/API server.
  const dariPeran = (process.env.ADMIN_ROLES ?? "")
    .split(/[;\n]/)
    .map((entri) => {
      const titik = entri.lastIndexOf(":");
      const email = titik > 0 ? entri.slice(0, titik).trim().toLowerCase() : "";
      const peran = titik > 0 ? entri.slice(titik + 1).toLowerCase() : "";
      return /^[^\s@:]+@[^\s@]+\.[^\s@:]+$/.test(email) &&
        /(utama|bendahara|layanan|marketplace|konten)/.test(peran) ? email : "";
    })
    .filter(Boolean);
  const allowed = [...new Set([...dariUtama, ...dariPeran])];
  if (!url || !anon || allowed.length === 0) return null;
  try {
    const res = await fetch(`${url}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: anon },
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
    if (!res.ok) return null;
    const j = (await res.json().catch(() => null)) as {
      access_token?: string; refresh_token?: string; expires_in?: number;
      user?: { email?: string };
    } | null;
    const email = j?.user?.email?.toLowerCase();
    if (!j?.access_token || !j.refresh_token || !email || !allowed.includes(email)) return null;
    return {
      accessToken: j.access_token,
      refreshToken: j.refresh_token,
      expiresIn: typeof j.expires_in === "number" && j.expires_in > 0 ? j.expires_in : 3600,
    };
  } catch { return null; }
}

/* ── Aplikasi PWA per portal ───────────────────────────────────────
   Tiap portal adalah aplikasi terpasang terpisah dengan scope sibling
   /admin/apps/<portal>/ (scope sama /admin terbukti hanya jadi satu
   aplikasi di HP). URL di dalam scope di-rewrite ke halaman admin
   existing; alamat browser tetap di scope portal itu. */
/** Petakan URL aplikasi portal -> halaman admin existing di baliknya. */
function petakanApp(pathname: string): { portal: string; bawah: string } | null {
  const m = /^\/admin\/apps\/(utama|bendahara|layanan|marketplace|konten)(\/.*)?$/.exec(pathname);
  if (!m) return null;
  const portal = m[1];
  const sisa = m[2] ?? "/";
  if (sisa === "" || sisa === "/") return { portal, bawah: portal === "utama" ? "/admin" : `/admin/portal/${portal}` };
  if (sisa === "/panel") return { portal, bawah: "/admin" };
  // Manifest/worker portal adalah route aslinya sendiri, bukan rewrite.
  if (sisa === "/manifest.webmanifest" || sisa === "/sw.js") return { portal, bawah: pathname };
  // Cegah sarang aplikasi di dalam aplikasi.
  if (sisa.startsWith("/apps/") || sisa.startsWith("/portal/"))
    return { portal, bawah: portal === "utama" ? "/admin" : `/admin/portal/${portal}` };
  return { portal, bawah: `/admin${sisa}` };
}

/** Header permintaan dengan cookie sesi diganti token baru (untuk layout). */
function headersDenganToken(
  req: NextRequest, pathname: string, search: string, t: TokensBaru,
  appPortal: string | null, alias: string
) {
  const headers = new Headers(req.headers);
  headers.set("x-pathname", pathname);
  headers.set("x-search", search);
  if (appPortal) {
    headers.set("x-admin-app", appPortal);
    headers.set("x-admin-alias", alias);
  }
  const lama = (req.headers.get("cookie") ?? "")
    .split(";").map((s) => s.trim()).filter(Boolean)
    .filter((s) => !s.startsWith(`${ACCESS_COOKIE}=`) && !s.startsWith(`${REFRESH_COOKIE}=`));
  lama.push(`${ACCESS_COOKIE}=${t.accessToken}`, `${REFRESH_COOKIE}=${t.refreshToken}`);
  headers.set("cookie", lama.join("; "));
  return headers;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  // Domain lama langsung ke alamat resmi final dalam satu redirect,
  // termasuk URL tab lama. Webhook pembayaran dikecualikan.
  if (["www.ciburial.my.id", "ciburial.my.id"].includes(req.nextUrl.hostname) &&
      !/^\/api\/(midtrans|paypal)\/webhook$/.test(pathname)) {
    const tab = pathname === "/" ? req.nextUrl.searchParams.get("tab") : null;
    const tujuanTab: Record<string, string> = {
      tentang: "/", kegiatan: "/galeri", proposal: "/proposal",
      transparansi: "/transparansi", marketplace: "/marketplace",
    };
    const tujuan = new URL(tab && tujuanTab[tab] ? tujuanTab[tab] : pathname, "https://www.ciburial.org");
    req.nextUrl.searchParams.forEach((nilai, kunci) => {
      if (kunci !== "tab" || pathname !== "/") tujuan.searchParams.append(kunci, nilai);
    });
    return NextResponse.redirect(tujuan, 308);
  }
  // URL tab lama -> halaman bersih. Parameter lain (termasuk
  // lang=en) dipertahankan; domain lama langsung ke domain resmi
  // agar tidak terjadi redirect berantai.
  if (pathname === "/") {
    const tab = req.nextUrl.searchParams.get("tab");
    const tujuanTab: Record<string, string> = {
      tentang: "/",
      kegiatan: "/galeri",
      proposal: "/proposal",
      transparansi: "/transparansi",
      marketplace: "/marketplace",
    };
    if (tab && tujuanTab[tab]) {
      const tujuan = new URL(tujuanTab[tab], req.url);
      if (["www.ciburial.my.id", "ciburial.my.id"].includes(req.nextUrl.hostname)) {
        tujuan.protocol = "https:";
        tujuan.hostname = "www.ciburial.org";
        tujuan.port = "";
      }
      req.nextUrl.searchParams.forEach((nilai, kunci) => {
        if (kunci !== "tab") tujuan.searchParams.append(kunci, nilai);
      });
      return NextResponse.redirect(tujuan, 308);
    }
  }
  // CSRF lapis kedua: mutasi /api dari browser wajib same-origin.
  // Webhook server-ke-server (Midtrans/PayPal) tidak mengirim Origin,
  // jadi hanya Origin yang ADA dan beda host yang ditolak.
  if (pathname.startsWith("/api/") && ["POST","PUT","PATCH","DELETE"].includes(req.method)) {
    const origin = req.headers.get("origin");
    if (origin) {
      let hostOrigin = "";
      try { hostOrigin = new URL(origin).host; } catch { /* origin rusak = tolak */ }
      if (!hostOrigin || hostOrigin !== req.nextUrl.host) {
        return NextResponse.json({ ok: false, error: "Asal permintaan tidak valid." }, { status: 403 });
      }
    }
    const res = NextResponse.next();
    // Respons API tidak pernah boleh disimpan cache bersama/browser:
    // banyak route membawa data sesi/admin/penjual/pembeli. Endpoint
    // publik yang memang di-cache memasang Cache-Control sendiri di
    // route handler dan menimpa nilai bawaan ini.
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
    return res;
  }
  if (pathname.startsWith("/api/")) {
    const res = NextResponse.next();
    res.headers.set("Cache-Control", "private, no-store, max-age=0");
    return res;
  }
  // Alamat portal lama diarahkan ke aplikasi portalnya.
  const portalLama = /^\/admin\/portal\/(utama|bendahara|layanan|marketplace|konten)\/?$/.exec(pathname);
  if (portalLama)
    return NextResponse.redirect(new URL(`/admin/apps/${portalLama[1]}${search}`, req.url));

  const app = petakanApp(pathname);
  const appPortal = app?.portal ?? null;
  const bawah = app?.bawah ?? pathname;

  const headers = new Headers(req.headers);
  headers.set("x-pathname", bawah);
  headers.set("x-search", search);
  if (appPortal) {
    headers.set("x-admin-app", appPortal);
    headers.set("x-admin-alias", pathname);
  }
  const lewat = () => {
    if (app && bawah !== pathname) {
      const tujuan = new URL(`${bawah}${search}`, req.url);
      return NextResponse.rewrite(tujuan, { request: { headers } });
    }
    return NextResponse.next({ request: { headers } });
  };

  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;
  const expMs = jwtExpMs(access);
  const sekarang = Date.now();
  const accessBerlaku = expMs !== null && expMs > sekarang;
  const perluRefresh = !access || expMs === null || expMs <= sekarang + SKEW_MS;

  const keLogin = (bersihkan: boolean) => {
    // Login tetap di dalam scope aplikasi portal ini.
    const loginPath = appPortal ? `/admin/apps/${appPortal}/login` : "/admin/login";
    const tujuan = new URL(loginPath, req.url);
    tujuan.searchParams.set("next", safeAdminNext(pathname + search));
    const res = NextResponse.redirect(tujuan);
    if (bersihkan) clearCookies(res);
    return res;
  };

  // Manifest + service worker PWA harus bisa dibaca browser tanpa sesi.
  if (pathname === "/admin/manifest.webmanifest") return lewat();
  if (/^\/admin\/apps\/[^/]+\/(manifest\.webmanifest|sw\.js)$/.test(pathname)) return lewat();

  // Halaman atur-password (tautan undangan) tidak diganggu sesi.
  if (bawah.startsWith("/admin/atur-password")) return lewat();

  if (bawah.startsWith("/admin/login")) {
    // Sesi kedaluwarsa tapi refresh masih ada -> perbarui diam-diam lalu
    // kembali ke halaman semula. Access masih berlaku -> tampilkan form
    // seperti biasa (juga pemutus loop bila layout menolak token baru).
    if (refresh && perluRefresh) {
      const baru = await refreshSession(refresh);
      if (baru) {
        const res = NextResponse.redirect(
          new URL(safeAdminNext(req.nextUrl.searchParams.get("next")), req.url));
        setCookies(res, baru);
        return res;
      }
      if (!accessBerlaku) {
        const res = lewat();
        clearCookies(res);
        return res;
      }
    }
    return lewat();
  }

  if (!pathname.startsWith("/admin")) return lewat();

  if (perluRefresh && refresh) {
    const baru = await refreshSession(refresh);
    if (baru) {
      const hdrs = headersDenganToken(req, bawah, search, baru, appPortal, pathname);
      const res = app && bawah !== pathname
        ? NextResponse.rewrite(new URL(`${bawah}${search}`, req.url), { request: { headers: hdrs } })
        : NextResponse.next({ request: { headers: hdrs } });
      setCookies(res, baru);
      return res;
    }
    // Refresh gagal: bila access ternyata masih berlaku (refresh proaktif
    // di jendela skew / gangguan sesaat), jangan tendang admin keluar;
    // layout yang memverifikasi penuh. Selain itu sesi mati -> login.
    if (accessBerlaku) return lewat();
    return keLogin(true);
  }

  if (!access) return keLogin(false);
  if (!accessBerlaku && !refresh) return keLogin(true);
  return lewat();
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
