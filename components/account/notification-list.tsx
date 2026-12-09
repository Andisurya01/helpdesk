"use client";

import * as React from "react";
import { Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState } from "@/components/app/page-header";
import { NotificationRow } from "@/components/app/notification-bell";
import { fetchNotifications, markRead, type NotificationItem } from "@/lib/notifications";
import { useI18n } from "@/components/app/i18n";

/** Halaman semua notifikasi: 20 per muatan, "Muat lebih banyak" untuk yang lebih lama. */
export function NotificationList() {
  const { d } = useI18n();
  const [items, setItems] = React.useState<NotificationItem[] | null>(null);
  const [more, setMore] = React.useState(false);
  const [unread, setUnread] = React.useState(0);
  const [loading, setLoading] = React.useState(false);

  React.useEffect(() => {
    fetchNotifications().then((p) => {
      setItems(p?.items ?? []);
      setMore(p?.more ?? false);
      setUnread(p?.unread ?? 0);
    });
  }, []);

  async function loadMore() {
    if (!items?.length) return;
    setLoading(true);
    const p = await fetchNotifications(items[items.length - 1].id);
    setLoading(false);
    if (p) {
      setItems([...items, ...p.items]);
      setMore(p.more);
    }
  }

  async function markAll() {
    setItems((list) => list?.map((i) => ({ ...i, read: true })) ?? null);
    setUnread(0);
    await markRead([]);
  }

  if (items === null) return <Skeleton className="h-72" />;
  if (items.length === 0) return <EmptyState icon={<Bell />} title={d.notif.emptyTitle} />;
  return (
    <div className="flex flex-col gap-3">
      {unread > 0 && (
        <Button size="sm" className="self-end" onClick={markAll}>
          <CheckCheck />
          {d.notif.markAll}
        </Button>
      )}
      <Card className="overflow-hidden py-1">
        <ul>
          {items.map((n) => (
            <li key={n.id} className="border-b border-line last:border-0">
              <NotificationRow item={n} onOpen={() => !n.read && markRead([n.id])} />
            </li>
          ))}
        </ul>
      </Card>
      {more && (
        <Button className="self-center" onClick={loadMore} disabled={loading}>
          {loading ? d.common.loading : d.common.loadMore}
        </Button>
      )}
    </div>
  );
}
