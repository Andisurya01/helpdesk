import "server-only";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { LOCALE_COOKIE, asLocale } from "@/lib/i18n/dict";


/**
 * Judul tab dalam bahasa user. Bahasa dibaca dari cookie hd_locale (diisi saat login dan saat bahasa diganti),
 * jadi tidak perlu memanggil API. Pakai: export const generateMetadata = pageTitle("Tiket", "Tickets").
 */
export function pageTitle(id: string, en: string) {
  return async function generateMetadata(): Promise<Metadata> {
    const locale = asLocale((await cookies()).get(LOCALE_COOKIE)?.value);
    return { title: locale === "en" ? en : id };
  };
}
