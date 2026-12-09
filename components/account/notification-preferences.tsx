"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { apiSend } from "@/lib/client-api";
import type { NotificationPreference } from "@/lib/notifications";
import { useI18n } from "@/components/app/i18n";

type Channel = "inApp" | "email";

/**
 * Tabel jenis kejadian × saluran. Setiap sakelar langsung tersimpan.
 * Undangan dan tautan masuk selalu dikirim (wajib), jadi tidak ada di daftar ini.
 */
export function NotificationPreferences({ initial }: { initial: NotificationPreference[] }) {
  const { d } = useI18n();
  const CHANNELS: { key: Channel; label: string }[] = [
    { key: "inApp", label: d.notif.channelApp },
    { key: "email", label: d.notif.channelEmail },
  ];
  const [items, setItems] = React.useState(initial);
  const [status, setStatus] = React.useState("");

  async function toggle(type: string, channel: Channel, on: boolean) {
    const before = items;
    const next = items.map((p) => (p.type === type ? { ...p, channels: { ...p.channels, [channel]: on } } : p));
    setItems(next);
    setStatus(d.common.saving);
    const row = next.find((p) => p.type === type)!;
    const res = await apiSend("/me/notification-preferences", { items: [{ type, channels: row.channels }] }, "PUT");
    if (res.ok) {
      setStatus(d.common.saved);
    } else {
      setItems(before);
      setStatus(res.message);
    }
  }

  return (
    <Card className="overflow-hidden">
      <table className="w-full text-sm">
        <caption className="sr-only">{d.notif.prefsCaption}</caption>
        <thead>
          <tr className="border-b border-line text-left text-xs text-fg-3">
            <th scope="col" className="px-4 py-2 font-normal">
              {d.notif.event}
            </th>
            {CHANNELS.map((c) => (
              <th key={c.key} scope="col" className="w-20 px-2 py-2 text-center font-normal">
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((p) => (
            <tr key={p.type} className="border-b border-line last:border-0">
              <th scope="row" className="px-4 py-2.5 text-left font-normal">
                <span className="block font-medium">{p.label}</span>
                <span className="block text-xs text-fg-3">{p.hint}</span>
              </th>
              {CHANNELS.map((c) => (
                <td key={c.key} className="px-2 py-2.5 text-center">
                  <Switch
                    checked={p.channels[c.key]}
                    onCheckedChange={(on) => toggle(p.type, c.key, on)}
                    aria-label={d.notif.via(p.label, c.label.toLowerCase())}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="min-h-9 border-t border-line px-4 py-2 text-xs text-fg-3">
        {status || d.notif.batchHint}
      </p>
    </Card>
  );
}
