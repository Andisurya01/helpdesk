"use client";

import * as React from "react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { ROLE_LABEL, type Me } from "@/lib/api";

/** Profil pribadi: nama bisa diubah; email dan foto mengikuti akun Google. */
export function ProfileForm({ me }: { me: Me }) {
  const { submit, pending, fields, message, control } = useSubmit();
  const [saved, setSaved] = React.useState(false);
  const role = me.user.internalRole ?? me.user.clientRole ?? "";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaved(false);
    const name = String(new FormData(e.currentTarget).get("name") ?? "");
    if (await submit("/me/profile", { name }, "PUT")) setSaved(true);
  }

  return (
    <Card className="p-4">
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Avatar name={me.user.name} src={me.user.avatarUrl ?? undefined} size="lg" />
          <div className="flex flex-col">
            <span className="font-medium">{me.user.name}</span>
            <span className="text-xs text-fg-2">
              {ROLE_LABEL[role]}
              {me.organization ? ` · ${me.organization.name}` : ""}
            </span>
          </div>
        </div>
        <FormMessage text={message} />
        <Field label="Nama" htmlFor="name" error={fields.name}>
          <Input {...control("name")} name="name" defaultValue={me.user.name} onChange={() => setSaved(false)} />
        </Field>
        <Field label="Email" htmlFor="email" help="Email adalah kunci masuk dan tidak bisa diubah sendiri. Foto mengikuti akun Google.">
          <Input id="email" value={me.user.email} disabled readOnly />
        </Field>
        <p className="text-xs text-fg-3">Bahasa dan zona waktu menyusul. Notifikasi diatur di bawah.</p>
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
          {saved && (
            <span role="status" className="text-sm text-fg-2">
              Tersimpan.
            </span>
          )}
        </div>
      </form>
    </Card>
  );
}
