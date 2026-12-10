"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Label as FieldLabel } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import { statusDisplay, type TicketStatus } from "@/lib/ticket-status";
import type { Label, Option, ReplyTemplate } from "@/lib/tickets";

// Warna label: pilihan tetap supaya tetap terbaca di tema terang dan gelap.
const LABEL_COLORS = ["#2563eb", "#16a34a", "#d97706", "#dc2626", "#7c3aed", "#0891b2", "#64748b"];
const TEMPLATE_STATUSES: TicketStatus[] = ["need_info", "in_progress", "ready_for_uat", "resolved"];

/** Tambah atau ubah label (Super Admin). */
export function LabelDialog({ label }: { label?: Label }) {
  const { d } = useI18n();
  const l = d.labelAdmin;
  const [open, setOpen] = React.useState(false);
  const [color, setColor] = React.useState(label?.color ?? "");
  const { submit, pending, fields, message, control, reset } = useSubmit();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setColor(label?.color ?? "");
        }
      }}
    >
      <DialogTrigger asChild>
        {label ? (
          <Button size="sm" variant="ghost" aria-label={`${d.tpl.edit}: ${label.name}`}>
            <Pencil />
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {l.create}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          onSubmit={async (e) => {
            e.preventDefault();
            const name = String(new FormData(e.currentTarget).get("name") ?? "");
            const ok = label
              ? await submit(`/admin/labels/${label.id}`, { name, color }, "PUT")
              : await submit("/admin/labels", { name, color });
            if (ok) setOpen(false);
          }}
        >
          <DialogBody>
            <DialogTitle>{label ? label.name : l.create}</DialogTitle>
            <DialogDescription>{l.description}</DialogDescription>
            <FormMessage text={message} />
            <Field label={l.name} htmlFor="name" error={fields.name}>
              <Input {...control("name")} name="name" maxLength={40} defaultValue={label?.name} placeholder="frontend" />
            </Field>
            <fieldset className="flex flex-col gap-1.5">
              <legend className="mb-1.5 text-sm font-medium">{l.color}</legend>
              <div role="radiogroup" aria-label={l.color} className="flex flex-wrap gap-2">
                {["", ...LABEL_COLORS].map((c) => (
                  <button
                    key={c || "none"}
                    type="button"
                    role="radio"
                    aria-checked={color === c}
                    aria-label={c || l.noColor}
                    onClick={() => setColor(c)}
                    className="grid size-8 place-items-center rounded-full border border-line-strong focus-visible:shadow-ring aria-checked:shadow-[0_0_0_2px_var(--surface),0_0_0_4px_var(--text)]"
                    style={c ? { background: c, borderColor: c } : undefined}
                  >
                    {!c && <span className="h-px w-4 rotate-45 bg-fg-3" />}
                  </button>
                ))}
              </div>
              {fields.color && <p className="text-xs">{fields.color}</p>}
            </fieldset>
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

/** Tombol hapus dengan konfirmasi dua langkah. */
export function DeleteButton({ path, label, hint }: { path: string; label: string; hint?: string }) {
  const { d } = useI18n();
  const [confirming, setConfirming] = React.useState(false);
  const { submit, pending } = useSubmit();
  if (!confirming) {
    return (
      <Button size="sm" variant="ghost" aria-label={label} onClick={() => setConfirming(true)}>
        <Trash2 />
      </Button>
    );
  }
  return (
    <span className="flex items-center gap-1">
      {hint && <span className="hidden text-xs text-fg-2 sm:inline">{hint}</span>}
      <Button size="sm" variant="destructive" disabled={pending} onClick={() => submit(path, {}, "DELETE")}>
        {label}
      </Button>
      <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
        {d.common.cancel}
      </Button>
    </span>
  );
}

/** Buat atau ubah template balasan. */
export function TemplateDialog({ products, item }: { products: Option[]; item?: ReplyTemplate }) {
  const { d, locale } = useI18n();
  const t = d.tpl;
  const [open, setOpen] = React.useState(false);
  const [shared, setShared] = React.useState(item?.shared ?? true);
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    const body = {
      title: text("title"),
      bodyId: text("bodyId"),
      bodyEn: text("bodyEn"),
      productId: text("productId"),
      setsStatus: text("setsStatus"),
      shared,
    };
    const ok = item ? await submit(`/templates/${item.id}`, body, "PUT") : await submit("/templates", body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setShared(item?.shared ?? true);
        }
      }}
    >
      <DialogTrigger asChild>
        {item ? (
          <Button size="sm" variant="ghost" aria-label={`${t.edit} ${item.title}`}>
            <Pencil />
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {t.create}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{item ? t.edit : t.create}</DialogTitle>
            <DialogDescription>{t.description}</DialogDescription>
            <FormMessage text={message} />
            <Field label={t.name} htmlFor="title" error={fields.title}>
              <Input {...control("title")} name="title" maxLength={100} defaultValue={item?.title} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t.bodyId} htmlFor="bodyId" error={fields.bodyId}>
                <Textarea {...control("bodyId")} name="bodyId" rows={5} defaultValue={item?.bodyId} />
              </Field>
              <Field label={t.bodyEn} htmlFor="bodyEn" error={fields.bodyEn}>
                <Textarea {...control("bodyEn")} name="bodyEn" rows={5} defaultValue={item?.bodyEn} />
              </Field>
              <Field label={t.product} htmlFor="productId" error={fields.productId}>
                <NativeSelect {...control("productId")} name="productId" defaultValue={item?.productId ?? ""}>
                  <option value="">{t.allProducts}</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
              <Field label={t.status} htmlFor="setsStatus" error={fields.setsStatus}>
                <NativeSelect {...control("setsStatus")} name="setsStatus" defaultValue={item?.setsStatus ?? ""}>
                  <option value="">{t.noStatus}</option>
                  {TEMPLATE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {statusDisplay(s, "internal", locale).label}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox id="shared" checked={shared} onCheckedChange={(v) => setShared(v === true)} />
              <FieldLabel htmlFor="shared">{t.shared}</FieldLabel>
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
