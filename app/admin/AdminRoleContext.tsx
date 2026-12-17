"use client";
// Peran operator diteruskan layout server ke komponen client admin.
// Ini hanya untuk tampilan; hak sebenarnya selalu diperiksa server.
import { createContext, useContext, type ReactNode } from "react";
import type { AdminRole } from "@/lib/admin-portal";

const Ctx = createContext<{ email: string; peran: AdminRole[] }>({ email: "", peran: [] });

export function AdminRoleProvider({
  email,
  peran,
  children,
}: {
  email: string;
  peran: AdminRole[];
  children: ReactNode;
}) {
  return <Ctx.Provider value={{ email, peran }}>{children}</Ctx.Provider>;
}

export function useAdminRole() {
  return useContext(Ctx);
}
