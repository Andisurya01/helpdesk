"use client";

import * as React from "react";
import Link from "next/link";
import { BookOpen, Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_API_URL } from "@/lib/api";
import { apiSend } from "@/lib/client-api";
import { useI18n } from "@/components/app/i18n";
import { StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { AnnouncementBanners } from "@/components/announcements/announcement-banner";
import type { ActiveAnnouncement } from "@/lib/announcements";
import type { KBCard } from "@/lib/kb";
import type { TicketStatus } from "@/lib/ticket-status";

type Similar = { ticketNo: string; title: string; status: TicketStatus; affectedCount: number; mine: boolean; affected: boolean };

/** GET ke API dari browser; null bila gagal (fitur bantuan, bukan penghalang). */
function useApiData<T>(path: string | null, delay: number): T | null {
  const [found, setFound] = React.useState<{ path: string; data: T | null }>({ path: "", data: null });
  React.useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`${PUBLIC_API_URL}${path}`, { credentials: "include", cache: "no-store", signal: ctrl.signal });
        if (r.ok) setFound({ path, data: (await r.json()) as T });
      } catch {
        // dibatalkan atau koneksi putus: biarkan hasil lama
      }
    }, delay);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [path, delay]);
  return path && found.path === path ? found.data : null;
}

function useApiList<T>(path: string | null, delay: number) {
  return useApiData<{ items?: T[] }>(path, delay)?.items ?? [];
}

/** Banner gangguan/maintenance untuk produk yang dipilih di form tiket. */
export function ProductAnnouncements({ clientProductId }: { clientProductId: string }) {
  const items = useApiList<ActiveAnnouncement>(
    clientProductId ? `/announcements/active?clientProductId=${encodeURIComponent(clientProductId)}` : null,
    0,
  );
  return <AnnouncementBanners items={items} showProduct={false} />;
}

/**
 * Hingga 5 tiket terbuka yang judulnya mirip, di produk yang sama (PRD: Deteksi duplikat), plus hingga 3 artikel
 * bantuan yang cocok (knowledge base; penyaring visibilitas sama dengan /bantuan).
 */
export function SimilarTickets({ clientProductId, title, client }: { clientProductId: string; title: string; client: boolean }) {
  const { d } = useI18n();
  const q = title.trim();
  const data = useApiData<{ items?: Similar[]; articles?: KBCard[] }>(
    clientProductId && q.length >= 4
      ? `/tickets/similar?clientProductId=${encodeURIComponent(clientProductId)}&q=${encodeURIComponent(q)}`
      : null,
    350,
  );
  const items = data?.items ?? [];
  const articles = data?.articles ?? [];
  if (items.length === 0 && articles.length === 0) return null;
  return (
    <>
      {items.length > 0 && <DuplicateList items={items} client={client} />}
      {articles.length > 0 && (
        <section aria-label={d.kb.suggestTitle} className="flex flex-col gap-2 rounded-lg border border-line bg-sunken p-3">
          <div>
            <p className="text-sm font-medium">{d.kb.suggestTitle}</p>
            {client && <p className="text-xs text-fg-2">{d.kb.suggestHint}</p>}
          </div>
          <ul className="flex flex-col gap-1.5">
            {articles.map((a) => (
              <li key={a.id}>
                <Link
                  href={client ? `/bantuan/${a.slug}?lang=${a.locale}` : `/internal/bantuan/${a.id}`}
                  target="_blank"
                  className="flex items-start gap-2 rounded-md bg-surface px-3 py-2 text-sm hover:bg-hover"
                >
                  <BookOpen className="mt-0.5 size-4 shrink-0 text-fg-2" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{a.title}</span>
                    {a.excerpt && <span className="line-clamp-2 text-xs text-fg-2">{a.excerpt}</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function DuplicateList({ items, client }: { items: Similar[]; client: boolean }) {
  const { d } = useI18n();
  const s = d.similar;
  const [marked, setMarked] = React.useState<Record<string, boolean>>({});
  const [pending, setPending] = React.useState("");

  async function mark(no: string) {
    setPending(no);
    const res = await apiSend(`/tickets/${encodeURIComponent(no)}/affected`, {});
    setPending("");
    if (res.ok) setMarked((m) => ({ ...m, [no]: true }));
  }

  return (
    <section aria-label={s.title} className="flex flex-col gap-2 rounded-lg border border-line bg-sunken p-3">
      <div>
        <p className="text-sm font-medium">{s.title}</p>
        {client && <p className="text-xs text-fg-2">{s.hint}</p>}
      </div>
      <ul className="flex flex-col gap-1.5">
        {items.map((t) => {
          const isMarked = t.affected || marked[t.ticketNo];
          const count = t.affectedCount + (marked[t.ticketNo] && !t.affected ? 1 : 0);
          return (
            <li key={t.ticketNo} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-md bg-surface px-3 py-2 text-sm">
              <Link
                href={`${client ? "/tiket" : "/internal/tiket"}/${t.ticketNo}`}
                target="_blank"
                className="flex min-w-0 flex-1 items-center gap-2 hover:underline"
              >
                <TicketNo>{t.ticketNo}</TicketNo>
                <span className="truncate">{t.title}</span>
              </Link>
              <StatusBadge status={t.status} audience={client ? "client" : "internal"} />
              {count > 1 && (
                <span className="inline-flex items-center gap-1 text-xs text-fg-2">
                  <Users className="size-3.5" />
                  {s.people(count)}
                </span>
              )}
              {client &&
                (t.mine ? (
                  <span className="text-xs text-fg-2">{s.mine}</span>
                ) : isMarked ? (
                  <span className="inline-flex items-center gap-1 text-xs font-medium">
                    <Check className="size-3.5" />
                    {s.marked}
                  </span>
                ) : (
                  <Button size="sm" disabled={pending === t.ticketNo} onClick={() => mark(t.ticketNo)}>
                    {s.affected}
                  </Button>
                ))}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
