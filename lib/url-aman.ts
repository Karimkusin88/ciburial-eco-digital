// URL aman untuk href/src dari database: hanya https atau path lokal
// satu garis miring (bukan protocol-relative //host).
export function urlAman(v: unknown): string {
  if (typeof v !== "string") return "";
  const s = v.trim();
  if (/^https:\/\//i.test(s)) {
    try { const u = new URL(s); return u.protocol === "https:" ? s : ""; } catch { return ""; }
  }
  if (/^\/(?!\/)/.test(s) && !/[\s"'<>\\]/.test(s)) return s;
  return "";
}
