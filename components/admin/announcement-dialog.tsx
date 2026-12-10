"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import { ANNOUNCEMENT_KINDS, type Announcement, type AnnouncementList } from "@/lib/announcements";

/** ISO → nilai input datetime-local di zona waktu browser. */
function toLocalInput(iso: string | null | undefined) {
  if (!iso) return "";
  const t = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}T${pad(t.getHours())}:${pad(t.getMinutes())}`;
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

/** Buat atau ubah pengumuman. Cakupan: satu produk (semua PT pemakai) atau satu Produk Klien. */
export function AnnouncementDialog({ scopes, item }: { scopes: Omit<AnnouncementList, "items">; item?: Announcement }) {
  const { d } = useI18n();
  const a = d.ann;
  const [open, setOpen] = React.useState(false);
  const [scope, setScope] = React.useState<"product" | "client">(item?.clientProductId ? "client" : "product");
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      kind: text("kind"),
      productId: scope === "product" ? text("scope") : "",
      clientProductId: scope === "client" ? text("scope") : "",
      titleId: text("titleId"),
      titleEn: text("titleEn"),
      bodyId: text("bodyId"),
      bodyEn: text("bodyEn"),
      startsAt: fromLocalInput(text("startsAt")),
      endsAt: fromLocalInput(text("endsAt")),
    };
    const ok = item ? await submit(`/admin/announcements/${item.id}`, body, "PUT") : await submit("/admin/announcements", body);
    if (ok) setOpen(false);
  }

  const options = scope === "product" ? scopes.products : scopes.clientProducts;
  const current = scope === "product" ? item?.productId : item?.clientProductId;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        {item ? (
          <Button size="sm" variant="ghost" aria-label={a.edit}>
            <Pencil />
          </Button>
        ) : (
          <Button variant="primary">
            <Plus />
            {a.create}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{item ? a.edit : a.create}</DialogTitle>
            <DialogDescription>{a.formHint}</DialogDescription>
            <FormMessage text={message} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={a.kindLabel} htmlFor="kind" error={fields.kind}>
                <NativeSelect {...control("kind")} name="kind" defaultValue={item?.kind ?? "incident"}>
                  {ANNOUNCEMENT_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {a.kind[k]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={a.scopeLabel} htmlFor="scopeKind">
                <NativeSelect id="scopeKind" value={scope} onChange={(e) => setScope(e.target.value as "product" | "client")}>
                  <option value="product">{a.scopeProduct}</option>
                  <option value="client">{a.scopeClient}</option>
                </NativeSelect>
              </Field>
            </div>
            <Field label={scope === "product" ? a.product : a.clientProduct} htmlFor="scope" error={fields.scope}>
              <NativeSelect {...control("scope")} name="scope" key={scope} defaultValue={current ?? ""}>
                <option value="">{a.choose}</option>
                {options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={a.titleId} htmlFor="titleId" error={fields.titleId}>
                <Input {...control("titleId")} name="titleId" maxLength={200} defaultValue={item?.titleId} />
              </Field>
              <Field label={a.titleEn} htmlFor="titleEn" error={fields.titleEn}>
                <Input {...control("titleEn")} name="titleEn" maxLength={200} defaultValue={item?.titleEn} />
              </Field>
              <Field label={a.bodyId} htmlFor="bodyId" error={fields.bodyId} optional>
                <Textarea {...control("bodyId")} name="bodyId" rows={3} defaultValue={item?.bodyId} />
              </Field>
              <Field label={a.bodyEn} htmlFor="bodyEn" error={fields.bodyEn} optional>
                <Textarea {...control("bodyEn")} name="bodyEn" rows={3} defaultValue={item?.bodyEn} />
              </Field>
              <Field label={a.startsLabel} htmlFor="startsAt" error={fields.startsAt} help={a.startsHelp} optional>
                <Input {...control("startsAt")} name="startsAt" type="datetime-local" defaultValue={toLocalInput(item?.startsAt)} />
              </Field>
              <Field label={a.endsLabel} htmlFor="endsAt" error={fields.endsAt} help={a.endsHelp} optional>
                <Input {...control("endsAt")} name="endsAt" type="datetime-local" defaultValue={toLocalInput(item?.endsAt)} />
              </Field>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : item ? d.common.save : a.publish}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Tutup pengumuman sekarang. */
export function CloseAnnouncementButton({ id }: { id: string }) {
  const { d } = useI18n();
  const { submit, pending } = useSubmit();
  return (
    <Button size="sm" disabled={pending} onClick={() => submit(`/admin/announcements/${id}/close`, {})}>
      {d.ann.close}
    </Button>
  );
}
