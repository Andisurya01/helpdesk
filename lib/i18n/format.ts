import type { Locale } from "@/lib/i18n/dict";

export const DEFAULT_TZ = "Asia/Jakarta";

export type Formatters = ReturnType<typeof makeFormat>;

/** Format tanggal sesuai bahasa dan zona waktu user. Dipakai di server dan browser dengan hasil yang sama. */
export function makeFormat(locale: Locale, timeZone: string = DEFAULT_TZ) {
  const tag = locale === "en" ? "en-GB" : "id-ID";
  let tz = timeZone;
  try {
    new Intl.DateTimeFormat(tag, { timeZone: tz });
  } catch {
    tz = DEFAULT_TZ;
  }
  const dateTime = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: tz });
  const short = new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", timeZone: tz });
  const hour = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: tz });
  const number = new Intl.NumberFormat(tag, { maximumFractionDigits: 1 });
  return {
    locale,
    timeZone: tz,
    /** "9 Des 2026, 14.05" / "9 Dec 2026, 14:05" */
    dateTime: (iso: string) => dateTime.format(new Date(iso)),
    /** "9 Des" */
    shortDate: (iso: string) => short.format(new Date(iso)),
    /** Jam 0–23 di zona user, untuk sapaan. */
    hour: (d: Date) => Number(hour.format(d)),
    number: (n: number) => number.format(n),
    /** "baru saja", "5 mnt lalu", "3 jam lalu", lalu tanggal pendek. */
    ago: (iso: string, now = Date.now()) => {
      const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
      if (locale === "en") {
        if (s < 60) return "just now";
        if (s < 3600) return `${Math.floor(s / 60)} min ago`;
        if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
      } else {
        if (s < 60) return "baru saja";
        if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
        if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
      }
      return short.format(new Date(iso));
    },
  };
}

/** Zona waktu yang ditawarkan di profil (zona lain tetap diterima API bila dikirim). */
export const TIMEZONES = [
  { value: "Asia/Jakarta", id: "WIB — Jakarta", en: "WIB — Jakarta (UTC+7)" },
  { value: "Asia/Makassar", id: "WITA — Makassar", en: "WITA — Makassar (UTC+8)" },
  { value: "Asia/Jayapura", id: "WIT — Jayapura", en: "WIT — Jayapura (UTC+9)" },
  { value: "Asia/Singapore", id: "Singapura", en: "Singapore (UTC+8)" },
  { value: "Asia/Kuala_Lumpur", id: "Kuala Lumpur", en: "Kuala Lumpur (UTC+8)" },
  { value: "Asia/Tokyo", id: "Tokyo", en: "Tokyo (UTC+9)" },
  { value: "Australia/Sydney", id: "Sydney", en: "Sydney" },
  { value: "Europe/London", id: "London", en: "London" },
  { value: "Europe/Amsterdam", id: "Amsterdam", en: "Amsterdam" },
  { value: "America/New_York", id: "New York", en: "New York" },
  { value: "UTC", id: "UTC", en: "UTC" },
];
