import { NextResponse } from "next/server";

// Login pembeli dimatikan sementara: OTP sebelumnya hanya mock
// (kode 4 digit apa pun diterima). Aktifkan lagi hanya setelah OTP
// sungguhan tersimpan di server (hash + kedaluwarsa + batas percobaan).
export async function POST() {
  return NextResponse.json(
    { success: false, message: "Login pembeli sedang dinonaktifkan demi keamanan." },
    { status: 503 }
  );
}
