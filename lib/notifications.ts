"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PUBLIC_API_URL } from "@/lib/api";
import { apiSend } from "@/lib/client-api";
import { formatShortDate } from "@/lib/tickets";

export type NotificationItem = {
  id: string;
  eventType: string;
  ticketNo: string;
  title: string;
  text: string;
  href: string;
  read: boolean;
  createdAt: string;
};

export type NotificationPage = { items: NotificationItem[]; unread: number; more: boolean };

export type NotificationPreference = {
  type: string;
  label: string;
  hint: string;
  channels: { email: boolean; inApp: boolean };
};

async function getJSON<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${PUBLIC_API_URL}${path}`, { credentials: "include", cache: "no-store" });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export function fetchNotifications(before?: string, limit = 20) {
  const q = new URLSearchParams({ limit: String(limit) });
  if (before) q.set("before", before);
  return getJSON<NotificationPage>(`/notifications?${q}`);
}

export function markRead(ids: string[]) {
  return apiSend("/notifications/read", { ids });
}

/** "baru saja", "5 mnt lalu", "3 jam lalu", lalu tanggal pendek. */
export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return formatShortDate(iso);
}

type Listener = () => void;
const listeners = new Set<Listener>();
let source: EventSource | null = null;

/**
 * Satu koneksi Server-Sent Events per tab ke /notifications/stream (tanpa polling).
 * Setiap sinyal "notification" memanggil semua pendengar; koneksi putus disambung ulang otomatis oleh browser.
 */
function subscribe(fn: Listener) {
  listeners.add(fn);
  if (!source) {
    source = new EventSource(`${PUBLIC_API_URL}/notifications/stream`, { withCredentials: true });
    source.addEventListener("notification", () => listeners.forEach((l) => l()));
    source.addEventListener("expired", () => {
      source?.close();
      source = null;
    });
  }
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) {
      source?.close();
      source = null;
    }
  };
}

/**
 * Jumlah belum dibaca + daftar terbaru untuk lonceng. Notifikasi baru juga menyegarkan data halaman
 * (router.refresh) supaya balasan dan status baru langsung tampil di layar yang sedang terbuka.
 */
export function useNotifications(limit = 8) {
  const router = useRouter();
  const [page, setPage] = React.useState<NotificationPage | null>(null);

  const load = React.useCallback(async () => {
    const p = await fetchNotifications(undefined, limit);
    if (p) setPage(p);
  }, [limit]);

  React.useEffect(() => {
    let alive = true;
    fetchNotifications(undefined, limit).then((p) => alive && p && setPage(p));
    const stop = subscribe(() => {
      load();
      router.refresh();
    });
    return () => {
      alive = false;
      stop();
    };
  }, [limit, load, router]);

  const markAll = React.useCallback(async () => {
    setPage((p) => p && { ...p, unread: 0, items: p.items.map((i) => ({ ...i, read: true })) });
    await markRead([]);
  }, []);

  const markOne = React.useCallback(async (id: string) => {
    setPage((p) => {
      if (!p) return p;
      const was = p.items.find((i) => i.id === id);
      return {
        ...p,
        unread: was && !was.read ? Math.max(0, p.unread - 1) : p.unread,
        items: p.items.map((i) => (i.id === id ? { ...i, read: true } : i)),
      };
    });
    await markRead([id]);
  }, []);

  return { page, reload: load, markAll, markOne };
}
