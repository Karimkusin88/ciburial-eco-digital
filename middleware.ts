import { NextRequest, NextResponse } from "next/server";

// Teruskan pathname ke layout admin + arahkan /admin/* tanpa cookie sesi
// ke /admin/login. Verifikasi token penuh tetap di layout/API (server).
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const headers = new Headers(req.headers);
  headers.set("x-pathname", pathname);
  if (pathname.startsWith("/admin") && !pathname.startsWith("/admin/login")
      && !pathname.startsWith("/admin/atur-password")
      && !req.cookies.get("ciburial_admin_token")?.value) {
    return NextResponse.redirect(new URL("/admin/login", req.url));
  }
  return NextResponse.next({ request: { headers } });
}

export const config = { matcher: ["/admin/:path*"] };
