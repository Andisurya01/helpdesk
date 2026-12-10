"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";

export type AutoSettings = {
  needInfoReminderDays: number;
  needInfoCloseDays: number;
  uatCloseDays: number;
  reopenWindowDays: number;
  outOfHoursReply: boolean;
  emailBatchMinutes: number;
};

type NumKey = Exclude<keyof AutoSettings, "outOfHoursReply">;
const NUMBERS: NumKey[] = ["needInfoReminderDays", "needInfoCloseDays", "uatCloseDays", "reopenWindowDays", "emailBatchMinutes"];

/** Angka aturan otomatis (PRD: Aturan otomatis). 0 = aturan dimatikan. */
export function AutoRulesForm({ settings }: { settings: AutoSettings }) {
  const { d } = useI18n();
  const r = d.rules;
  const [values, setValues] = React.useState(settings);
  const [saved, setSaved] = React.useState(false);
  const { submit, pending, fields, message, control } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    if (await submit("/admin/settings/auto", values, "PUT")) setSaved(true);
  }

  return (
    <Card>
      <CardContent className="py-4">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
          <FormMessage text={message} />
          {NUMBERS.map((k) => (
            <Field key={k} label={r.labels[k]} htmlFor={k} help={r.hints[k]} error={fields[k]}>
              <div className="flex items-center gap-2">
                <Input
                  {...control(k)}
                  inputMode="numeric"
                  className="w-24"
                  value={String(values[k])}
                  onChange={(e) => {
                    setSaved(false);
                    setValues({ ...values, [k]: Number(e.target.value.replace(/\D/g, "") || 0) });
                  }}
                />
                <span className="text-sm text-fg-2">{k === "emailBatchMinutes" ? r.minutes : r.days}</span>
              </div>
            </Field>
          ))}
          <div className="flex items-start gap-3">
            <Switch
              id="outOfHoursReply"
              checked={values.outOfHoursReply}
              onCheckedChange={(v) => {
                setSaved(false);
                setValues({ ...values, outOfHoursReply: v });
              }}
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor="outOfHoursReply">{r.outOfHoursReply}</Label>
              <span className="text-xs text-fg-2">{r.outOfHoursReplyHint}</span>
            </div>
          </div>
          <div className="flex items-center justify-end gap-3">
            {saved && (
              <span role="status" className="inline-flex items-center gap-1 text-sm text-fg-2">
                <Check className="size-4" />
                {r.saved}
              </span>
            )}
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : d.common.save}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
