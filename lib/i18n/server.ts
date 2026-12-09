import "server-only";
import { cookies } from "next/headers";
import { DICTS, LOCALE_COOKIE, asLocale, type Text } from "@/lib/i18n/dict";
import { DEFAULT_TZ, makeFormat } from "@/lib/i18n/format";
import { getCurrentUser } from "@/lib/session";

/** Bahasa, kamus, dan format tanggal user yang sedang login (komponen server). */
export async function getI18n() {
  const me = await getCurrentUser();
  const locale = asLocale(me.user.locale);
  return { locale, d: DICTS[locale], fmt: makeFormat(locale, me.user.timezone || DEFAULT_TZ), tr: (t: Text) => t[locale] };
}

/** Untuk halaman sebelum masuk: bahasa terakhir yang dipakai di browser ini. */
export async function getGuestI18n() {
  const locale = asLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return { locale, d: DICTS[locale], fmt: makeFormat(locale, DEFAULT_TZ), tr: (t: Text) => t[locale] };
}
