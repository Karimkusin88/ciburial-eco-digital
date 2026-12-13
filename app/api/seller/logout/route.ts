import { NextResponse } from "next/server";
import { SELLER_COOKIE } from "@/lib/seller-server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: SELLER_COOKIE, value: "", httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
