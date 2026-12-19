// lib/buku-kas-server.ts — pencatatan buku kas otomatis yang idempoten.
//
// Kolom transaksi.kunci_idempoten mempunyai unique index parsial
// (SQL audit 19 Des 2026). Semua jalur otomatis memakai kunci
// deterministik dari identitas peristiwa pembayaran/komisi, sehingga
// webhook paralel atau retry provider tidak bisa mencatat baris yang
// sama dua kali. Konflik unik berarti peristiwa itu sudah tercatat,
// bukan kegagalan server.

if (typeof window !== "undefined") {
  throw new Error("buku-kas-server hanya boleh dipakai di server.");
}

type BarisTransaksi = Record<string, unknown>;

function kolomKunciBelumAda(error: any): boolean {
  const pesan = String(error?.message ?? "");
  return (
    error?.code === "42703" ||
    error?.code === "PGRST204" ||
    /kunci_idempoten/i.test(pesan)
  );
}

/**
 * Insert satu baris transaksi berkunci unik.
 * Mengembalikan true bila baris baru tercatat, false bila kunci yang
 * sama sudah ada. Error lain diteruskan ke pemanggil.
 */
export async function insertTransaksiIdempoten(
  db: any,
  baris: BarisTransaksi,
  kunciIdempoten: string
): Promise<boolean> {
  const { error } = await db.from("transaksi").insert({
    ...baris,
    kunci_idempoten: kunciIdempoten,
  });
  if (!error) return true;
  if (error.code === "23505") return false;
  if (kolomKunciBelumAda(error)) {
    // Lingkungan lama yang SQL auditnya belum jalan: jangan sampai
    // pencatatan uang berhenti total. Dedupe keterangan lama di
    // pemanggil tetap berlaku; produksi Ciburial sudah punya kolomnya.
    const { error: errorLama } = await db.from("transaksi").insert(baris);
    if (errorLama) throw errorLama;
    return true;
  }
  throw error;
}

/**
 * Insert beberapa baris sebagai satu batch atomik berkunci unik.
 * Dipakai pasangan masuk+keluar yang tidak boleh tercatat separuh.
 */
export async function insertTransaksiIdempotenBatch(
  db: any,
  baris: Array<{ data: BarisTransaksi; kunciIdempoten: string }>
): Promise<boolean> {
  const { error } = await db.from("transaksi").insert(
    baris.map(({ data, kunciIdempoten }) => ({
      ...data,
      kunci_idempoten: kunciIdempoten,
    }))
  );
  if (!error) return true;
  if (error.code === "23505") return false;
  if (kolomKunciBelumAda(error)) {
    const { error: errorLama } = await db
      .from("transaksi")
      .insert(baris.map(({ data }) => data));
    if (errorLama) throw errorLama;
    return true;
  }
  throw error;
}
