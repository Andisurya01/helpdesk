"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import { TICKET_TYPES, type TicketType } from "@/lib/tickets";

export type AdminCustomField = {
  id: string;
  key: string;
  labelId: string;
  labelEn: string;
  fieldType: "text" | "number" | "date" | "select";
  options: string[];
  required: boolean;
  types: TicketType[];
  sortOrder: number;
  active: boolean;
};

const FIELD_TYPES = ["text", "number", "date", "select"] as const;

/** Tambah atau ubah field tambahan produk (Super Admin). */
export function CustomFieldDialog({ productId, item, nextOrder = 0 }: { productId: string; item?: AdminCustomField; nextOrder?: number }) {
  const { d } = useI18n();
  const f = d.fields;
  const [open, setOpen] = React.useState(false);
  const [type, setType] = React.useState<AdminCustomField["fieldType"]>(item?.fieldType ?? "text");
  const [types, setTypes] = React.useState<TicketType[]>(item?.types ?? [...TICKET_TYPES]);
  const [required, setRequired] = React.useState(item?.required ?? false);
  const [active, setActive] = React.useState(item?.active ?? true);
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (k: string) => String(form.get(k) ?? "");
    const body = {
      key: item?.key ?? text("key"),
      labelId: text("labelId"),
      labelEn: text("labelEn"),
      fieldType: type,
      options: text("options").split("\n"),
      required,
      types,
      sortOrder: Number(text("sortOrder")) || 0,
      active,
    };
    const ok = item ? await submit(`/admin/fields/${item.id}`, body, "PUT") : await submit(`/admin/products/${productId}/fields`, body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setType(item?.fieldType ?? "text");
          setTypes(item?.types ?? [...TICKET_TYPES]);
          setRequired(item?.required ?? false);
          setActive(item?.active ?? true);
        }
      }}
    >
      <DialogTrigger asChild>
        {item ? (
          <Button size="sm" variant="ghost" aria-label={`${f.edit}: ${item.labelId}`}>
            <Pencil />
          </Button>
        ) : (
          <Button>
            <Plus />
            {f.add}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{item ? f.edit : f.add}</DialogTitle>
            <DialogDescription>{f.description}</DialogDescription>
            <FormMessage text={message} />
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={f.key} htmlFor="key" error={fields.key} help={f.keyHelp}>
                <Input {...control("key")} name="key" defaultValue={item?.key} disabled={!!item} placeholder="nomor_struk" className="font-mono" />
              </Field>
              <Field label={f.type} htmlFor="fieldType" error={fields.fieldType}>
                <NativeSelect id="fieldType" value={type} onChange={(e) => setType(e.target.value as AdminCustomField["fieldType"])}>
                  {FIELD_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {f.types[t]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={f.labelId} htmlFor="labelId" error={fields.labelId}>
                <Input {...control("labelId")} name="labelId" maxLength={100} defaultValue={item?.labelId} />
              </Field>
              <Field label={f.labelEn} htmlFor="labelEn" error={fields.labelEn}>
                <Input {...control("labelEn")} name="labelEn" maxLength={100} defaultValue={item?.labelEn} />
              </Field>
            </div>
            {type === "select" && (
              <Field label={f.options} htmlFor="options" error={fields.options} help={f.optionsHelp}>
                <Textarea {...control("options")} name="options" rows={4} defaultValue={item?.options.join("\n")} />
              </Field>
            )}
            <fieldset className="flex flex-col gap-1.5">
              <legend id="types" tabIndex={-1} className="mb-1 text-sm font-medium">
                {f.appliesTo}
              </legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {TICKET_TYPES.map((t) => (
                  <div key={t} className="flex items-center gap-2">
                    <Checkbox
                      id={`type-${t}`}
                      checked={types.includes(t)}
                      onCheckedChange={(v) => setTypes(v === true ? [...types, t] : types.filter((x) => x !== t))}
                    />
                    <Label htmlFor={`type-${t}`}>{d.ticket.type[t]}</Label>
                  </div>
                ))}
              </div>
              {fields.types && <p className="text-xs">{fields.types}</p>}
            </fieldset>
            <div className="grid items-end gap-3 sm:grid-cols-3">
              <Field label={f.order} htmlFor="sortOrder">
                <Input id="sortOrder" name="sortOrder" inputMode="numeric" defaultValue={String(item?.sortOrder ?? nextOrder)} className="w-20" />
              </Field>
              <div className="flex items-center gap-2 pb-2">
                <Checkbox id="required" checked={required} onCheckedChange={(v) => setRequired(v === true)} />
                <Label htmlFor="required">{f.required}</Label>
              </div>
              {item && (
                <div className="flex items-center gap-2 pb-2">
                  <Checkbox id="active" checked={active} onCheckedChange={(v) => setActive(v === true)} />
                  <Label htmlFor="active">{f.active}</Label>
                </div>
              )}
            </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : d.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
