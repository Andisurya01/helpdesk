import { cookies } from "next/headers";
import { I18nProvider } from "@/components/app/i18n";
import { LOCALE_COOKIE, asLocale } from "@/lib/i18n/dict";
import { DEFAULT_TZ } from "@/lib/i18n/format";

/**
 * Bahasa untuk halaman sebelum masuk: bahasa terakhir yang dipakai di browser ini (cookie hd_locale).
 * Membaca cookie, jadi pasang di dalam <Suspense>.
 */
export async function GuestI18n({ children }: { children: React.ReactNode }) {
  const locale = asLocale((await cookies()).get(LOCALE_COOKIE)?.value);
  return (
    <I18nProvider locale={locale} timeZone={DEFAULT_TZ}>
      {children}
    </I18nProvider>
  );
}
