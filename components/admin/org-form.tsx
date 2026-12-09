"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Lock, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { useSubmit } from "@/components/admin/use-submit";
import { ORG_STATUS_HINT, ORG_STATUS_LABEL, parseDomains, type OrgDetail, type OrgStatus } from "@/lib/admin";

/** Form PT. Mode buat: sekaligus Admin Klien pertama (opsional). Mode ubah: termasuk status PT. */
export function OrgForm({ org }: { org?: OrgDetail }) {
  const router = useRouter();
  const editing = !!org;
  const { submit, pending, fields, message, control } = useSubmit();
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
          <CardTitle>Data PT</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-[160px_1fr]">
          <Field
            label="Kode"
            htmlFor="code"
            error={fields.code}
            help={org?.codeLocked ? "Terkunci: sudah dipakai di nomor tiket." : "Dipakai di nomor tiket, mis. PTA-0001."}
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
          <Field label="Nama PT" htmlFor="name" error={fields.name}>
            <Input {...control("name")} name="name" defaultValue={org?.name} placeholder="PT Andalan Abadi" />
          </Field>
          <Field label="Batas akun" htmlFor="maxUsers" optional error={fields.maxUsers} help="Kosong = tanpa batas. Akun nonaktif tidak dihitung.">
            <Input {...control("maxUsers")} name="maxUsers" type="number" min={1} defaultValue={org?.maxUsers ?? ""} />
          </Field>
          <Field
            label="Domain email yang diizinkan"
            htmlFor="allowedEmailDomains"
            optional
            error={fields.allowedEmailDomains}
            help="Pisahkan dengan koma, mis. andalan.co.id. Kosong = semua domain boleh."
          >
            <Input {...control("allowedEmailDomains")} name="allowedEmailDomains" defaultValue={org?.allowedEmailDomains.join(", ")} />
          </Field>
          <Field label="Email kantor" htmlFor="email" optional error={fields.email}>
            <Input {...control("email")} name="email" type="email" defaultValue={org?.email ?? ""} />
          </Field>
          <Field label="Telepon" htmlFor="phone" optional error={fields.phone}>
            <Input {...control("phone")} name="phone" defaultValue={org?.phone ?? ""} />
          </Field>
          <Field label="Alamat" htmlFor="address" optional className="sm:col-span-2">
            <Textarea id="address" name="address" rows={2} defaultValue={org?.address ?? ""} />
          </Field>
          <Field label="Catatan internal" htmlFor="notes" optional className="sm:col-span-2" help="Tidak terlihat klien.">
            <Textarea id="notes" name="notes" rows={2} defaultValue={org?.notes ?? ""} />
          </Field>
          {editing && (
            <Field label="Status" htmlFor="status" error={fields.status} help={ORG_STATUS_HINT[status]} className="sm:col-span-2">
              <NativeSelect {...control("status")} value={status} onChange={(e) => setStatus(e.target.value as OrgStatus)} className="sm:w-60">
                {(Object.keys(ORG_STATUS_LABEL) as OrgStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {ORG_STATUS_LABEL[s]}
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
            <CardTitle>Admin Klien pertama</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <p className="text-sm text-fg-2 sm:col-span-2">
              Opsional, bisa ditambahkan nanti. Admin masuk dengan akun Google yang memakai email ini.
            </p>
            <Field label="Nama" htmlFor="firstAdmin-name" error={fields["firstAdmin.name"]}>
              <Input {...control("firstAdmin.name")} name="adminName" />
            </Field>
            <Field label="Email" htmlFor="firstAdmin-email" error={fields["firstAdmin.email"]}>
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
        {saved && !pending && <span className="text-sm text-fg-2">Tersimpan.</span>}
        <Button type="submit" variant="primary" disabled={pending}>
          <Save />
          {pending ? "Menyimpan…" : editing ? "Simpan perubahan" : "Buat PT"}
        </Button>
      </div>
    </form>
  );
}
