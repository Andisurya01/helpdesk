"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { NativeSelect } from "@/components/ui/input";
import { Time, useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";
import type { DigestSetting } from "@/lib/notifications";

const HOURS = Array.from({ length: 24 }, (_, h) => h);
const hourLabel = (h: number) => `${String(h).padStart(2, "0")}:00`;

/**
 * Ringkasan email: harian (internal) atau mingguan setiap Senin (Admin Klien). Setiap perubahan langsung
 * tersimpan; jam kirim mengikuti zona waktu di profil.
 */
export function DigestSettings({ initial }: { initial: DigestSetting }) {
  const { d } = useI18n();
  const t = d.digest;
  const router = useRouter();
  const [value, setValue] = React.useState(initial);
  const [status, setStatus] = React.useState("");

  async function save(next: DigestSetting) {
    const before = value;
    setValue(next);
    setStatus(d.common.saving);
    const res = await apiSend<DigestSetting>("/me/digest", { enabled: next.enabled, sendHour: next.sendHour }, "PUT");
    if (res.ok) {
      if (res.data) setValue(res.data);
      setStatus(d.common.saved);
      router.refresh();
    } else {
      setValue(before);
      setStatus(res.message);
    }
  }

  const schedule = value.kind === "weekly" ? t.scheduleWeekly : t.scheduleDaily;
  return (
    <Card className="divide-y divide-line">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <label htmlFor="digest-enabled" className="text-sm font-medium">
          {t.enable}
        </label>
        <Switch
          id="digest-enabled"
          checked={value.enabled}
          onCheckedChange={(on) => save({ ...value, enabled: on })}
        />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <label htmlFor="digest-hour" className="text-sm font-medium">
          {t.hour}
        </label>
        <NativeSelect
          id="digest-hour"
          className="w-28"
          value={value.sendHour}
          disabled={!value.enabled}
          onChange={(e) => save({ ...value, sendHour: Number(e.target.value) })}
        >
          {HOURS.map((h) => (
            <option key={h} value={h}>
              {hourLabel(h)}
            </option>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1 px-4 py-3 text-xs text-fg-3">
        <p>{value.enabled ? schedule(hourLabel(value.sendHour), value.timezone) : t.off}</p>
        <p>
          {value.lastSentAt ? (
            <>
              {t.lastSent}: <Time iso={value.lastSentAt} />
            </>
          ) : (
            t.never
          )}{" "}
          {t.emptyNote}
        </p>
        <p role="status" className="min-h-4">
          {status}
        </p>
      </div>
    </Card>
  );
}
