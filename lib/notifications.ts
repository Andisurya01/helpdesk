"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { PUBLIC_API_URL } from "@/lib/api";
import { apiSend } from "@/lib/client-api";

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

/** Pengaturan ringkasan email (GET/PUT /me/digest). kind kosong = akun ini tidak menerima ringkasan. */
export type DigestSetting = {
  kind: "daily" | "weekly" | "";
  enabled: boolean;
  sendHour: number;
  timezone: string;
  lastSentAt: string | null;
};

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
