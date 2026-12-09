"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox, Switch } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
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
import { InviteNotice } from "@/components/admin/invite-notice";
import { useI18n } from "@/components/app/i18n";
import {
  type ClientProduct,
  type ClientRole,
  type OrgDetail,
  type OrgUser,
} from "@/lib/admin";

export function FormMessage({ text }: { text: string }) {
  return text ? (
    <p role="alert" className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm">
      {text}
    </p>
  ) : null;
}

// ---------- Produk Klien ----------

/** Pasang produk ke PT (baru) atau ubah URL/versi/status Produk Klien yang sudah ada. */
export function ClientProductDialog({
  orgId,
  available,
  cp,
}: {
  orgId: string;
  available?: OrgDetail["availableProducts"];
  cp?: ClientProduct;
}) {
  const { d } = useI18n();
  const x = d.internal;
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(cp ? cp.status === "active" : true);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const editing = !!cp;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      productId: text("productId"),
      productionUrl: text("productionUrl"),
      stagingUrl: text("stagingUrl"),
      installedVersion: text("installedVersion"),
      goLiveDate: text("goLiveDate"),
      status: active ? "active" : "inactive",
    };
    const ok = editing
      ? await submit(`/admin/client-products/${cp.id}`, body, "PUT")
      : await submit(`/admin/organizations/${orgId}/products`, body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        {editing ? (
          <Button size="icon-sm" variant="ghost" aria-label={d.users.edit(cp.productName)}>
            <Pencil />
          </Button>
        ) : (
          <Button size="sm" disabled={!available?.length}>
            <Plus />
            {x.installProduct}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{editing ? cp.productName : x.installProduct}</DialogTitle>
            <DialogDescription>{x.installProductHint}</DialogDescription>
            <FormMessage text={message} />
            {!editing && (
              <Field label={d.ticket.product} htmlFor="productId" error={fields.productId}>
                <NativeSelect {...control("productId")} name="productId" defaultValue="">
                  <option value="">{d.ticket.chooseProduct}</option>
                  {available?.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {x.productKind[p.kind]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field label={x.productionUrl} htmlFor="productionUrl" optional error={fields.productionUrl}>
              <Input {...control("productionUrl")} name="productionUrl" type="url" defaultValue={cp?.productionUrl ?? ""} placeholder="https://" />
            </Field>
            <Field label={x.stagingUrl} htmlFor="stagingUrl" optional error={fields.stagingUrl}>
              <Input {...control("stagingUrl")} name="stagingUrl" type="url" defaultValue={cp?.stagingUrl ?? ""} placeholder="https://" />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={x.installedVersion} htmlFor="installedVersion" optional error={fields.installedVersion}>
                <Input {...control("installedVersion")} name="installedVersion" defaultValue={cp?.installedVersion ?? ""} placeholder="1.0.0" />
              </Field>
              <Field label={x.goLive} htmlFor="goLiveDate" optional error={fields.goLiveDate}>
                <Input {...control("goLiveDate")} name="goLiveDate" type="date" defaultValue={cp?.goLiveDate ?? ""} />
              </Field>
            </div>
            {editing && (
              <div className="flex items-center gap-2">
                <Switch id="cp-active" checked={active} onCheckedChange={setActive} />
                <Label htmlFor="cp-active">{x.cpActive}</Label>
              </div>
            )}
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : editing ? d.common.save : x.install}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ---------- akun klien ----------

type ProductChoice = Pick<ClientProduct, "id" | "productName" | "status">;

/**
 * Tambah atau ubah akun klien di satu PT.
 * Tanpa orgId = dipakai Admin Klien di portal (/org/users, PT diambil server dari sesi).
 */
export function UserDialog({ orgId, user, products }: { orgId?: string; user?: OrgUser; products: ProductChoice[] }) {
  const { d } = useI18n();
  const editing = !!user;
  const [open, setOpen] = React.useState(false);
  const [role, setRole] = React.useState<ClientRole>(user?.role ?? "member");
  const [productIds, setProductIds] = React.useState<string[]>(user?.productIds ?? []);
  const [active, setActive] = React.useState(user ? user.status !== "inactive" : true);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const activeProducts = products.filter((p) => p.status === "active" || productIds.includes(p.id));

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      reset();
      setRole(user?.role ?? "member");
      setProductIds(user?.productIds ?? []);
      setActive(user ? user.status !== "inactive" : true);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name") ?? "").trim(),
      email: String(f.get("email") ?? user?.email ?? "").trim(),
      role,
      productIds: role === "admin" ? [] : productIds,
      status: active ? "active" : "inactive",
    };
    const base = orgId ? null : "/org/users";
    const ok = editing
      ? await submit(base ? `${base}/${user.id}` : `/admin/users/${user.id}`, body, "PUT")
      : await submit(base ?? `/admin/organizations/${orgId}/users`, body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {editing ? (
          <Button size="icon-sm" variant="ghost" aria-label={d.users.edit(user.name)}>
            <Pencil />
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {d.users.add}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{editing ? user.name : d.users.add}</DialogTitle>
            <DialogDescription>
              {editing ? d.users.editHint : d.users.addHint}
            </DialogDescription>
            <FormMessage text={message} />
            <Field label={d.users.name} htmlFor="name" error={fields.name}>
              <Input {...control("name")} name="name" defaultValue={user?.name} />
            </Field>
            <Field
              label={d.users.email}
              htmlFor="email"
              error={fields.email}
              help={user?.emailLocked ? d.users.emailLocked : undefined}
            >
              <Input {...control("email")} name="email" type="email" defaultValue={user?.email} disabled={user?.emailLocked} />
            </Field>
            <Field label={d.users.roleField} htmlFor="role" error={fields.role} help={d.users.roleHint[role]}>
              <NativeSelect {...control("role")} value={role} onChange={(e) => setRole(e.target.value as ClientRole)}>
                {(["admin", "member", "viewer"] as ClientRole[]).map((r) => (
                  <option key={r} value={r}>
                    {d.users.role[r]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {role !== "admin" && (
              <fieldset className="flex flex-col gap-2">
                <legend id="productIds" tabIndex={-1} className="mb-1 text-sm font-medium">
                  {d.users.productAccess}
                </legend>
                {activeProducts.length === 0 ? (
                  <p className="text-sm text-fg-3">
                    {orgId ? d.users.orgNoProducts : d.users.myOrgNoProducts}
                  </p>
                ) : (
                  activeProducts.map((p) => (
                    <div key={p.id} className="flex items-center gap-2">
                      <Checkbox
                        id={`p-${p.id}`}
                        checked={productIds.includes(p.id)}
                        onCheckedChange={(c) => setProductIds((ids) => (c ? [...ids, p.id] : ids.filter((x) => x !== p.id)))}
                      />
                      <Label htmlFor={`p-${p.id}`} className="font-normal">
                        {p.productName}
                      </Label>
                    </div>
                  ))
                )}
                {fields.productIds && <p className="text-xs">{fields.productIds}</p>}
              </fieldset>
            )}
            {editing && user.status === "invited" && (
              <InviteNotice path={orgId ? `/admin/users/${user.id}/invite` : `/org/users/${user.id}/invite`} email={user.email} />
            )}
            {editing && (
              <div className="flex items-center gap-2">
                <Switch id="user-active" checked={active} onCheckedChange={setActive} />
                <Label htmlFor="user-active">{d.users.accountActive}</Label>
                {!active && user.status !== "inactive" && <span className="text-xs text-fg-2">{d.users.sessionsRevoked}</span>}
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
