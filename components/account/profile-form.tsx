"use client";

import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { rememberLocale, useI18n } from "@/components/app/i18n";
import type { Me } from "@/lib/api";
import { LOCALE_LABEL, LOCALES } from "@/lib/i18n/dict";
import { TIMEZONES } from "@/lib/i18n/format";

/** Profil pribadi: nama, bahasa, dan zona waktu. Email dan foto mengikuti akun Google. */
export function ProfileForm({ me }: { me: Me }) {
  const { d, locale } = useI18n();
  const { submit, pending, fields, message, control } = useSubmit();
  const [saved, setSaved] = React.useState(false);
  const role = me.user.internalRole ?? me.user.clientRole ?? "";
  const zones = TIMEZONES.some((z) => z.value === me.user.timezone)
    ? TIMEZONES
    : [{ value: me.user.timezone, id: me.user.timezone, en: me.user.timezone }, ...TIMEZONES];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const f = new FormData(e.currentTarget);
    const body = { name: String(f.get("name") ?? ""), locale: String(f.get("locale")), timezone: String(f.get("timezone")) };
    if (!(await submit("/me/profile", body, "PUT"))) return;
    // Bahasa/zona berubah: muat ulang supaya seluruh halaman (dan data user di memori) ikut berganti.
    if (body.locale !== me.user.locale || body.timezone !== me.user.timezone) {
      rememberLocale(body.locale);
      window.location.reload();
    }
    else setSaved(true);
  }

  return (
    <Card className="p-4">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={me.user.name} src={me.user.avatarUrl ?? undefined} size="lg" />
          <div className="flex flex-col">
            <span className="font-medium">{me.user.name}</span>
            <span className="text-xs text-fg-2">
              {d.roles[role]}
              {me.organization ? ` · ${me.organization.name}` : ""}
            </span>
          </div>
        </div>
        <FormMessage text={message} />
        <Field label={d.profile.name} htmlFor="name" error={fields.name}>
          <Input {...control("name")} name="name" defaultValue={me.user.name} onChange={() => setSaved(false)} />
        </Field>
        <Field label={d.profile.email} htmlFor="email" help={d.profile.emailHelp}>
          <Input id="email" value={me.user.email} disabled readOnly />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={d.profile.language} htmlFor="locale" help={d.profile.languageHelp} error={fields.locale}>
            <NativeSelect {...control("locale")} name="locale" defaultValue={me.user.locale} onChange={() => setSaved(false)}>
              {LOCALES.map((l) => (
                <option key={l} value={l}>
                  {LOCALE_LABEL[l]}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={d.profile.timezone} htmlFor="timezone" help={d.profile.timezoneHelp} error={fields.timezone}>
            <NativeSelect {...control("timezone")} name="timezone" defaultValue={me.user.timezone} onChange={() => setSaved(false)}>
              {zones.map((z) => (
                <option key={z.value} value={z.value}>
                  {z[locale]}
                </option>
              ))}
            </NativeSelect>
          </Field>
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? d.common.saving : d.common.save}
          </Button>
          {saved && (
            <span role="status" className="text-sm text-fg-2">
              {d.common.saved}
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}
