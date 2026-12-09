"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Segmented } from "@/components/ui/tabs";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import type { OrgSummary, Product, ProductKind } from "@/lib/admin";
import { useI18n } from "@/components/app/i18n";

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/** Buat produk baru, atau ubah nama/slug/deskripsi/arsip produk yang ada. Jenis dan pemilik tetap setelah dibuat. */
export function ProductDialog({ product, orgs }: { product?: Product; orgs: OrgSummary[] }) {
  const editing = !!product;
  const [open, setOpen] = React.useState(false);
  const [kind, setKind] = React.useState<ProductKind>(product?.kind ?? "own");
  const [name, setName] = React.useState(product?.name ?? "");
  const [slug, setSlug] = React.useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = React.useState(editing);
  const [archived, setArchived] = React.useState(product?.archived ?? false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const { d } = useI18n();
  const x = d.internal;

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      reset();
      setKind(product?.kind ?? "own");
      setName(product?.name ?? "");
      setSlug(product?.slug ?? "");
      setSlugTouched(editing);
      setArchived(product?.archived ?? false);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name,
      slug: slugTouched ? slug : slugify(name),
      kind,
      ownerOrganizationId: String(f.get("ownerOrganizationId") ?? ""),
      description: String(f.get("description") ?? "").trim(),
      archived,
    };
    const ok = editing ? await submit(`/admin/products/${product.id}`, body, "PUT") : await submit("/admin/products", body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {editing ? (
          <Button size="icon-sm" variant="ghost" aria-label={d.users.edit(product.name)}>
            <Pencil />
          </Button>
        ) : (
          <Button variant="primary">
            <Plus />
            {x.addProduct}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{editing ? product.name : x.addProduct}</DialogTitle>
            <DialogDescription>
              {editing ? x.editProductHint : x.addProductHint}
            </DialogDescription>
            {message && (
              <p role="alert" className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm">
                {message}
              </p>
            )}
            {!editing && (
              <div className="flex flex-col gap-1.5">
                <span className="text-sm font-medium">{x.kind}</span>
                <Segmented
                  aria-label={x.kindLabel}
                  value={kind}
                  onValueChange={setKind}
                  options={[
                    { value: "own", label: x.kindOwn },
                    { value: "custom", label: x.kindCustom },
                  ]}
                />
                <p className="text-xs text-fg-3">
                  {kind === "own" ? x.kindOwnHint : x.kindCustomHint}
                </p>
              </div>
            )}
            {!editing && kind === "custom" && (
              <Field label={x.ownerOrg} htmlFor="ownerOrganizationId" error={fields.ownerOrganizationId}>
                <NativeSelect {...control("ownerOrganizationId")} name="ownerOrganizationId" defaultValue="">
                  <option value="">{x.chooseOrg}</option>
                  {orgs.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.code} · {o.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field label={x.productName} htmlFor="name" error={fields.name}>
              <Input {...control("name")} value={name} onChange={(e) => setName(e.target.value)} placeholder={x.productPlaceholder} />
            </Field>
            <Field label="Slug" htmlFor="slug" error={fields.slug} help={x.slugHelp}>
              <Input
                {...control("slug")}
                value={slugTouched ? slug : slugify(name)}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className="font-mono"
              />
            </Field>
            <Field label={x.description} htmlFor="description" optional error={fields.description}>
              <Textarea {...control("description")} name="description" rows={3} defaultValue={product?.description ?? ""} />
            </Field>
            {editing && (
              <div className="flex items-center gap-2">
                <Switch id="archived" checked={archived} onCheckedChange={setArchived} />
                <Label htmlFor="archived">{x.archive}</Label>
                <span className="text-xs text-fg-3">{x.archiveHint}</span>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : editing ? d.common.save : d.users.addButton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
