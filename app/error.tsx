"use client";

import * as React from "react";
import { RefreshCw, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/app/page-header";
import { DICTS, LOCALE_COOKIE, asLocale } from "@/lib/i18n/dict";

/** Halaman error bisa muncul di luar layout (tanpa I18nProvider), jadi bahasanya dibaca dari cookie. */
function useCookieLocale() {
  return React.useSyncExternalStore(
    () => () => {},
    () => asLocale(document.cookie.match(new RegExp(`${LOCALE_COOKIE}=(\w+)`))?.[1]),
    () => asLocale(undefined),
  );
}

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const d = DICTS[useCookieLocale()].auth;
  return (
    <div className="grid min-h-dvh place-items-center bg-page p-4">
      <EmptyState
        className="w-full max-w-md bg-surface"
        icon={<ServerCrash />}
        title={d.errorTitle}
        description={
          <>
            {d.errorText}
            {error.digest && <span className="mt-2 block font-mono text-xs text-fg-3">{d.errorCode}: {error.digest}</span>}
          </>
        }
        action={
          <Button onClick={reset}>
            <RefreshCw />
            {d.retry}
          </Button>
        }
      />
    </div>
  );
}
