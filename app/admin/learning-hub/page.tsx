import { redirect } from "next/navigation";

// Admin Ruang Belajar dihapus atas arahan Ubay 16 Des 2026: sudah tidak
// guna. Halaman publik Ruang Belajar (/learning-hub) tetap berjalan.
export default function AdminRuangBelajarDihapus() {
  redirect("/admin");
}
