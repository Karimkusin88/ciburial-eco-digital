// POST /api/ronda/admin { aksi, ... } — semua mutasi Ronda lengkap
// lewat satu pintu sesi admin + service role, supaya aturan mainnya
// (snapshot regu, tukar jadwal, kontribusi masuk Transparansi, dsb)
// tidak bisa dilewati jalur generik. Baca data tetap lewat
// /api/admin/data (tabel ronda ditambahkan ke allowlist di sana).
import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin, isServiceRoleReady } from "@/lib/supabase-server";
import { parseUuid, readJson } from "@/lib/api-guard";
import {
  ADMIN_COOKIE, ADMIN_REFRESH_COOKIE, resolveAdminSession, setAdminCookies,
  sesiBoleh,
} from "@/lib/admin-auth";
import { hariWib } from "@/lib/warga-server";
import { siaranKeamananWa } from "@/lib/wa-warga-server";
import {
  ambilPengaturanKeamanan, ambilRegu, balikKontribusiRonda,
  catatKontribusiRonda, fmtRp, generateReguHarian, layakRonda,
  PESAN_TIDAK_LAYAK_RONDA,
  JENIS_LAPORAN_RONDA, kirimRingkasanRonda, LABEL_STATUS_PETUGAS,
  pengingatPetugasRonda, pesanKeamanan, petugasJadwal, reguUntukTanggal,
  STATUS_PETUGAS,
  tabelRondaBelumAda, terapkanReguKeJadwal, terapkanReguMendatang,
  type JadwalRonda, type PetugasRonda,
} from "@/lib/ronda-server";

type Balas = (body: Record<string, unknown>, status?: number) => NextResponse;

const teks = (v: unknown, maks: number) =>
  typeof v === "string" ? v.trim().slice(0, maks) : "";

async function ambilJadwal(db: any, id: string): Promise<JadwalRonda | null> {
  let q = await db.from("jadwal_ronda")
    .select("id, tanggal, rt, jam_mulai, jam_selesai, regu_id, regu_nama")
    .eq("id", id).maybeSingle();
  if (q.error && tabelRondaBelumAda(q.error)) {
    q = await db.from("jadwal_ronda")
      .select("id, tanggal, rt, jam_mulai, jam_selesai")
      .eq("id", id).maybeSingle();
  }
  return (q.data as JadwalRonda) ?? null;
}

async function ambilAnggota(db: any, anggotaId: string) {
  const { data } = await db.from("anggota_kk")
    .select("id, kk_id, nama, hubungan, jenis_kelamin, tgl_lahir")
    .eq("id", anggotaId).maybeSingle();
  return data as {
    id: string; kk_id: string; nama: string; hubungan: string;
    jenis_kelamin: string | null; tgl_lahir: string | null;
  } | null;
}

export async function POST(req: NextRequest) {
  const sesi = await resolveAdminSession(
    req.cookies.get(ADMIN_COOKIE)?.value,
    req.cookies.get(ADMIN_REFRESH_COOKIE)?.value
  );
  const balas: Balas = (body, status = 200) => {
    const res = NextResponse.json(body, { status });
    if (sesi?.tokensBaru) setAdminCookies(res, sesi.tokensBaru);
    return res;
  };
  if (!sesi) return balas({ ok: false, error: "Sesi admin tidak valid." }, 401);
  if (!sesiBoleh(sesi, ["layanan"])) return balas({ ok: false, error: "Tugas ini di luar portal Anda." }, 403);
  if (!isServiceRoleReady()) return balas({ ok: false, error: "Layanan sedang tidak tersedia." }, 503);

  const body = (await readJson(req)) ?? {};
  const aksi = teks(body?.aksi, 60);
  const oleh = sesi.email;
  const db = getSupabaseAdmin();
  const sqlBelum = () => balas({
    ok: false,
    error: "Tabel Ronda lengkap belum dibuat. Jalankan supabase/ronda-lengkap.sql sekali di Supabase SQL Editor.",
  }, 503);

  try {
    switch (aksi) {
      /* ── Regu ─────────────────────────────────────────────── */
      case "generate_regu_harian": {
        // Regu Senin–Minggu; isi otomatis membagi rata kepala KK dan
        // anak laki-laki di atas 20 tahun, atau dibuat kosong untuk
        // diisi manual per regu.
        const isiOtomatis = body?.isi_otomatis !== false;
        const hasil = await generateReguHarian(db, isiOtomatis);
        if (!hasil.ok) return hasil.belumAda ? sqlBelum()
          : balas({ ok: false, error: hasil.error ?? "Gagal membuat regu harian." }, 503);
        const rincian = hasil.perRegu.map((r) => `${r.nama} ${r.jumlah}`).join(", ");
        return balas({
          ok: true, hasil,
          msg: `Regu Senin–Minggu siap (${rincian} orang)` +
            (hasil.reguDibuat ? `, ${hasil.reguDibuat} regu baru dibuat` : "") +
            (isiOtomatis
              ? `, ${hasil.anggotaDitambah} warga layak ronda tersusun otomatis, tidak ada yang kelewat, jumlah seimbang campuran muda–tua`
              : ", silakan isi manual per regu dari kepala KK dan anak laki-laki di atas 20 tahun (di atas 60 tahun tidak dimasukkan)") +
            (hasil.anggotaDikeluarkan
              ? `, ${hasil.anggotaDikeluarkan} anggota lama dikeluarkan karena tidak layak (termasuk di atas 60 tahun)/dobel`
              : "") + ".",
        });
      }
      case "buat_regu": {
        const nama = teks(body?.nama, 60);
        if (!nama) return balas({ ok: false, error: "Nama regu wajib diisi." }, 400);
        const { data: ada } = await db.from("regu_ronda").select("id, urutan").order("urutan", { ascending: false }).limit(1);
        const urutan = ((ada?.[0]?.urutan as number) ?? -1) + 1;
        const { data, error } = await db.from("regu_ronda")
          .insert({ nama, urutan }).select("id, nama").maybeSingle();
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal membuat regu." }, 503);
        return balas({ ok: true, regu: data, msg: `Regu ${nama} dibuat.` });
      }
      case "ubah_regu": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Regu tidak valid." }, 400);
        const ubahan: Record<string, unknown> = {};
        if (teks(body?.nama, 60)) ubahan.nama = teks(body?.nama, 60);
        if (typeof body?.aktif === "boolean") ubahan.aktif = body.aktif;
        if (Number.isInteger(body?.urutan)) ubahan.urutan = body.urutan;
        if (!Object.keys(ubahan).length) return balas({ ok: false, error: "Tidak ada ubahan." }, 400);
        const { error } = await db.from("regu_ronda").update(ubahan).eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal mengubah regu." }, 503);
        return balas({ ok: true, msg: "Regu diubah." });
      }
      case "hapus_regu": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Regu tidak valid." }, 400);
        const { error } = await db.from("regu_ronda").delete().eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menghapus regu." }, 503);
        return balas({ ok: true, msg: "Regu dihapus. Petugas malam yang sudah terjadwal tidak berubah." });
      }
      case "tambah_anggota_regu": {
        const reguId = parseUuid(body?.regu_id);
        const anggotaId = parseUuid(body?.anggota_id);
        if (!reguId || !anggotaId) return balas({ ok: false, error: "Regu atau warga tidak valid." }, 400);
        const anggota = await ambilAnggota(db, anggotaId);
        if (!anggota) return balas({ ok: false, error: "Warga tidak ditemukan." }, 404);
        if (!layakRonda(anggota)) {
          return balas({ ok: false, error: `${anggota.nama} tidak bisa masuk regu. ${PESAN_TIDAK_LAYAK_RONDA}` }, 400);
        }
        const { error } = await db.from("anggota_regu_ronda").insert({
          regu_id: reguId, anggota_id: anggota.id, kk_id: anggota.kk_id, nama: anggota.nama,
        });
        if (error) {
          if (tabelRondaBelumAda(error)) return sqlBelum();
          if (error.code === "23505") return balas({ ok: false, error: `${anggota.nama} sudah ada di regu itu.` }, 409);
          return balas({ ok: false, error: "Gagal menambah anggota regu." }, 503);
        }
        return balas({ ok: true, msg: `${anggota.nama} masuk regu.` });
      }
      case "hapus_anggota_regu": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Anggota regu tidak valid." }, 400);
        const { error } = await db.from("anggota_regu_ronda").delete().eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal mengeluarkan anggota regu." }, 503);
        return balas({ ok: true, msg: "Anggota dikeluarkan dari regu. Jadwal yang sudah terisi petugas tidak berubah." });
      }
      case "jadikan_ketua": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Anggota regu tidak valid." }, 400);
        const { data: baris } = await db.from("anggota_regu_ronda")
          .select("id, regu_id, nama").eq("id", id).maybeSingle();
        if (!baris) return balas({ ok: false, error: "Anggota regu tidak ditemukan." }, 404);
        await db.from("anggota_regu_ronda").update({ ketua: false }).eq("regu_id", baris.regu_id);
        const { error } = await db.from("anggota_regu_ronda").update({ ketua: true }).eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menandai ketua regu." }, 503);
        return balas({ ok: true, msg: `${baris.nama} jadi ketua regu (penerima ringkasan pagi).` });
      }

      /* ── Jadwal + penerapan regu ──────────────────────────── */
      case "buat_jadwal": {
        const tanggal = teks(body?.tanggal, 10);
        const jamMulai = teks(body?.jam_mulai, 5) || "21:00";
        const jamSelesai = teks(body?.jam_selesai, 5) || "04:00";
        if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
          return balas({ ok: false, error: "Tanggal jadwal belum benar." }, 400);
        }
        const { data: sudahAda } = await db.from("jadwal_ronda")
          .select("id").eq("tanggal", tanggal).limit(1).maybeSingle();
        if (sudahAda) return balas({ ok: false, error: "Jadwal tanggal itu sudah ada." }, 409);
        const { data: jadwal, error } = await db.from("jadwal_ronda")
          .insert({ tanggal, rt: "RW", jam_mulai: jamMulai, jam_selesai: jamSelesai })
          .select("id, tanggal, rt, jam_mulai, jam_selesai").maybeSingle();
        if (error || !jadwal) return balas({ ok: false, error: "Gagal membuat jadwal." }, 503);

        // Regu bergilir otomatis bila regu sudah diisi.
        const reguIdPilihan = parseUuid(body?.regu_id);
        const { regu, belumAda } = await ambilRegu(db);
        const aktif = regu.filter((r) => r.aktif && r.anggota.length > 0);
        const reguMalam = reguIdPilihan
          ? regu.find((r) => r.id === reguIdPilihan) ?? null
          : reguUntukTanggal(aktif, tanggal);
        let catatan = "";
        if (reguMalam && !belumAda) {
          const hasil = await terapkanReguKeJadwal(db, jadwal, reguMalam, oleh);
          catatan = hasil.ok
            ? ` Petugas ${reguMalam.nama} (${hasil.jumlah} orang) langsung terjadwal.`
            : " Regu belum bisa diterapkan.";
        } else if (belumAda) {
          catatan = " Tabel regu belum dibuat, jadwal belum punya petugas.";
        } else {
          catatan = " Belum ada regu berisi anggota, jadwal belum punya petugas.";
        }
        return balas({ ok: true, jadwal, msg: `Jadwal ronda dibuat.${catatan}` });
      }
      case "ubah_jadwal": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Jadwal tidak valid." }, 400);
        const ubahan: Record<string, unknown> = {};
        if (/^\d{4}-\d{2}-\d{2}$/.test(teks(body?.tanggal, 10))) ubahan.tanggal = teks(body?.tanggal, 10);
        if (/^\d{2}:\d{2}$/.test(teks(body?.jam_mulai, 5))) ubahan.jam_mulai = teks(body?.jam_mulai, 5);
        if (/^\d{2}:\d{2}$/.test(teks(body?.jam_selesai, 5))) ubahan.jam_selesai = teks(body?.jam_selesai, 5);
        if (!Object.keys(ubahan).length) return balas({ ok: false, error: "Tidak ada ubahan." }, 400);
        const { error } = await db.from("jadwal_ronda").update(ubahan).eq("id", id);
        if (error) return balas({ ok: false, error: "Gagal mengubah jadwal." }, 503);
        return balas({ ok: true, msg: "Jadwal diubah." });
      }
      case "hapus_jadwal": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Jadwal tidak valid." }, 400);
        const { data: absensi } = await db.from("absensi_ronda")
          .select("id").eq("jadwal_id", id).limit(1);
        if ((absensi ?? []).length > 0) {
          return balas({ ok: false, error: "Jadwal ini sudah punya absensi, tidak bisa dihapus." }, 409);
        }
        const { petugas } = await petugasJadwal(db, id);
        if (petugas.some((p) => p.status === "kontribusi")) {
          return balas({ ok: false, error: "Jadwal ini punya kontribusi uang tercatat di Transparansi, tidak bisa dihapus." }, 409);
        }
        const { error } = await db.from("jadwal_ronda").delete().eq("id", id);
        if (error) return balas({ ok: false, error: "Gagal menghapus jadwal." }, 503);
        return balas({ ok: true, msg: "Jadwal dihapus." });
      }
      case "terapkan_regu": {
        const jadwalId = parseUuid(body?.jadwal_id);
        const reguId = parseUuid(body?.regu_id);
        if (!jadwalId || !reguId) return balas({ ok: false, error: "Jadwal atau regu tidak valid." }, 400);
        const jadwal = await ambilJadwal(db, jadwalId);
        if (!jadwal) return balas({ ok: false, error: "Jadwal tidak ditemukan." }, 404);
        const { regu, belumAda } = await ambilRegu(db);
        if (belumAda) return sqlBelum();
        const reguPilihan = regu.find((r) => r.id === reguId);
        if (!reguPilihan) return balas({ ok: false, error: "Regu tidak ditemukan." }, 404);
        if (!reguPilihan.anggota.length) {
          return balas({ ok: false, error: `${reguPilihan.nama} belum punya anggota.` }, 400);
        }
        const hasil = await terapkanReguKeJadwal(db, jadwal, reguPilihan, oleh);
        if (!hasil.ok) return hasil.belumAda ? sqlBelum()
          : balas({ ok: false, error: hasil.error ?? "Gagal menerapkan regu." }, 503);
        return balas({ ok: true, msg: `${reguPilihan.nama} bertugas malam itu (${hasil.jumlah} petugas).` });
      }
      case "terapkan_regu_mendatang": {
        const hasil = await terapkanReguMendatang(db, oleh);
        if (!hasil.ok) return hasil.belumAda ? sqlBelum()
          : balas({ ok: false, error: hasil.error ?? "Gagal menerapkan regu." }, 400);
        return balas({
          ok: true,
          msg: hasil.jadwalDiisi > 0
            ? `${hasil.jadwalDiisi} jadwal mendatang diisi regu bergilir.`
            : "Semua jadwal mendatang sudah punya petugas.",
        });
      }

      /* ── Petugas per malam ────────────────────────────────── */
      case "tambah_petugas": {
        const jadwalId = parseUuid(body?.jadwal_id);
        const anggotaId = parseUuid(body?.anggota_id);
        if (!jadwalId || !anggotaId) return balas({ ok: false, error: "Jadwal atau warga tidak valid." }, 400);
        const jadwal = await ambilJadwal(db, jadwalId);
        if (!jadwal) return balas({ ok: false, error: "Jadwal tidak ditemukan." }, 404);
        const anggota = await ambilAnggota(db, anggotaId);
        if (!anggota) return balas({ ok: false, error: "Warga tidak ditemukan." }, 404);
        if (!layakRonda(anggota)) {
          return balas({ ok: false, error: `${anggota.nama} tidak bisa jadi petugas ronda. ${PESAN_TIDAK_LAYAK_RONDA}` }, 400);
        }
        const { error } = await db.from("petugas_ronda").insert({
          jadwal_id: jadwalId, anggota_id: anggota.id, kk_id: anggota.kk_id,
          nama: anggota.nama, regu_nama: jadwal.regu_nama ?? null,
          status: "terjadwal", catatan: teks(body?.catatan, 200) || "Ditambah manual oleh admin",
          dicatat_oleh: oleh,
        });
        if (error) {
          if (tabelRondaBelumAda(error)) return sqlBelum();
          if (error.code === "23505") return balas({ ok: false, error: `${anggota.nama} sudah jadi petugas malam itu.` }, 409);
          return balas({ ok: false, error: "Gagal menambah petugas." }, 503);
        }
        return balas({ ok: true, msg: `${anggota.nama} jadi petugas malam itu dan bisa tap e-KTP.` });
      }
      case "hapus_petugas": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Petugas tidak valid." }, 400);
        const { data: petugas } = await db.from("petugas_ronda")
          .select("id, jadwal_id, nama, status").eq("id", id).maybeSingle();
        if (!petugas) return balas({ ok: false, error: "Petugas tidak ditemukan." }, 404);
        if (petugas.status === "hadir" || petugas.status === "kontribusi") {
          return balas({ ok: false, error: `Petugas berstatus ${LABEL_STATUS_PETUGAS[petugas.status]} tidak bisa dihapus; ubah statusnya dulu.` }, 409);
        }
        const { error } = await db.from("petugas_ronda").delete().eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menghapus petugas." }, 503);
        return balas({ ok: true, msg: `${petugas.nama} dilepas dari petugas malam itu.` });
      }
      case "ubah_status_petugas": {
        const id = parseUuid(body?.id);
        const status = teks(body?.status, 20);
        if (!id || !(STATUS_PETUGAS as readonly string[]).includes(status)) {
          return balas({ ok: false, error: "Petugas atau status tidak valid." }, 400);
        }
        const { data: petugasRow } = await db.from("petugas_ronda")
          .select("id, jadwal_id, anggota_id, kk_id, nama, regu_nama, status, catatan, pengganti_anggota_id, pengganti_nama, kontribusi_rp, dicatat_oleh")
          .eq("id", id).maybeSingle();
        if (!petugasRow) return balas({ ok: false, error: "Petugas tidak ditemukan." }, 404);
        const petugas = petugasRow as PetugasRonda;
        const jadwal = await ambilJadwal(db, petugas.jadwal_id);
        if (!jadwal) return balas({ ok: false, error: "Jadwal tidak ditemukan." }, 404);
        const catatan = teks(body?.catatan, 300);

        const ubahan: Record<string, unknown> = {
          status, dicatat_oleh: oleh, updated_at: new Date().toISOString(),
        };
        if (catatan) ubahan.catatan = catatan;
        let pesanTambahan = "";

        if (status === "tukar") {
          const penggantiId = parseUuid(body?.pengganti_anggota_id);
          if (!penggantiId) {
            return balas({ ok: false, error: "Tukar jadwal wajib memilih pengganti." }, 400);
          }
          if (penggantiId === petugas.anggota_id) {
            return balas({ ok: false, error: "Pengganti tidak boleh orang yang sama." }, 400);
          }
          const pengganti = await ambilAnggota(db, penggantiId);
          if (!pengganti) return balas({ ok: false, error: "Pengganti tidak ditemukan." }, 404);
          if (!layakRonda(pengganti)) {
            return balas({ ok: false, error: `${pengganti.nama} tidak bisa jadi pengganti ronda. ${PESAN_TIDAK_LAYAK_RONDA}` }, 400);
          }
          ubahan.pengganti_anggota_id = pengganti.id;
          ubahan.pengganti_nama = pengganti.nama;
          // Pengganti jadi petugas malam itu supaya bisa tap e-KTP.
          const { error: errPengganti } = await db.from("petugas_ronda").insert({
            jadwal_id: jadwal.id, anggota_id: pengganti.id, kk_id: pengganti.kk_id,
            nama: pengganti.nama, regu_nama: petugas.regu_nama,
            status: "terjadwal", catatan: `Pengganti ${petugas.nama} (tukar jadwal)`,
            dicatat_oleh: oleh,
          });
          if (errPengganti && errPengganti.code !== "23505") {
            return balas({ ok: false, error: "Gagal mencatat pengganti." }, 503);
          }
          pesanTambahan = ` ${pengganti.nama} jadi pengganti dan bisa tap e-KTP malam itu.`;
        }

        if (status === "kontribusi") {
          const jumlah = Number(body?.kontribusi_rp);
          if (!Number.isInteger(jumlah) || jumlah < 1000 || jumlah > 10_000_000) {
            return balas({ ok: false, error: "Nominal kontribusi wajib bilangan bulat minimal Rp1.000." }, 400);
          }
          ubahan.kontribusi_rp = jumlah;
          try {
            await catatKontribusiRonda(db, petugas, jadwal, jumlah);
          } catch {
            return balas({ ok: false, error: "Gagal mencatat kontribusi ke Transparansi. Status belum diubah." }, 503);
          }
          pesanTambahan = ` Kontribusi ${fmtRp(jumlah)} tercatat masuk di Transparansi.`;
        } else if (petugas.status === "kontribusi") {
          // Status diganti dari kontribusi: uangnya dibalik keluar agar
          // buku kas tidak mencatat pendapatan yang batal.
          try {
            const dibalik = await balikKontribusiRonda(db, petugas, jadwal);
            if (dibalik > 0) pesanTambahan = ` Kontribusi ${fmtRp(dibalik)} dibalik keluar di Transparansi.`;
          } catch {
            return balas({ ok: false, error: "Gagal membalik kontribusi di Transparansi. Status belum diubah." }, 503);
          }
          ubahan.kontribusi_rp = null;
        }
        if (status !== "tukar") {
          ubahan.pengganti_anggota_id = null;
          ubahan.pengganti_nama = null;
        }

        const { error } = await db.from("petugas_ronda").update(ubahan).eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal mengubah status petugas." }, 503);
        return balas({
          ok: true,
          msg: `${petugas.nama} tercatat ${LABEL_STATUS_PETUGAS[status]}.${pesanTambahan}`,
        });
      }

      /* ── Laporan kejadian ─────────────────────────────────── */
      case "tambah_laporan": {
        const jadwalId = parseUuid(body?.jadwal_id);
        const jenis = teks(body?.jenis, 30);
        const isi = teks(body?.isi, 500);
        if (!jadwalId || !(JENIS_LAPORAN_RONDA as readonly string[]).includes(jenis) || isi.length < 5) {
          return balas({ ok: false, error: "Jadwal, jenis, atau isi laporan belum benar." }, 400);
        }
        const { error } = await db.from("laporan_ronda").insert({
          jadwal_id: jadwalId, jenis, isi,
          lokasi: teks(body?.lokasi, 160) || null,
          nama: "Admin", status: "baru", dicatat_oleh: oleh,
        });
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menyimpan laporan." }, 503);
        return balas({ ok: true, msg: "Laporan kejadian tercatat." });
      }
      case "ubah_status_laporan": {
        const id = parseUuid(body?.id);
        const status = teks(body?.status, 20);
        if (!id || !["baru", "ditindaklanjuti", "selesai"].includes(status)) {
          return balas({ ok: false, error: "Laporan atau status tidak valid." }, 400);
        }
        const { error } = await db.from("laporan_ronda").update({ status }).eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal mengubah status laporan." }, 503);
        return balas({ ok: true, msg: "Status laporan diubah." });
      }
      case "hapus_laporan": {
        const id = parseUuid(body?.id);
        if (!id) return balas({ ok: false, error: "Laporan tidak valid." }, 400);
        const { error } = await db.from("laporan_ronda").delete().eq("id", id);
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menghapus laporan." }, 503);
        return balas({ ok: true, msg: "Laporan dihapus." });
      }

      /* ── WA pribadi ───────────────────────────────────────── */
      case "kirim_pengingat": {
        const jadwalId = parseUuid(body?.jadwal_id);
        if (!jadwalId) return balas({ ok: false, error: "Jadwal tidak valid." }, 400);
        const jadwal = await ambilJadwal(db, jadwalId);
        if (!jadwal) return balas({ ok: false, error: "Jadwal tidak ditemukan." }, 404);
        const hasil = await pengingatPetugasRonda(db, jadwal, oleh, "jadwal");
        return balas({
          ok: true, hasil,
          msg: `Pengingat WA pribadi: ${hasil.terkirim} terkirim dari ${hasil.calon} petugas` +
            (hasil.sudahPernah ? `, ${hasil.sudahPernah} sudah pernah diingatkan` : "") +
            (hasil.tanpaNomor ? `, ${hasil.tanpaNomor} belum ada nomor WA` : "") + ".",
        });
      }
      case "kirim_ringkasan": {
        const jadwalId = parseUuid(body?.jadwal_id);
        if (!jadwalId) return balas({ ok: false, error: "Jadwal tidak valid." }, 400);
        const jadwal = await ambilJadwal(db, jadwalId);
        if (!jadwal) return balas({ ok: false, error: "Jadwal tidak ditemukan." }, 404);
        const hasil = await kirimRingkasanRonda(db, jadwal, oleh);
        return balas({
          ok: true,
          msg: hasil.terkirim
            ? "Ringkasan ronda terkirim WA pribadi ke ketua regu."
            : hasil.sudahPernah
              ? "Ringkasan ronda malam itu sudah pernah terkirim."
              : `Ringkasan belum terkirim: ${hasil.alasan ?? "gagal kirim WA."}`,
        });
      }

      /* ── Siaran keamanan menjelang malam ──────────────────── */
      case "simpan_pengaturan_keamanan": {
        const aktif = body?.aktif === true;
        const hariMentah = Array.isArray(body?.hari) ? body.hari : [];
        const hari = [...new Set(hariMentah
          .map((h: unknown) => Number(h))
          .filter((h: number) => Number.isInteger(h) && h >= 0 && h <= 6))];
        if (aktif && hari.length === 0) {
          return balas({ ok: false, error: "Pilih minimal satu hari kirim, atau matikan siaran keamanan." }, 400);
        }
        const pesan = teks(body?.pesan, 900);
        const { error } = await db.from("pengaturan_ronda").upsert({
          id: 1,
          siaran_keamanan_aktif: aktif,
          siaran_keamanan_hari: hari.join(","),
          siaran_keamanan_pesan: pesan || null,
          diubah_oleh: oleh,
          updated_at: new Date().toISOString(),
        });
        if (error) return tabelRondaBelumAda(error) ? sqlBelum()
          : balas({ ok: false, error: "Gagal menyimpan pengaturan siaran keamanan." }, 503);
        const namaHari = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
        return balas({
          ok: true,
          msg: aktif
            ? `Siaran keamanan aktif pukul 18.30 WIB setiap ${hari.map((h) => namaHari[h]).join(", ")}.`
            : "Siaran keamanan dimatikan. Warga tidak menerima pengingat keamanan terjadwal.",
        });
      }
      case "kirim_siaran_keamanan": {
        if (teks(body?.konfirmasi, 40) !== "KIRIM KEAMANAN") {
          return balas({ ok: false, error: "Ketik KIRIM KEAMANAN untuk mengirim siaran ke semua warga." }, 400);
        }
        const pengaturan = await ambilPengaturanKeamanan(db);
        const hasil = await siaranKeamananWa(db, {
          pesan: pesanKeamanan(pengaturan),
          dikirimOleh: oleh, sumber: "manual", tanggal: hariWib(),
        });
        return balas({
          ok: true, hasil,
          msg: `Siaran keamanan terkirim ke ${hasil.terkirim} dari ${hasil.tujuan} nomor warga` +
            (hasil.gagal ? `, ${hasil.gagal} gagal` : "") +
            (hasil.logBelumAda ? ". Catatan siaran belum tersimpan (tabel belum dibuat)" : "") + ".",
        });
      }

      default:
        return balas({ ok: false, error: "Aksi tidak dikenal." }, 400);
    }
  } catch (e) {
    console.error("Admin ronda gagal:", e instanceof Error ? e.message : e);
    return balas({ ok: false, error: "Gagal memproses. Coba lagi." }, 503);
  }
}
