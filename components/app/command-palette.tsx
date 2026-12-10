"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import { BookOpen, Building2, CornerDownLeft, Loader2, Package, Search, Ticket, type LucideIcon } from "lucide-react";
import { Kbd } from "@/components/ui/badge";
import { StatusBadge } from "@/components/app/ticket-bits";
import { PUBLIC_API_URL } from "@/lib/api";
import { useI18n } from "@/components/app/i18n";
import type { NavItem } from "@/lib/nav";
import type { TicketStatus } from "@/lib/ticket-status";
import { cn } from "@/lib/utils";

type SearchResult = {
  tickets: { ticketNo: string; title: string; status: TicketStatus; productName: string; orgCode: string; match: "no" | "title" | "body" }[];
  products: { clientProductId: string; name: string; orgCode: string; orgName: string }[];
  orgs: { id: string; code: string; name: string }[];
  /** Artikel knowledge base (klien: terbit + publik; internal: juga draf). */
  articles?: { id: string; slug: string; locale: string; title: string; status: string; productName: string | null }[];
};

type Item = {
  id: string;
  group: string;
  href: string;
  icon: LucideIcon;
  label: React.ReactNode;
  hint?: React.ReactNode;
  side?: React.ReactNode;
};

const EMPTY: SearchResult = { tickets: [], products: [], orgs: [], articles: [] };

/** Buka/tutup dengan Ctrl+K (⌘K di Mac). Dipakai tombol cari di topbar. */
export function useCommandPalette() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { open, setOpen };
}

/**
 * Pencarian cepat: nomor tiket, judul, isi, PT, produk, dan menu. Hasil dari API sudah difilter
 * sesuai akses user (isolasi PT), jadi palet ini tidak perlu tahu aturan aksesnya.
 */
export function CommandPalette({
  open,
  onOpenChange,
  variant,
  pages,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  variant: "portal" | "internal";
  /** Menu yang boleh dibuka user ini (sudah difilter peran). */
  pages: NavItem[];
}) {
  const router = useRouter();
  const { d, tr } = useI18n();
  const p = d.palette;
  const listId = React.useId();
  const [q, setQ] = React.useState("");
  // Hasil disimpan bersama kata yang dicari; hasil untuk kata lama tidak ditampilkan.
  const [found, setFound] = React.useState<{ term: string; data: SearchResult }>({ term: "", data: EMPTY });
  const [active, setActive] = React.useState(0);
  const base = variant === "portal" ? "" : "/internal";
  const term = q.trim();
  const searched = term.length >= 2;
  const res = found.term === term ? found.data : EMPTY;
  const loading = searched && found.term !== term;

  React.useEffect(() => {
    if (!open || !searched) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      let data = EMPTY;
      try {
        const r = await fetch(`${PUBLIC_API_URL}/search?q=${encodeURIComponent(term)}`, {
          credentials: "include",
          cache: "no-store",
          signal: ctrl.signal,
        });
        if (r.ok) data = await r.json();
      } catch {
        if (ctrl.signal.aborted) return;
      }
      setFound({ term, data });
      setActive(0);
    }, 180);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [term, searched, open]);

  const needle = term.toLowerCase();
  const items = React.useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const t of res.tickets) {
      out.push({
        id: `t:${t.ticketNo}`,
        group: p.tickets,
        href: `${base}/tiket/${encodeURIComponent(t.ticketNo)}`,
        icon: Ticket,
        label: (
          <>
            <span className="mr-2 font-mono text-xs tabular text-fg-2">{t.ticketNo}</span>
            {t.title}
          </>
        ),
        hint: `${variant === "internal" ? `${t.orgCode} · ` : ""}${t.productName}${t.match === "body" ? ` · ${p.matchBody}` : ""}`,
        side: <StatusBadge status={t.status} audience={variant === "portal" ? "client" : "internal"} />,
      });
    }
    for (const o of res.orgs) {
      out.push({ id: `o:${o.id}`, group: p.orgs, href: `/internal/klien/${o.id}`, icon: Building2, label: o.name, hint: o.code });
    }
    for (const pr of res.products) {
      out.push({
        id: `p:${pr.clientProductId}`,
        group: p.products,
        href: `${variant === "portal" ? "/tiket" : "/internal"}?product=${pr.clientProductId}&view=all`,
        icon: Package,
        label: pr.name,
        hint: variant === "internal" ? `${pr.orgCode} · ${pr.orgName} — ${p.productTickets}` : p.productTicketsPortal,
      });
    }
    for (const a of res.articles ?? []) {
      out.push({
        id: `a:${a.id}`,
        group: d.kb.paletteGroup,
        href: variant === "portal" ? `/bantuan/${a.slug}?lang=${a.locale}` : `/internal/bantuan/${a.id}`,
        icon: BookOpen,
        label: a.title,
        hint: `${a.productName ?? d.kb.general} · ${a.locale.toUpperCase()}`,
        side: variant === "internal" && a.status === "draft" ? <span className="text-xs text-fg-3">{d.kb.status.draft}</span> : undefined,
      });
    }
    for (const pg of pages) {
      const label = tr(pg.label);
      if (!needle || label.toLowerCase().includes(needle)) {
        out.push({ id: `m:${pg.href}`, group: p.pages, href: pg.href, icon: pg.icon, label });
      }
    }
    return out;
  }, [res, pages, needle, base, variant, p, d, tr]);

  function go(item: Item | undefined) {
    if (!item) return;
    onOpenChange(false);
    setQ("");
    router.push(item.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!items.length) return;
      const next = (active + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      go(items[active]);
    }
  }

  const nothing = searched && !loading && items.length === 0;

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) setQ("");
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-overlay" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 flex max-h-[70dvh] w-[calc(100vw-24px)] max-w-140 -translate-x-1/2 flex-col overflow-hidden rounded-lg border border-line bg-raised shadow-lg focus:outline-none"
          onKeyDown={onKeyDown}
        >
          <DialogPrimitive.Title className="sr-only">{p.title}</DialogPrimitive.Title>
          <div className="flex items-center gap-2 border-b border-line px-3">
            {loading ? <Loader2 className="size-4 shrink-0 animate-spin text-fg-3" /> : <Search className="size-4 shrink-0 text-fg-3" />}
            <input
              autoFocus
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setActive(0);
              }}
              placeholder={variant === "portal" ? p.placeholderPortal : p.placeholderInternal}
              className="h-12 min-w-0 flex-1 bg-transparent text-md outline-none placeholder:text-fg-3"
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={items.length ? `${listId}-${active}` : undefined}
              aria-label={d.shell.search}
            />
            <Kbd className="hidden sm:inline-flex">Esc</Kbd>
          </div>

          <div id={listId} role="listbox" aria-label={p.results} className="overflow-y-auto p-1.5">
            {!searched && <p className="px-2.5 pb-1 pt-2 text-xs text-fg-3">{p.hint}</p>}
            {nothing && <p className="px-2.5 py-6 text-center text-sm text-fg-2">{p.nothing(term)}</p>}
            {items.map((it, i) => (
              <React.Fragment key={it.id}>
                {(i === 0 || items[i - 1].group !== it.group) && (
                  <p className="px-2.5 pb-1 pt-2.5 text-xs text-fg-3" aria-hidden>
                    {it.group}
                  </p>
                )}
                <div
                  id={`${listId}-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseMove={() => setActive(i)}
                  onClick={() => go(it)}
                  className={cn("flex cursor-pointer items-center gap-2.5 rounded-md px-2.5 py-2 text-sm", i === active && "bg-hover")}
                >
                  <it.icon className="size-4 shrink-0 text-fg-3" />
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate">{it.label}</span>
                    {it.hint && <span className="truncate text-xs text-fg-3">{it.hint}</span>}
                  </div>
                  {it.side}
                  {i === active && <CornerDownLeft className="size-3.5 shrink-0 text-fg-3 max-sm:hidden" />}
                </div>
              </React.Fragment>
            ))}
          </div>
          <div className="hidden items-center gap-3 border-t border-line bg-sunken px-3 py-2 text-xs text-fg-3 sm:flex">
            <span className="flex items-center gap-1">
              <Kbd>↑</Kbd>
              <Kbd>↓</Kbd> {p.choose}
            </span>
            <span className="flex items-center gap-1">
              <Kbd>Enter</Kbd> {p.go}
            </span>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
