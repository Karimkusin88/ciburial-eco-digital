// lib/admin-supabase.ts — pengganti client Supabase untuk halaman admin.
// Bentuk API meniru query builder Supabase secukupnya, tetapi semua
// permintaan jalan lewat /api/admin/data (server, service role, sesi admin).
// Browser admin TIDAK menyentuh tabel warga langsung dan tidak memegang kunci.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Result = { data: any; error: { message: string } | null; count: number | null };

/** Sesi habis: ke login admin sambil membawa halaman admin saat ini
 *  sebagai ?next= (divalidasi lagi di halaman login/middleware), agar
 *  setelah login admin kembali ke halaman yang sedang dibuka. */
function keLoginAdmin() {
  const sekarang = window.location.pathname + window.location.search;
  const bolehNext =
    sekarang.startsWith("/admin") &&
    !sekarang.startsWith("/admin/login") &&
    !sekarang.startsWith("/admin/atur-password");
  window.location.href =
    "/admin/login" + (bolehNext ? `?next=${encodeURIComponent(sekarang)}` : "");
}

class Query implements PromiseLike<Result> {
  private payload: Record<string, unknown>;
  constructor(table: string) {
    this.payload = { table, op: "select", select: "*", filters: [], orders: [] };
  }
  select(cols = "*", opts?: { count?: string; head?: boolean }) {
    if (this.payload.op === "select") {
      this.payload.select = cols;
      if (opts?.count) this.payload.count = opts.count;
      if (opts?.head) this.payload.head = true;
    } else this.payload.select = cols; // insert/update ... .select()
    return this;
  }
  insert(values: unknown) { this.payload.op = "insert"; this.payload.values = values; delete this.payload.select; return this; }
  upsert(values: unknown) { this.payload.op = "upsert"; this.payload.values = values; delete this.payload.select; return this; }
  update(values: unknown) { this.payload.op = "update"; this.payload.values = values; delete this.payload.select; return this; }
  delete() { this.payload.op = "delete"; delete this.payload.select; return this; }
  private filter(op: string, column: string, value: unknown) {
    (this.payload.filters as unknown[]).push({ op, column, value }); return this;
  }
  eq(c: string, v: unknown) { return this.filter("eq", c, v); }
  neq(c: string, v: unknown) { return this.filter("neq", c, v); }
  gte(c: string, v: unknown) { return this.filter("gte", c, v); }
  lte(c: string, v: unknown) { return this.filter("lte", c, v); }
  gt(c: string, v: unknown) { return this.filter("gt", c, v); }
  lt(c: string, v: unknown) { return this.filter("lt", c, v); }
  in(c: string, v: unknown[]) { return this.filter("in", c, v); }
  is(c: string, v: unknown) { return this.filter("is", c, v); }
  order(column: string, opts?: { ascending?: boolean }) {
    (this.payload.orders as unknown[]).push({ column, ascending: opts?.ascending !== false });
    return this;
  }
  limit(n: number) { this.payload.limit = n; return this; }
  single() { this.payload.single = true; return this; }
  maybeSingle() { this.payload.maybeSingle = true; return this; }
  then<T1 = Result, T2 = never>(
    onfulfilled?: ((v: Result) => T1 | PromiseLike<T1>) | null,
    onrejected?: ((r: unknown) => T2 | PromiseLike<T2>) | null
  ): PromiseLike<T1 | T2> {
    return fetch("/api/admin/data", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(this.payload),
    }).then(async (res) => {
      if (res.status === 401) keLoginAdmin();
      const j = await res.json().catch(() => null);
      return (j ?? { data: null, error: { message: "Gagal menghubungi server." }, count: null }) as Result;
    }).catch(() => ({ data: null, error: { message: "Gagal menghubungi server." }, count: null }))
      .then(onfulfilled, onrejected);
  }
}

function publicUrl(bucket: string, path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return { data: { publicUrl: `${base}/storage/v1/object/public/${bucket}/${path}` } };
}

export const isSupabaseReady = () => true;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const supabase: any = {
  from: (table: string) => new Query(table),
  storage: {
    from: (bucket: string) => ({
      upload: async (path: string, file: File, opts?: { upsert?: boolean }) => {
        const form = new FormData();
        form.set("bucket", bucket); form.set("path", path); form.set("file", file);
        if (opts?.upsert) form.set("upsert", "1");
        const res = await fetch("/api/admin/storage", { method: "POST", body: form });
        if (res.status === 401) keLoginAdmin();
        const j = await res.json().catch(() => null);
        // Path final dari server (nama file sudah dibersihkan di
        // /api/admin/storage); jangan pakai path mentah dari pemanggil.
        return { data: j?.error ? null : { path: typeof j?.path === "string" && j.path ? j.path : path }, error: j?.error ?? null };
      },
      getPublicUrl: (path: string) => publicUrl(bucket, path),
      remove: async (paths: string[]) => {
        const res = await fetch("/api/admin/storage", {
          method: "DELETE", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bucket, paths }),
        });
        if (res.status === 401) keLoginAdmin();
        const j = await res.json().catch(() => null);
        return { data: null, error: j?.error ?? null };
      },
    }),
  },
};
