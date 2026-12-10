"use client";

import Link from "next/link";
import { useI18n } from "@/components/app/i18n";
import { cn } from "@/lib/utils";

/** Tab Ringkasan | Beban kerja di dashboard internal; filter PT ikut dibawa saat pindah tab. */
export function DashboardTabs({ active, org }: { active: "summary" | "workload"; org?: string }) {
  const { d } = useI18n();
  const tabs = [
    { key: "summary", href: "/internal/dashboard", label: d.workload.summary },
    { key: "workload", href: "/internal/dashboard/beban-kerja", label: d.workload.title },
  ];
  return (
    <nav aria-label={d.workload.tabsLabel} className="-mx-1 flex gap-1 overflow-x-auto border-b border-line px-1">
      {tabs.map((t) => {
        const current = t.key === active;
        return (
          <Link
            key={t.href}
            href={org ? `${t.href}?org=${encodeURIComponent(org)}` : t.href}
            aria-current={current ? "page" : undefined}
            className={cn(
              "-mb-px shrink-0 border-b-2 border-transparent px-2.5 pb-2 pt-1 text-sm text-fg-2 hover:text-fg",
              current && "border-fg font-medium text-fg",
            )}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
