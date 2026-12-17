// Halaman masuk tiap portal PWA. Alamat browsernya
// /admin/apps/<portal>/ (scope aplikasi portal itu); middleware
// me-rewrite ke halaman ini. Manifest halaman ini adalah manifest
// portal tersebut, jadi tombol Pasang memasang aplikasi portal ini
// sebagai aplikasi terpisah. Hak diperiksa layout + API.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  LABEL_PERAN, NAMA_PWA_PORTAL, peranSah, tugasUntukPeran, type AdminRole,
} from "@/lib/admin-portal";
import PortalClient from "./PortalClient";
import { manifestPortalUrl } from "@/lib/admin-pwa";

export async function generateMetadata(
  { params }: { params: Promise<{ portal: string }> }
): Promise<Metadata> {
  const { portal } = await params;
  if (!peranSah(portal)) return { title: "Admin Ciburial" };
  return {
    title: NAMA_PWA_PORTAL[portal],
    manifest: manifestPortalUrl(portal),
    appleWebApp: { capable: true, statusBarStyle: "default", title: NAMA_PWA_PORTAL[portal] },
  };
}

export default async function HalamanPortal(
  { params }: { params: Promise<{ portal: string }> }
) {
  const { portal } = await params;
  if (!peranSah(portal)) notFound();
  const peranPortal = portal as AdminRole;
  const tugas = tugasUntukPeran([peranPortal]).filter((t) => t.portal === peranPortal);
  return (
    <PortalClient
      portal={peranPortal}
      namaPwa={NAMA_PWA_PORTAL[peranPortal]}
      label={LABEL_PERAN[peranPortal]}
      tugas={tugas}
    />
  );
}
