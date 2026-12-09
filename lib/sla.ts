import type { Dict, Locale } from "@/lib/i18n/dict";
import type { Priority } from "@/lib/ticket-status";

export type BusinessHour = { weekday: number; opensAt: string; closesAt: string };
export type Holiday = { id: string; date: string; name: string };
export type SLATarget = { priority: Priority; firstResponseMinutes: number; resolutionMinutes: number; aroundTheClock: boolean };
export type SLAPolicy = { id: string; name: string; targets: SLATarget[]; contractCount: number };

export type SLASettings = {
  calendar: { id: string; name: string; timezone: string; hours: BusinessHour[] };
  timezones: string[];
  year: number;
  holidays: Holiday[];
  policies: SLAPolicy[];
};

/** Urutan tampil: paling mendesak dulu. */
export const SLA_PRIORITIES: Priority[] = ["urgent", "high", "medium", "low"];

/** Target SLA dalam jam kerja: "45 mnt", "4 jam", "1,5 jam". */
export function formatTarget(min: number, locale: Locale, d: Dict) {
  if (min < 60) return d.sla.minutes(String(min));
  const h = (min / 60).toLocaleString(locale === "en" ? "en-GB" : "id-ID", { maximumFractionDigits: 2 });
  return d.sla.hours(h);
}

/** "2026-12-25" → "Jumat, 25 Desember" (tanggal kalender, tanpa geser zona waktu). */
export function formatHolidayDate(date: string, locale: Locale) {
  return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}
