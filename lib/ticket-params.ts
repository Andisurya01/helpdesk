// Parameter daftar tiket dari URL (dipakai halaman server dan komponen daftar).
import { qs } from "@/lib/tickets";

export type ListParams = { view?: string; q?: string; product?: string; priority?: string; assigned?: string; label?: string; page?: string };

export type ViewDef = { key: string; label: string; count?: number; view?: string; assigned?: string };

/** Ambil parameter daftar dari searchParams halaman (nilai ganda diambil yang pertama). */
export function readParams(sp: Record<string, string | string[] | undefined>): ListParams {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  return { view: one("view"), q: one("q"), product: one("product"), priority: one("priority"), assigned: one("assigned"), label: one("label"), page: one("page") };
}

/** Kunci tampilan yang sedang aktif, cocok dengan ViewDef.key. */
export function currentView(p: ListParams) {
  return p.assigned ? `assigned:${p.assigned}` : p.view || "open";
}

/** Ubah ListParams menjadi query string untuk API. */
export function apiListQuery(params: ListParams) {
  return qs({
    view: params.view,
    q: params.q,
    product: params.product,
    priority: params.priority,
    assigned: params.assigned,
    label: params.label,
    page: params.page,
  });
}
