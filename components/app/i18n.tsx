"use client";

import * as React from "react";
import { DICTS, LOCALE_COOKIE, type Dict, type Locale, type Text } from "@/lib/i18n/dict";
import { DEFAULT_TZ, makeFormat } from "@/lib/i18n/format";


const Ctx = React.createContext<{ locale: Locale; timeZone: string }>({ locale: "id", timeZone: DEFAULT_TZ });

/** Bahasa dan zona waktu user untuk komponen di browser. Dipasang di layout setelah user diketahui. */
export function I18nProvider({ locale, timeZone, children }: { locale: Locale; timeZone: string; children: React.ReactNode }) {
  const value = React.useMemo(() => ({ locale, timeZone }), [locale, timeZone]);
  React.useEffect(() => {
    document.documentElement.lang = locale;
    rememberLocale(locale);
  }, [locale]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/**
 * Simpan bahasa di cookie: dipakai judul tab dan halaman sebelum masuk (mis. /masuk setelah keluar).
 * Panggil juga tepat sebelum memuat ulang setelah bahasa diganti, supaya muatan berikutnya langsung benar.
 */
export function rememberLocale(locale: string) {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
}

export function useI18n() {
  const { locale, timeZone } = React.useContext(Ctx);
  return React.useMemo(
    () => ({ locale, d: DICTS[locale], fmt: makeFormat(locale, timeZone), tr: (t: Text) => t[locale] }),
    [locale, timeZone],
  );
}

/** Tanggal dalam zona waktu user; aman dipakai di komponen server maupun klien. */
export function Time({ iso, format = "dateTime" }: { iso: string; format?: "dateTime" | "short" }) {
  const { fmt } = useI18n();
  return <time dateTime={iso}>{format === "short" ? fmt.shortDate(iso) : fmt.dateTime(iso)}</time>;
}

type Leaves<T> = {
  [K in keyof T & string]: T[K] extends string ? K : T[K] extends Record<string, unknown> ? `${K}.${Leaves<T[K]>}` : never;
}[keyof T & string];
export type DictKey = Leaves<Dict>;

/** Teks kamus untuk halaman server yang statis (mis. judul halaman): <Tr k="notif.title" />. */
export function Tr({ k }: { k: DictKey }) {
  const { d } = useI18n();
  let v: unknown = d;
  for (const part of k.split(".")) v = (v as Record<string, unknown>)?.[part];
  return <>{typeof v === "string" ? v : k}</>;
}
