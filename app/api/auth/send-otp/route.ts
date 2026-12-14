import { NextResponse } from "next/server";

// Login pembeli dimatikan sementara (pasangan /api/auth/verify-otp yang
// sudah 503): OTP lama tidak pernah disimpan server — kode dikembalikan
// ke browser sebagai mock_otp bila Fonnte kosong, dan verifikasinya
// menerima kode apa pun. Route ini tidak mengirim WhatsApp dan tidak
// membuat kode apa pun. Aktifkan lagi hanya setelah OTP sungguhan
// tersimpan di server (hash + kedaluwarsa + batas percobaan).
// Belanja dan lacak pesanan tetap bisa tanpa login (checkout tamu).
export async function POST() {
  return NextResponse.json(
    {
      success: false,
      message:
        "Login pembeli sedang dinonaktifkan demi keamanan. Anda tetap bisa berbelanja dan melacak pesanan tanpa login.",
    },
    { status: 503 }
  );
}
