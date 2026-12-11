// Kontrak per Produk Klien (helpdesk-api /admin/client-products/:id/contracts) dan ringkasan kuotanya.
import type { Dict } from "@/lib/i18n/dict";
import type { BusinessHour, SLATarget } from "@/lib/sla";

export type RevisionMode = "free" | "quota" | "paid";

export type Contract = {
  id: string;
  kind: "warranty" | "maintenance";
  startsOn: string;
  endsOn: string;
  slaPolicyId: string | null;
  slaPolicyName: string | null;
  revisionMode: RevisionMode;
  quotaUnit: "ticket" | "hour" | null;
  quotaAmount: number | null;
  quotaPeriod: "monthly" | "contract" | null;
  /** Pemakaian periode berjalan; hanya kontrak aktif bermode kuota. */
  quotaUsed: number | null;
  rateAmount: number | null;
  rateUnit: "hour" | "ticket" | null;
  notes: string | null;
  state: "active" | "upcoming" | "ended";
  ticketCount: number;
};

/** Kontrak yang terlihat di tiket dan kartu produk (internal dan Admin Klien). */
export type ContractInfo = Pick<
  Contract,
  | "kind"
  | "endsOn"
  | "revisionMode"
  | "quotaUnit"
  | "quotaAmount"
  | "quotaPeriod"
  | "quotaUsed"
  | "rateAmount"
  | "rateUnit"
>;

/** Kontrak di portal (GET /org/contracts, hanya Admin Klien); catatan internal tidak dikirim API. */
export type PortalContract = Omit<
  Contract,
  "slaPolicyId" | "notes" | "ticketCount"
> & {
  /** Hanya kontrak aktif; 0 = berakhir hari ini. */
  daysLeft: number | null;
  targets: SLATarget[];
};

export type OrgContractsView = {
  products: { id: string; name: string; contracts: PortalContract[] }[];
  workHours: { timezone: string; hours: BusinessHour[] } | null;
};

/** Gabungkan hari berurutan dengan jam yang sama: Senin–Jumat 08:00–17:00. */
export function groupHours(hours: BusinessHour[]) {
  const byDay = new Map<number, string[]>();
  for (const h of hours) {
    byDay.set(h.weekday, [
      ...(byDay.get(h.weekday) ?? []),
      `${h.opensAt}–${h.closesAt}`,
    ]);
  }
  const out: { from: number; to: number; time: string }[] = [];
  for (const [day, times] of [...byDay].sort((a, b) => a[0] - b[0])) {
    const time = times.join(", ");
    const last = out.at(-1);
    if (last && last.to === day - 1 && last.time === time) last.to = day;
    else out.push({ from: day, to: day, time });
  }
  return out;
}

const num = (n: number) => String(Math.round(n * 100) / 100).replace(".", ",");

/** "Revisi bulan ini: 3 dari 5 tiket terpakai" atau null bila bukan mode kuota. */
export function quotaLine(c: ContractInfo, d: Dict) {
  if (c.revisionMode !== "quota" || c.quotaAmount == null) return null;
  const used = num(c.quotaUsed ?? 0);
  const unit = d.contract.units[c.quotaUnit ?? "ticket"];
  const f =
    c.quotaPeriod === "contract"
      ? d.contract.quotaLineContract
      : d.contract.quotaLine;
  return f(used, num(c.quotaAmount), unit);
}

/** Sisa kuota ≤ 20% (peringatan) atau habis. */
export function quotaLevel(c: ContractInfo): "ok" | "low" | "out" | null {
  if (c.revisionMode !== "quota" || !c.quotaAmount) return null;
  const used = c.quotaUsed ?? 0;
  if (used >= c.quotaAmount) return "out";
  if (c.quotaAmount - used <= c.quotaAmount * 0.2) return "low";
  return "ok";
}

export function formatRupiah(n: number, locale: string) {
  return new Intl.NumberFormat(locale === "en" ? "en-GB" : "id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(n);
}

/** Tanggal "YYYY-MM-DD" → "31 Des 2026" tanpa geser zona waktu. */
export function formatDay(day: string, locale: string) {
  const [y, m, dd] = day.split("-").map(Number);
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(y, m - 1, dd)));
}
