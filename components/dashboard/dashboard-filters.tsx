"use client";

import { usePathname, useRouter } from "next/navigation";
import { NativeSelect } from "@/components/ui/input";
import { Segmented } from "@/components/ui/tabs";
import { PERIOD_LABEL, type Period } from "@/lib/dashboard";

/** Periode dan filter PT dalam satu baris; disimpan di URL supaya bisa dibagikan dan di-refresh. */
export function DashboardFilters({
  period,
  org,
  orgs,
}: {
  period: Period;
  org: string;
  orgs: { id: string; code: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  function go(next: { period?: Period; org?: string }) {
    const p = new URLSearchParams();
    const per = next.period ?? period;
    const o = next.org ?? org;
    if (per !== "30d") p.set("period", per);
    if (o) p.set("org", o);
    const q = p.toString();
    router.push(q ? `${pathname}?${q}` : pathname);
  }
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Segmented
        aria-label="Periode"
        value={period}
        onValueChange={(v) => go({ period: v })}
        options={(Object.keys(PERIOD_LABEL) as Period[]).map((k) => ({ value: k, label: PERIOD_LABEL[k] }))}
      />
      {orgs.length > 1 && (
        <NativeSelect aria-label="PT" className="w-auto min-w-40" value={org} onChange={(e) => go({ org: e.target.value })}>
          <option value="">Semua PT</option>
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
