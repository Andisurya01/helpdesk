import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, NativeSelect } from "@/components/ui/input";
import { PriorityIndicator, StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import type { Audience } from "@/lib/ticket-status";
import { qs, TYPE_LABEL, type ProductOption, type TicketList } from "@/lib/tickets";
import { Time } from "@/components/app/i18n";
import { cn } from "@/lib/utils";

export type ListParams = { view?: string; q?: string; product?: string; priority?: string; assigned?: string; page?: string };

export type ViewDef = { key: string; label: string; count?: number; view?: string; assigned?: string };

/** Ambil parameter daftar dari searchParams halaman (nilai ganda diambil yang pertama). */
export function readParams(sp: Record<string, string | string[] | undefined>): ListParams {
  const one = (k: string) => {
    const v = sp[k];
    return (Array.isArray(v) ? v[0] : v) || undefined;
  };
  return { view: one("view"), q: one("q"), product: one("product"), priority: one("priority"), assigned: one("assigned"), page: one("page") };
}

/** Kunci tampilan yang sedang aktif, cocok dengan ViewDef.key. */
export function currentView(p: ListParams) {
  return p.assigned ? `assigned:${p.assigned}` : p.view || "open";
}

/** Tab tampilan (Aktif, Menunggu, ...) sebagai tautan, jadi bisa dibagikan dan bekerja tanpa JavaScript. */
export function ViewTabs({ basePath, params, views }: { basePath: string; params: ListParams; views: ViewDef[] }) {
  const current = currentView(params);
  return (
    <nav aria-label="Tampilan tiket" className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1">
      {views.map((v) => {
        const active = current === v.key;
        const href = basePath + qs({ view: v.view, assigned: v.assigned, q: params.q, product: params.product, priority: params.priority });
        return (
          <Link
            key={v.key}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "inline-flex h-control-sm shrink-0 items-center gap-1.5 rounded-md px-2.5 text-sm text-fg-2 hover:bg-hover hover:text-fg",
              active && "bg-active font-medium text-fg",
            )}
          >
            {v.label}
            {v.count !== undefined && <span className="font-mono text-xs tabular text-fg-3">{v.count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

/** Pencarian + filter sebagai form GET biasa. */
export function ListFilters({
  basePath,
  params,
  products,
  showPriority,
}: {
  basePath: string;
  params: ListParams;
  products: ProductOption[];
  showPriority?: boolean;
}) {
  const multiOrg = new Set(products.map((p) => p.orgCode)).size > 1;
  return (
    <form action={basePath} className="flex flex-wrap items-center gap-2">
      {params.view && <input type="hidden" name="view" value={params.view} />}
      {params.assigned && <input type="hidden" name="assigned" value={params.assigned} />}
      <div className="relative min-w-48 flex-1">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-fg-3" />
        <Input name="q" defaultValue={params.q} placeholder="Cari nomor atau judul" className="pl-8" aria-label="Cari tiket" />
      </div>
      {products.length > 1 && (
        <NativeSelect name="product" defaultValue={params.product ?? ""} className="w-auto min-w-40" aria-label="Produk">
          <option value="">Semua produk</option>
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {multiOrg ? `${p.orgCode} · ${p.name}` : p.name}
            </option>
          ))}
        </NativeSelect>
      )}
      {showPriority && (
        <NativeSelect name="priority" defaultValue={params.priority ?? ""} className="w-auto" aria-label="Prioritas">
          <option value="">Semua prioritas</option>
          <option value="urgent">Darurat</option>
          <option value="high">Tinggi</option>
          <option value="medium">Sedang</option>
          <option value="low">Rendah</option>
        </NativeSelect>
      )}
      <Button type="submit">Terapkan</Button>
    </form>
  );
}

/** Daftar tiket. Di layar lebar satu baris per tiket; di HP baris membungkus menjadi kartu ringkas. */
export function TicketRows({
  list,
  audience,
  hrefBase,
  empty,
}: {
  list: TicketList;
  audience: Audience;
  hrefBase: string;
  empty: React.ReactNode;
}) {
  if (list.items.length === 0) return <>{empty}</>;
  const internal = audience === "internal";
  return (
    <Card className="overflow-hidden">
      {list.items.map((t) => (
        <Link
          key={t.ticketNo}
          href={`${hrefBase}/${t.ticketNo}`}
          className={cn(
            "flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-3 py-2.5 last:border-b-0 hover:bg-hover md:flex-nowrap",
            internal && t.priority === "urgent" && "border-l-[3px] border-l-fg",
          )}
        >
          <TicketNo className="w-17 shrink-0">{t.ticketNo}</TicketNo>
          <span className="order-last w-full min-w-0 truncate text-sm md:order-none md:w-auto md:flex-1">{t.title}</span>
          <span className="hidden shrink-0 text-xs text-fg-3 lg:inline">
            {internal ? `${t.orgCode} · ${t.productName}` : t.productName} · {TYPE_LABEL[t.type]}
          </span>
          <PriorityIndicator priority={t.priority} className="ml-auto md:ml-0" />
          <StatusBadge status={t.status} audience={audience} />
          {internal && (
            <span className="hidden w-6 md:block" title={t.assignee ? t.assignee.name : "Belum di-assign"}>
              {t.assignee && <Avatar name={t.assignee.name} size="md" />}
            </span>
          )}
          <span className="hidden w-14 text-right text-xs text-fg-3 tabular md:inline"><Time iso={t.lastActivityAt} format="short" /></span>
        </Link>
      ))}
    </Card>
  );
}

export function Pagination({ basePath, params, list }: { basePath: string; params: ListParams; list: TicketList }) {
  const pages = Math.max(1, Math.ceil(list.total / list.pageSize));
  if (pages <= 1) return null;
  const href = (p: number) => basePath + qs({ ...params, page: p > 1 ? p : undefined });
  return (
    <div className="flex items-center justify-between text-sm text-fg-2">
      <span>
        {list.total} tiket · halaman {list.page} dari {pages}
      </span>
      <div className="flex gap-2">
        <Button size="sm" asChild>
          {list.page > 1 ? (
            <Link href={href(list.page - 1)}>
              <ChevronLeft />
              Sebelumnya
            </Link>
          ) : (
            <span aria-disabled className="pointer-events-none opacity-45">
              <ChevronLeft />
              Sebelumnya
            </span>
          )}
        </Button>
        <Button size="sm" asChild>
          {list.page < pages ? (
            <Link href={href(list.page + 1)}>
              Berikutnya
              <ChevronRight />
            </Link>
          ) : (
            <span aria-disabled className="pointer-events-none opacity-45">
              Berikutnya
              <ChevronRight />
            </span>
          )}
        </Button>
      </div>
    </div>
  );
}

/** Ubah ListParams menjadi query string untuk API. */
export function apiListQuery(params: ListParams) {
  return qs({
    view: params.view,
    q: params.q,
    product: params.product,
    priority: params.priority,
    assigned: params.assigned,
    page: params.page,
  });
}

export function ListSkeleton() {
  return (
    <Card className="overflow-hidden">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex h-11 items-center gap-3 border-b border-line px-3 last:border-b-0">
          <span className="h-3 w-16 animate-pulse rounded-sm bg-subtle" />
          <span className="h-3 flex-1 animate-pulse rounded-sm bg-subtle" />
          <span className="h-5 w-24 animate-pulse rounded-sm bg-subtle" />
        </div>
      ))}
    </Card>
  );
}
