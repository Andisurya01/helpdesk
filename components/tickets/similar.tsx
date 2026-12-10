"use client";

import * as React from "react";
import Link from "next/link";
import { Check, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PUBLIC_API_URL } from "@/lib/api";
import { apiSend } from "@/lib/client-api";
import { useI18n } from "@/components/app/i18n";
import { StatusBadge, TicketNo } from "@/components/app/ticket-bits";
import { AnnouncementBanners } from "@/components/announcements/announcement-banner";
import type { ActiveAnnouncement } from "@/lib/announcements";
import type { TicketStatus } from "@/lib/ticket-status";

type Similar = { ticketNo: string; title: string; status: TicketStatus; affectedCount: number; mine: boolean; affected: boolean };

/** GET ke API dari browser; hasil kosong bila gagal (fitur bantuan, bukan penghalang). */
function useApiList<T>(path: string | null, delay: number) {
  const [found, setFound] = React.useState<{ path: string; items: T[] }>({ path: "", items: [] });
  React.useEffect(() => {
    if (!path) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`${PUBLIC_API_URL}${path}`, { credentials: "include", cache: "no-store", signal: ctrl.signal });
        if (r.ok) setFound({ path, items: ((await r.json()) as { items: T[] }).items ?? [] });
      } catch {
        // dibatalkan atau koneksi putus: biarkan hasil lama
      }
    }, delay);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [path, delay]);
  return path && found.path === path ? found.items : [];
}

/** Banner gangguan/maintenance untuk produk yang dipilih di form tiket. */
export function ProductAnnouncements({ clientProductId }: { clientProductId: string }) {
  const items = useApiList<ActiveAnnouncement>(
    clientProductId ? `/announcements/active?clientProductId=${encodeURIComponent(clientProductId)}` : null,
    0,
  );
  return <AnnouncementBanners items={items} showProduct={false} />;
}

/** Hingga 5 tiket terbuka yang judulnya mirip, di produk yang sama (PRD: Deteksi duplikat). */
export function SimilarTickets({ clientProductId, title, client }: { clientProductId: string; title: string; client: boolean }) {
  const { d } = useI18n();
  const s = d.similar;
  const q = title.trim();
  const items = useApiList<Similar>(
    clientProductId && q.length >= 4
      ? `/tickets/similar?clientProductId=${encodeURIComponent(clientProductId)}&q=${encodeURIComponent(q)}`
      : null,
    350,
  );
  const [marked, setMarked] = React.useState<Record<string, boolean>>({});
  const [pending, setPending] = React.useState("");
  if (items.length === 0) return null;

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
