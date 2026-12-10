"use client";

import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/components/app/i18n";
import type { TicketDetail } from "@/lib/tickets";
import type { WidgetClientInfo } from "@/lib/widget";

/** Badge "Widget" di kepala tiket yang dilaporkan lewat widget. */
export function SourceBadge({ source }: { source?: string }) {
  const { d } = useI18n();
  if (source !== "widget") return null;
  return (
    <Badge variant="outline" title={d.widgetInfo.sourceHint}>
      {d.widgetInfo.source}
    </Badge>
  );
}

/** Info teknis dari widget (halaman, browser, layar, error console) + identitas pelapor tanpa akun. */
export function WidgetInfo({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const x = d.widgetInfo;
  if (t.source !== "widget") return null;
  const info = (t.clientInfo ?? {}) as WidgetClientInfo;
  const errors = Array.isArray(info.consoleErrors) ? info.consoleErrors : [];
  const rows: [string, string | undefined][] = [
    [x.page, t.pageUrl ?? undefined],
    [x.browser, info.userAgent],
    [x.screen, info.screen],
    [x.viewport, info.viewport],
    [x.language, info.language],
    [x.timezone, info.timezone],
  ];
  const id = info.identity;

  return (
    <section className="flex flex-col gap-3 border-t border-line pt-3" aria-label={x.title}>
      {id && t.reporter.id == null && (
        <div className="flex flex-col gap-1 rounded-md border border-line bg-sunken p-3">
          <span className="text-xs text-fg-3">{x.reporter}</span>
          <span className="break-all">
            {id.name ? `${id.name} · ` : ""}
            <a className="underline underline-offset-2" href={`mailto:${id.email}`}>
              {id.email}
            </a>
          </span>
          <span className="text-xs text-fg-2">{id.verified ? x.verified : x.unverified}</span>
          <span className="text-xs text-fg-3">{x.noAccount}</span>
        </div>
      )}
      <h3 className="text-xs font-medium text-fg-2">{x.title}</h3>
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[8rem_1fr]">
        {rows
          .filter(([, v]) => v)
          .map(([label, v]) => (
            <div key={label} className="contents">
              <dt className="text-xs text-fg-3">{label}</dt>
              <dd className="min-w-0 break-all text-xs">{v}</dd>
            </div>
          ))}
      </dl>
      <details className="group">
        <summary className="cursor-pointer text-xs text-fg-2">{x.consoleErrors(errors.length)}</summary>
        {errors.length === 0 ? (
          <p className="mt-2 text-xs text-fg-3">{x.noErrors}</p>
        ) : (
          <pre className="mt-2 max-h-64 overflow-auto rounded-md border border-line bg-sunken p-2 font-mono text-xs whitespace-pre-wrap break-all">
            {errors.join("\n\n")}
          </pre>
        )}
      </details>
    </section>
  );
}
