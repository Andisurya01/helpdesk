"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { CircleAlert, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { Banner } from "@/components/ui/feedback";
import { DEV_LOGIN, MAGIC_LINK, PUBLIC_API_URL } from "@/lib/api";
import { apiSend } from "@/lib/client-api";
import { useI18n } from "@/components/app/i18n";

/** Hanya path di aplikasi ini (bukan situs lain). API juga memeriksa ulang. */
function safeNext(v: string | null) {
  return v && v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/masuk") ? v : "";
}

export function LoginPanel() {
  const { d } = useI18n();
  const params = useSearchParams();
  const error = params.get("error");
  const next = safeNext(params.get("next"));

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <Banner variant="info" role="alert">
          <CircleAlert />
          <span>{d.auth.errors[error] ?? d.auth.errors.failed}</span>
        </Banner>
      )}

      <GoogleButton next={next} />

      {MAGIC_LINK && <MagicLinkForm next={next} />}

      {DEV_LOGIN && (
        <form method="get" action={`${PUBLIC_API_URL}/auth/dev/login`} className="flex flex-col gap-3 rounded-lg border border-dashed border-line-strong p-3">
          <p className="text-xs text-fg-3">{d.auth.devMode}</p>
          <Field label={d.users.email} htmlFor="dev-email">
            <Input id="dev-email" name="email" type="email" required placeholder={d.auth.emailPlaceholder} />
          </Field>
          {next && <input type="hidden" name="next" value={next} />}
          <Button type="submit" className="w-full">
            {d.auth.devLogin}
          </Button>
        </form>
      )}
    </div>
  );
}

export function GoogleButton({ next = "", variant = "primary" }: { next?: string; variant?: "primary" | "secondary" }) {
  const { d } = useI18n();
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return (
    <Button variant={variant} className="w-full" asChild>
      <a href={`${PUBLIC_API_URL}/auth/google/login${q}`}>
        <GoogleMark />
        {d.auth.google}
      </a>
    </Button>
  );
}

/**
 * Cadangan bagi yang tidak memakai akun Google: tautan masuk sekali pakai dikirim ke email.
 * Jawaban selalu sama, terdaftar atau tidak, supaya form ini tidak bisa dipakai menebak email.
 */
function MagicLinkForm({ next }: { next: string }) {
  const { d } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [state, setState] = React.useState<{ pending?: boolean; sentTo?: string; error?: string }>({});

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email.includes("@")) {
      setState({ error: d.auth.invalidEmail });
      return;
    }
    setState({ pending: true });
    const res = await apiSend("/auth/magic", { email, next });
    setState(res.ok ? { sentTo: email } : { error: res.message });
  }

  if (state.sentTo) {
    return (
      <Banner variant="info">
        <MailCheck />
        <span>
          {d.auth.linkSentBefore} <span className="font-medium">{state.sentTo}</span> {d.auth.linkSentAfter}
        </span>
      </Banner>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-fg-2 underline underline-offset-4 hover:text-fg">
        {d.auth.noGoogle}
      </button>
    );
  }
  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 border-t border-line pt-4">
      <Field label={d.users.email} htmlFor="magic-email" error={state.error} help={d.auth.linkHelp}>
        <Input id="magic-email" name="email" type="email" autoComplete="email" autoFocus aria-invalid={state.error ? true : undefined} />
      </Field>
      <Button type="submit" className="w-full" disabled={state.pending}>
        {state.pending ? d.ticket.sending : d.auth.sendLink}
      </Button>
    </form>
  );
}

/** Logo "G" satu warna (mengikuti warna teks tombol) supaya tetap monokrom. */
function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="currentColor">
      <path d="M21.35 11.1H12v2.98h5.35c-.23 1.4-1.66 4.1-5.35 4.1-3.22 0-5.85-2.67-5.85-5.96S8.78 6.26 12 6.26c1.83 0 3.06.78 3.76 1.45l2.57-2.47C16.68 3.7 14.55 2.75 12 2.75 6.9 2.75 2.75 6.9 2.75 12S6.9 21.25 12 21.25c5.34 0 8.88-3.75 8.88-9.04 0-.61-.07-1.07-.15-1.53Z" />
    </svg>
  );
}
