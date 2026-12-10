"use client";

import { usePathname, useRouter } from "next/navigation";
import { NativeSelect } from "@/components/ui/input";
import { Segmented } from "@/components/ui/tabs";
import { PERIODS, type Period } from "@/lib/dashboard";
import { useI18n } from "@/components/app/i18n";

/** Periode dan filter PT dalam satu baris; disimpan di URL supaya bisa dibagikan dan di-refresh. Tanpa period = hanya filter PT. */
export function DashboardFilters({
  period,
  org,
  orgs,
}: {
  period?: Period;
  org: string;
  orgs: { id: string; code: string; name: string }[];
}) {
  const { d } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  function go(next: { period?: Period; org?: string }) {
    const p = new URLSearchParams();
    const per = next.period ?? period;
    const o = next.org ?? org;
    if (per && per !== "30d") p.set("period", per);
    if (o) p.set("org", o);
    const q = p.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      {period && (
        <Segmented
          aria-label={d.internal.periodLabel}
          value={period}
          onValueChange={(v) => go({ period: v })}
          options={PERIODS.map((k) => ({ value: k, label: d.internal.period[k] }))}
        />
      )}
      {orgs.length > 1 && (
        <NativeSelect aria-label={d.internal.org} className="w-auto min-w-40" value={org} onChange={(e) => go({ org: e.target.value })}>
          <option value="">{d.internal.allOrgs}</option>
          {orgs.map((o) => (
            <option key={o.id} value={o.id}>
              {o.code} · {o.name}
            </option>
          ))}
        </NativeSelect>
      )}
    </div>
  );
}
