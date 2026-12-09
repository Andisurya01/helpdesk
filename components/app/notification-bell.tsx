"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlay";
import { useNotifications, type NotificationItem } from "@/lib/notifications";
import { useI18n } from "@/components/app/i18n";
import { cn } from "@/lib/utils";

/** Lonceng di bilah atas: jumlah belum dibaca, daftar terbaru, dan tautan ke halaman semua notifikasi. */
export function NotificationBell({ allHref }: { allHref: string }) {
  const { page, reload, markAll, markOne } = useNotifications(8);
  const [open, setOpen] = React.useState(false);
  const { d } = useI18n();
  const unread = page?.unread ?? 0;
  const label = unread > 0 ? d.notif.titleUnread(unread) : d.notif.title;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reload();
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={label} className="relative">
          <Bell />
          {unread > 0 && (
            <span
              aria-hidden
              className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-primary px-1 font-mono text-[10px] leading-none text-on-primary"
            >
              {unread > 99 ? "99+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="flex w-[min(24rem,calc(100vw-1.5rem))] flex-col p-0">
        <div className="flex items-center gap-2 border-b border-line px-3 py-2">
          <h2 className="text-sm font-medium">{d.notif.title}</h2>
          {unread > 0 && (
            <Button variant="ghost" size="sm" className="ml-auto" onClick={markAll}>
              <CheckCheck />
              {d.notif.markAll}
            </Button>
          )}
        </div>
        {page === null ? (
          <p className="px-3 py-6 text-center text-sm text-fg-3">{d.common.loading}</p>
        ) : page.items.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-fg-3">{d.notif.empty}</p>
        ) : (
          <ul className="max-h-[min(26rem,70dvh)] overflow-y-auto py-1">
            {page.items.map((n) => (
              <li key={n.id}>
                <NotificationRow
                  item={n}
                  onOpen={() => {
                    setOpen(false);
                    if (!n.read) markOne(n.id);
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="border-t border-line p-1">
          <Button variant="ghost" size="sm" className="w-full" asChild>
            <Link href={allHref} onClick={() => setOpen(false)}>
              {d.notif.seeAll}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function NotificationRow({ item, onOpen }: { item: NotificationItem; onOpen?: () => void }) {
  const { d, fmt } = useI18n();
  return (
    <Link
      href={item.href}
      onClick={onOpen}
      className={cn("flex gap-2.5 px-3 py-2 text-sm hover:bg-hover focus-visible:bg-hover focus-visible:outline-none", item.read && "text-fg-2")}
    >
      <span
        aria-hidden
        className={cn("mt-1.5 size-2 shrink-0 rounded-full", item.read ? "bg-transparent" : "bg-primary")}
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="flex items-baseline gap-2">
          <span className="font-mono text-xs text-fg-3">{item.ticketNo}</span>
          <span className="truncate font-medium text-fg">{item.title}</span>
        </span>
        <span className="line-clamp-2">{item.text}</span>
        <span className="text-xs text-fg-3">
          {fmt.ago(item.createdAt)}
          {!item.read && <span className="sr-only"> · {d.common.unread}</span>}
        </span>
      </span>
    </Link>
  );
}
