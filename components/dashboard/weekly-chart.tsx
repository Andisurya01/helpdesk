"use client";

import * as React from "react";
import { Segmented } from "@/components/ui/tabs";
import { formatWeek, type WeekPoint } from "@/lib/dashboard";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/app/i18n";

const SERIES = [
  { key: "created", label: "seriesCreated", color: "var(--series-1)" },
  { key: "resolved", label: "seriesResolved", color: "var(--series-2)" },
] as const;

/** Batang berkelompok tiket masuk vs selesai per minggu, dengan tooltip dan tampilan tabel. */
export function WeeklyChart({ weeks }: { weeks: WeekPoint[] }) {
  const { d, locale } = useI18n();
  const [view, setView] = React.useState<"chart" | "table">("chart");
  const [hover, setHover] = React.useState<number | null>(null);
  const max = Math.max(1, ...weeks.flatMap((w) => [w.created, w.resolved]));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <ul className="flex items-center gap-4 text-xs text-fg-2" aria-label={d.internal.legend}>
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm" style={{ background: s.color }} />
              {d.internal[s.label]}
            </li>
          ))}
        </ul>
        <Segmented
          className="ml-auto"
          aria-label={d.internal.viewLabel}
          value={view}
          onValueChange={setView}
          options={[
            { value: "chart", label: d.internal.chart },
            { value: "table", label: d.internal.table },
          ]}
        />
      </div>

      {view === "table" ? (
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-fg-2">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">{d.internal.weekStart}</th>
              <th className="py-2 text-right font-normal">{d.internal.seriesCreated}</th>
              <th className="py-2 text-right font-normal">{d.internal.seriesResolved}</th>
            </tr>
          </thead>
          <tbody className="font-mono tabular">
            {weeks.map((w) => (
              <tr key={w.start} className="border-b border-line last:border-0">
                <td className="py-2 font-sans">{formatWeek(w.start, locale)}</td>
                <td className="py-2 text-right">{w.created}</td>
                <td className="py-2 text-right">{w.resolved}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="flex gap-2">
          {/* Sumbu Y: garis bantu tipis, angka di kiri. */}
          <div className="relative h-48 w-6 shrink-0 text-right font-mono text-xs tabular text-fg-3" aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>
                {t}
              </span>
            ))}
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="relative h-48" role="img" aria-label={d.internal.chartAria}>
              {ticks.map((t) => (
                <div key={t} className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-line border-dashed")} style={{ bottom: `${(t / top) * 100}%` }} />
              ))}
              <div className="absolute inset-0 flex">
                {weeks.map((w, i) => (
                  <div
                    key={w.start}
                    className={cn("relative flex flex-1 items-end justify-center gap-0.5 rounded-sm", hover === i && "bg-hover")}
                    onMouseEnter={() => setHover(i)}
                    onMouseLeave={() => setHover(null)}
                  >
                    {SERIES.map((s) => (
                      <div
                        key={s.key}
                        className="w-[min(14px,30%)] rounded-t-[4px]"
                        style={{ height: `${(w[s.key] / top) * 100}%`, background: s.color, minHeight: w[s.key] > 0 ? 2 : 0 }}
                      />
                    ))}
                    {hover === i && (
                      <div
                        role="tooltip"
                        className={cn(
                          "pointer-events-none absolute bottom-full z-10 mb-1 min-w-32 rounded-md border border-line bg-raised p-2 text-xs shadow-md",
                          i > weeks.length / 2 ? "right-0" : "left-0",
                        )}
                      >
                        <p className="mb-1 font-medium">{d.internal.week(formatWeek(w.start, locale))}</p>
                        {SERIES.map((s) => (
                          <p key={s.key} className="flex items-center gap-1.5 text-fg-2">
                            <span className="size-2 rounded-sm" style={{ background: s.color }} />
                            {d.internal[s.label]}
                            <span className="ml-auto font-mono tabular text-fg">{w[s.key]}</span>
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex text-xs text-fg-3" aria-hidden>
              {weeks.map((w, i) => (
                <span key={w.start} className={cn("flex-1 text-center", i % 2 === 1 && "max-sm:invisible")}>
                  {formatWeek(w.start, locale)}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** 0 sampai kelipatan rapi di atas nilai maksimum, 3–5 garis. */
function niceTicks(max: number) {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  const step = steps.find((s) => max / s <= 4) ?? Math.ceil(max / 4);
  const out: number[] = [];
  for (let t = 0; t < max + step; t += step) out.push(t);
  return out;
}
