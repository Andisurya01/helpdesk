"use client";

import * as React from "react";
import { CalendarClock, Info, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { Time, useI18n } from "@/components/app/i18n";
import { annBody, annTitle, type ActiveAnnouncement } from "@/lib/announcements";

const ICON = { incident: TriangleAlert, maintenance: CalendarClock, info: Info };

/** Banner pengumuman aktif. Gangguan paling menonjol; maintenance dan info tenang. */
export function AnnouncementBanners({ items, showProduct = true }: { items: ActiveAnnouncement[]; showProduct?: boolean }) {
  const { d, locale } = useI18n();
  if (items.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      {items.map((a) => {
        const Icon = ICON[a.kind];
        const body = annBody(a, locale);
        return (
          <div
            key={a.id}
            role={a.kind === "incident" ? "alert" : "status"}
            className={cn(
              "flex gap-2.5 rounded-lg border px-3 py-2.5 text-sm",
              a.kind === "incident" ? "border-primary bg-primary text-on-primary" : "border-line bg-sunken text-fg",
            )}
          >
            <Icon className="mt-0.5 size-4 shrink-0" />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="font-medium">
                {d.ann.kind[a.kind]}
                {showProduct && ` · ${a.productName}`}: {annTitle(a, locale)}
              </p>
              {body && <p className="whitespace-pre-wrap break-words opacity-90">{body}</p>}
              <p className="text-xs opacity-75">
                {a.upcoming ? d.ann.startsAt : d.ann.since} <Time iso={a.startsAt} />
                {a.endsAt && (
                  <>
                    {" · "}
                    {d.ann.until} <Time iso={a.endsAt} />
                  </>
                )}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
