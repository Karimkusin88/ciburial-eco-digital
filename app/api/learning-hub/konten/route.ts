import { NextResponse } from "next/server";
import { ambilEbookOtomatis, ambilVideoOtomatis } from "@/lib/belajar";

// Konten belajar otomatis bahasa Indonesia (SIBI Kemendikdasmen +
// Kok Bisa? dan Hujan Tanda Tanya). Cache 6 jam: isinya segar berkala
// tanpa membebani sumbernya.
export const revalidate = 21600;

export async function GET() {
  const [ebook, video] = await Promise.all([
    ambilEbookOtomatis().catch(() => []),
    ambilVideoOtomatis().catch(() => []),
  ]);
  return NextResponse.json({ ebook, video });
}
