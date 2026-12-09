"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useSubmit } from "@/components/admin/use-submit";
import { parseDomains, type OrgDetail, type OrgStatus } from "@/lib/admin";
import { useI18n } from "@/components/app/i18n";

/** Form PT. Mode buat: sekaligus Admin Klien pertama (opsional). Mode ubah: termasuk status PT. */
export function OrgForm({ org }: { org?: OrgDetail }) {
  const router = useRouter();
  const editing = !!org;
  const { submit, pending, fields, message, control } = useSubmit();
  const { d } = useI18n();
  const x = d.internal;
  const [status, setStatus] = React.useState<OrgStatus>(org?.status ?? "active");
  const [saved, setSaved] = React.useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const max = text("maxUsers");
    const body = {
      code: text("code"),
      name: text("name"),
      address: text("address"),
      email: text("email"),
      phone: text("phone"),
      notes: text("notes"),
      maxUsers: max ? Number(max) : null,
      allowedEmailDomains: parseDomains(text("allowedEmailDomains")),
      status,
      firstAdmin: editing ? undefined : { name: text("adminName"), email: text("adminEmail") },
    };
    if (editing) {
      if (await submit(`/admin/organizations/${org.id}`, body, "PUT")) setSaved(true);
    } else {
      const res = await submit<{ id: string }>("/admin/organizations", body);
      if (res?.data) router.push(`/internal/klien/${res.data.id}`);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{x.orgData}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <Field
            label={x.code}
            htmlFor="code"
            error={fields.code}
            help={org?.codeLocked ? x.codeLocked : x.codeHelp}
          >
            <div className="relative">
              <Input
                {...control("code")}
                name="code"
                defaultValue={org?.code}
                readOnly={org?.codeLocked}
                maxLength={6}
                className="font-mono uppercase"
                placeholder="PTA"
              />
              {org?.codeLocked && <Lock className="absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-fg-3" />}
            </div>
          </Field>
          <Field label={x.orgName} htmlFor="name" error={fields.name}>
            <Input {...control("name")} name="name" defaultValue={org?.name} placeholder="PT Andalan Abadi" />
          </Field>
          <Field label={x.maxUsers} htmlFor="maxUsers" optional error={fields.maxUsers} help={x.maxUsersHelp}>
            <Input {...control("maxUsers")} name="maxUsers" type="number" min={1} defaultValue={org?.maxUsers ?? ""} />
          </Field>
          <Field
            label={x.domains}
            htmlFor="allowedEmailDomains"
            optional
            error={fields.allowedEmailDomains}
            help={x.domainsHelp}
          >
            <Input {...control("allowedEmailDomains")} name="allowedEmailDomains" defaultValue={org?.allowedEmailDomains.join(", ")} />
          </Field>
          <Field label={x.officeEmail} htmlFor="email" optional error={fields.email}>
            <Input {...control("email")} name="email" type="email" defaultValue={org?.email ?? ""} />
          </Field>
          <Field label={x.phone} htmlFor="phone" optional error={fields.phone}>
            <Input {...control("phone")} name="phone" defaultValue={org?.phone ?? ""} />
          </Field>
          <Field label={x.address} htmlFor="address" optional className="sm:col-span-2">
            <Textarea id="address" name="address" rows={2} defaultValue={org?.address ?? ""} />
          </Field>
          <Field label={x.notes} htmlFor="notes" optional className="sm:col-span-2" help={x.notesHelp}>
            <Textarea id="notes" name="notes" rows={2} defaultValue={org?.notes ?? ""} />
          </Field>
          {editing && (
            <Field label={x.status} htmlFor="status" error={fields.status} help={x.orgStatusHint[status]} className="sm:col-span-2">
              <NativeSelect {...control("status")} value={status} onChange={(e) => setStatus(e.target.value as OrgStatus)} className="sm:w-60">
                {(["active", "locked", "inactive"] as OrgStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {x.orgStatus[s]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
          )}
        </CardContent>
      </Card>

      {!editing && (
        <Card>
          <CardHeader>
            <CardTitle>{x.firstAdmin}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <p className="text-sm text-fg-2 sm:col-span-2">
              {x.firstAdminHint}
            </p>
            <Field label={d.users.name} htmlFor="firstAdmin-name" error={fields["firstAdmin.name"]}>
              <Input {...control("firstAdmin.name")} name="adminName" />
            </Field>
            <Field label={d.users.email} htmlFor="firstAdmin-email" error={fields["firstAdmin.email"]}>
              <Input {...control("firstAdmin.email")} name="adminEmail" type="email" />
            </Field>
            {fields["firstAdmin.form"] && <p className="text-xs sm:col-span-2">{fields["firstAdmin.form"]}</p>}
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center justify-end gap-3">
        {message && (
          <p role="alert" className="mr-auto text-sm">
            {message}
          </p>
        )}
        {saved && !pending && <span className="text-sm text-fg-2">{d.common.saved}</span>}
        <Button type="submit" variant="primary" disabled={pending}>
          <Save />
          {pending ? d.common.saving : editing ? x.saveChanges : x.createOrg}
        </Button>
      </div>
    </form>
  );
}
