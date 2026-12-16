// Kamus Inggris untuk antarmuka penjual:
// app/seller/page.tsx (masuk penjual) dan app/seller/dashboard/page.tsx.
// Kunci = teks Indonesia persis seperti tampil di DOM (termasuk fragmen
// JSX di sekitar nilai dinamis, placeholder, aria-label, alt, label
// status pesanan, dan label kategori produk). Nama produk/toko/orang
// dari data warga tidak diterjemahkan.

export const KAMUS_PENJUAL: Record<string, string> = {
  // ---- Masuk penjual (app/seller/page.tsx) ----
  "Kembali": "Back",
  "Masuk sebagai penjual": "Log in as a seller",
  "Untuk penjual warga Ciburial yang sudah didaftarkan admin: tempel Kartu Warga di belakang HP, atau masuk dengan nomor WhatsApp terdaftar pakai kode OTP / password.":
    "For Ciburial resident sellers registered by the admin: tap your Resident Card on the back of your phone, or log in with your registered WhatsApp number using an OTP code / password.",
  "Kartu Warga": "Resident Card",
  "Nomor WA": "WhatsApp Number",
  "Batal": "Cancel",
  "Tempel Kartu Warga": "Tap Resident Card",
  "Tempelkan Kartu Warga di belakang HP, tahan sampai terbaca…":
    "Tap your Resident Card on the back of your phone and hold it until it is read…",
  "Kode OTP": "OTP Code",
  "Nomor WhatsApp terdaftar": "Registered WhatsApp number",
  "Contoh: 08123456789": "Example: 08123456789",
  "Password penjual": "Seller password",
  "Password yang diatur di dashboard": "The password set in the dashboard",
  "Memeriksa…": "Checking…",
  "Masuk": "Log in",
  "Belum punya password atau lupa?": "Don't have a password yet, or forgot it?",
  "Masuk pakai kode OTP": "Log in with an OTP code",
  ", lalu atur password di dashboard.": ", then set a password in the dashboard.",
  "Nomor WhatsApp": "WhatsApp number",
  "Memeriksa nomor…": "Checking number…",
  "Kirim kode masuk": "Send login code",
  "Kode masuk dari WhatsApp": "Login code from WhatsApp",
  "4 angka": "4 digits",
  "Kode dikirim ke WhatsApp": "The code was sent to WhatsApp",
  "Ganti Nomor": "Change Number",
  "Periksa kode & masuk": "Verify code & log in",

  // Pesan galat masuk penjual
  "HP atau browser ini tidak bisa membaca Kartu Warga. Pakai Chrome di Android yang ada NFC-nya, atau masuk dengan nomor WhatsApp.":
    "This phone or browser cannot read Resident Cards. Use Chrome on an Android phone with NFC, or log in with your WhatsApp number.",
  "Kartu Warga ini belum terdaftar sebagai penjual. Hubungi admin kampung untuk didaftarkan.":
    "This Resident Card is not registered as a seller yet. Contact the village admin to get registered.",
  "Gagal memeriksa kartu:": "Failed to check the card:",
  "Gagal menyalakan pembaca kartu:": "Failed to turn on the card reader:",
  "Kode masuk gagal dikirim. Coba lagi sebentar lagi.":
    "The login code could not be sent. Please try again shortly.",
  "Ada gangguan. Coba lagi sebentar lagi.":
    "Something went wrong. Please try again shortly.",
  "Kode masuk tidak cocok. Periksa lagi kodenya.":
    "The login code doesn't match. Please check the code again.",
  "Nomor WhatsApp atau password salah.":
    "The WhatsApp number or password is incorrect.",

  // ---- Label status pesanan ----
  "Menunggu Pembayaran": "Awaiting Payment",
  "Sudah Dibayar": "Paid",
  "Diproses": "Being Processed",
  "Sedang Dikirim": "On Its Way",
  "Selesai": "Completed",
  "Dibatalkan": "Cancelled",
  "Siap Diambil": "Ready for Pickup",

  // ---- Label kategori produk ----
  "Makanan & Minuman": "Food & Beverages",
  "Hasil Bumi": "Farm Produce",
  "Tanaman Hias": "Ornamental Plants",
  "Kerajinan": "Handicrafts",
  "Elektronik": "Electronics",
  "Jasa": "Services",
  "Lainnya": "Other",

  // ---- Navigasi dasbor ----
  "Toko Terverifikasi": "Verified Store",
  "Katalog Produk": "Product Catalog",
  "Pesanan Masuk": "Incoming Orders",
  "Pengaturan Toko": "Store Settings",
  "Keluar Dasbor": "Leave Dashboard",
  "Ringkasan": "Summary",
  "Produk": "Products",
  "Pesanan": "Orders",
  "Pengaturan": "Settings",
  "Beranda": "Home",
  "Toko": "Store",
  "Navigasi penjual": "Seller navigation",

  // ---- Ringkasan dasbor ----
  "Toko warga Ciburial ·": "Ciburial resident store ·",
  "produk": "products",
  "Tambah Produk": "Add Product",
  "Penghasilan bersih bulan ini": "Net earnings this month",
  "Sesudah komisi kampung": "After the village commission of",
  "), ongkir tidak dipotong": "), shipping is not deducted",
  "Total penjualan": "Total sales",
  "pesanan terbayar": "paid orders",
  "Pesanan perlu diproses": "Orders to process",
  "menunggu pembayaran": "awaiting payment",
  "Stok menipis": "Low stock",
  "Stok 5 atau kurang, segera isi": "Stock of 5 or less — restock soon",
  "Semua stok aman": "All stock levels are fine",
  "Perlu tindakan": "Needs attention",
  "pesanan sudah dibayar, menunggu diproses": "paid orders waiting to be processed",
  "Proses": "Process",
  "pesanan ekspedisi belum ada nomor resi": "courier orders have no tracking number yet",
  "Isi resi": "Add tracking",
  "dan": "and",
  "lainnya": "others",
  "stoknya menipis": "are running low on stock",
  "Cek stok": "Check stock",
  "produk beratnya belum diisi, ongkir dihitung 500 gram":
    "products have no weight set, so shipping is calculated as 500 grams",
  "Lengkapi": "Complete",
  "Penjualan 7 hari terakhir": "Sales in the last 7 days",
  "rb": "k",
  "Sen": "Mon",
  "Sel": "Tue",
  "Rab": "Wed",
  "Kam": "Thu",
  "Jum": "Fri",
  "Sab": "Sat",
  "Min": "Sun",
  "Produk terlaris": "Best-selling products",
  "Belum ada penjualan terbayar. Produk terlaris akan tampil di sini.":
    "No paid sales yet. Your best-selling products will appear here.",
  "terjual": "sold",
  "Pesanan terbaru": "Latest orders",
  "Lihat semua": "See all",
  "Belum ada pesanan masuk.": "No orders yet.",
  "Pembeli": "Buyer",

  // ---- Katalog produk ----
  "Kelola daftar produk, harga, dan foto jualan Anda.":
    "Manage your product list, prices, and selling photos.",
  "Edit Produk": "Edit Product",
  "Tambah Produk Baru": "Add New Product",
  "Nama Produk *": "Product Name *",
  "Contoh: Keripik Singkong Balado": "Example: Spicy Cassava Chips",
  "Harga (Rp) *": "Price (Rp) *",
  "Kategori": "Category",
  "Stok": "Stock",
  "Contoh: 20": "Example: 20",
  "Kosongkan bila stok selalu tersedia. Stok 0 tampil habis di marketplace.":
    "Leave blank if stock is always available. Stock of 0 shows as sold out in the marketplace.",
  "Berat per produk (gram)": "Weight per product (grams)",
  "Contoh: 500": "Example: 500",
  "Untuk menghitung ongkir ekspedisi. Kosong = dihitung 500 gram.":
    "Used to calculate courier shipping. Blank = calculated as 500 grams.",
  "Deskripsi Produk": "Product Description",
  "Ceritakan detail produk Anda di sini...": "Describe your product in detail here...",
  "Foto Produk (Maks 5) *": "Product Photos (Max 5) *",
  "Tambah": "Add",
  "Format JPG, PNG. Foto pertama otomatis akan menjadi cover/thumbnail produk di halaman pembeli.":
    "JPG or PNG format. The first photo automatically becomes the product cover/thumbnail on the buyer's page.",
  "Simpan Produk": "Save Product",
  "Cari produk di toko ini": "Search products in this store",
  "Toko Masih Kosong": "Your Store Is Still Empty",
  "Anda belum menambahkan produk apapun. Yuk, mulai isi etalase toko Anda sekarang!":
    "You haven't added any products yet. Let's start filling your store shelf now!",
  "Stok tersedia": "In stock",
  "Stok habis": "Out of stock",
  "gram": "grams",
  "· berat belum diisi": "· weight not set yet",
  "Hapus": "Delete",

  // ---- Pesanan ----
  "Kelola Pesanan": "Manage Orders",
  "Saring status pesanan": "Filter order status",
  "Semua": "All",
  "Menunggu bayar": "Awaiting payment",
  "Perlu diproses": "To process",
  "Dikirim / Siap diambil": "Shipped / Ready for pickup",
  "Belum Ada Pesanan": "No Orders Yet",
  "Toko Anda belum menerima pesanan baru. Jangan lupa bagikan link toko Anda ke warga!":
    "Your store hasn't received any new orders yet. Don't forget to share your store link with residents!",
  "Tidak ada pesanan dengan status ini.": "There are no orders with this status.",
  "Total Dibayar Pembeli": "Total Paid by Buyer",
  "Barang": "Items",
  "+ ongkir": "+ shipping",
  "Komisi kampung": "Village commission",
  "· Penghasilan bersih:": "· Net earnings:",
  "Kirim:": "Ship via:",
  "Ekspedisi": "Courier",
  "estimasi": "estimated",
  "Diantar kurir kampung": "Delivered by village courier",
  "Diambil pembeli di Pos Kampung": "Picked up by the buyer at the Village Post",
  "No. resi:": "Tracking no.:",
  "Rincian Item:": "Item Details:",
  "Informasi Pembeli:": "Buyer Information:",
  "Tanpa nama": "No name",
  "Desa": "Village",
  "Kec.": "Subdistrict",
  "Hubungi via WA": "Contact via WhatsApp",
  "Catatan Pembeli:": "Buyer's Note:",
  "Menunggu pembayaran pembeli — pesanan baru bisa diproses setelah statusnya Sudah Dibayar.":
    "Waiting for the buyer's payment — the order can only be processed once its status is Paid.",
  "Terima & Proses Pesanan": "Accept & Process Order",
  "Nomor resi": "Tracking number",
  "Simpan resi": "Save tracking",
  "Siap Diambil di Pos": "Ready for Pickup at the Post",
  "Kirim Pesanan": "Ship Order",
  "Tandai Selesai": "Mark as Completed",
  "Batalkan Pesanan": "Cancel Order",

  // ---- Pengaturan toko & password ----
  "Foto Toko": "Store Photo",
  "Ubah Foto": "Change Photo",
  "Disarankan resolusi 1:1, max 2MB.": "Recommended resolution 1:1, max 2MB.",
  "Nama Toko": "Store Name",
  "Masukkan nama toko": "Enter the store name",
  "Deskripsi Toko": "Store Description",
  "Ceritakan tentang toko dan produk yang Anda jual (Slogan, jam buka, dll)":
    "Tell people about your store and the products you sell (slogan, opening hours, etc.)",
  "Simpan Pengaturan": "Save Settings",
  "Password Penjual": "Seller Password",
  "Password penjual belum diaktifkan di database. Hubungi admin kampung.":
    "Seller passwords have not been enabled in the database yet. Contact the village admin.",
  "Password sudah terpasang. Masuk berikutnya bisa pakai nomor WhatsApp toko":
    "A password is already set. Next time you can log in with the store's WhatsApp number",
  "+ password. Lupa? Reset di sini pakai kode OTP WhatsApp.":
    "+ password. Forgot it? Reset it here with a WhatsApp OTP code.",
  "Belum ada password. Atur di sini, berikutnya masuk cukup nomor WhatsApp toko":
    "No password yet. Set one here, and next time you can log in with just the store's WhatsApp number",
  "+ password, tanpa menunggu OTP.": "+ password, without waiting for an OTP.",
  "Kode OTP WhatsApp toko": "Store WhatsApp OTP code",
  "Mengirim…": "Sending…",
  "Kirim OTP": "Send OTP",
  "OTP dikirim ke nomor WhatsApp yang didaftarkan admin untuk toko ini.":
    "The OTP is sent to the WhatsApp number the admin registered for this store.",
  "Atau password lama": "Or your old password",
  "Password lama": "Old password",
  "Isi salah satu saja: kode OTP atau password lama.":
    "Fill in just one: the OTP code or your old password.",
  "Password baru": "New password",
  "Minimal 8 karakter": "At least 8 characters",
  "Ulangi password baru": "Repeat new password",
  "Ketik ulang password baru": "Re-type the new password",
  "Reset Password": "Reset Password",
  "Simpan Password": "Save Password",

  // ---- Pesan alert/confirm dasbor ----
  "Gagal upload": "Upload failed",
  "Maksimal 5 foto per produk.": "A maximum of 5 photos per product.",
  "Gagal mengunggah gambar. Silakan coba lagi.":
    "Failed to upload the image. Please try again.",
  "Gagal upload foto toko:": "Failed to upload the store photo:",
  "Nama toko tidak boleh kosong!": "The store name cannot be empty!",
  "Gagal menyimpan": "Failed to save",
  "Pengaturan toko berhasil disimpan!": "Store settings saved successfully!",
  "Gagal menyimpan:": "Failed to save:",
  "Gagal mengirim OTP": "Failed to send the OTP",
  "OTP terkirim ke WhatsApp toko.": "The OTP has been sent to the store's WhatsApp.",
  "Gagal mengirim OTP:": "Failed to send the OTP:",
  "Password baru minimal 8 karakter.": "The new password must be at least 8 characters.",
  "Ulangi password baru tidak sama.": "The repeated new password doesn't match.",
  "Isi kode OTP dari WhatsApp toko, atau password lama, untuk verifikasi.":
    "Enter the OTP code from the store's WhatsApp, or your old password, to verify.",
  "Gagal menyimpan password": "Failed to save the password",
  "Password penjual tersimpan.": "Seller password saved.",
  "Gagal menyimpan password:": "Failed to save the password:",
  "Nama dan harga valid wajib diisi.": "A name and a valid price are required.",
  "Gagal menyimpan produk:": "Failed to save the product:",
  "Hapus produk ini?": "Delete this product?",
  "Batalkan pesanan ini?": "Cancel this order?",
  "Status pesanan gagal diubah. Coba lagi.":
    "The order status could not be changed. Please try again.",
  "Gagal menghubungi server. Status belum berubah.":
    "Failed to reach the server. The status has not changed.",
  "Isi nomor resinya dulu.": "Enter the tracking number first.",
  "Nomor resi gagal disimpan.": "The tracking number could not be saved.",
  "Nomor resi tersimpan. Pembeli bisa melihatnya di Cek Pesanan.":
    "Tracking number saved. The buyer can see it in Track Order.",
  "Gagal menghubungi server. Nomor resi belum tersimpan.":
    "Failed to reach the server. The tracking number has not been saved.",
};
