// Analytics lama digabung ke halaman utama admin (termasuk ringkasan
// pengaduan dan saldo kas dari semua transaksi). Rute ini hanya mengarahkan
// agar tautan/bookmark lama tidak putus. Data dummy acak sudah dihapus.
import { redirect } from "next/navigation";

export default function DashboardRedirect() {
  redirect("/admin");
}
