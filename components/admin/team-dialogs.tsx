"use client";

import * as React from "react";
import { KeyRound, Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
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
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { InviteNotice } from "@/components/admin/invite-notice";
import { useI18n } from "@/components/app/i18n";
import {
  type AccessGrant,
  type ClientProduct,
  type DeveloperOption,
  type InternalRole,
  type TeamMember,
} from "@/lib/admin";

// ---------- akun internal ----------

/** Tambah akun internal (Super Admin/Developer) atau ubah nama, email, peran, dan status. */
export function TeamMemberDialog({ member }: { member?: TeamMember }) {
  const editing = !!member;
  const [open, setOpen] = React.useState(false);
  const [role, setRole] = React.useState<InternalRole>(member?.role ?? "developer");
  const [active, setActive] = React.useState(member ? member.status !== "inactive" : true);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const { d } = useI18n();
  const x = d.internal;

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      reset();
      setRole(member?.role ?? "developer");
      setActive(member ? member.status !== "inactive" : true);
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name") ?? ""),
      email: member?.emailLocked ? member.email : String(f.get("email") ?? ""),
      role,
      status: active ? "active" : "inactive",
    };
    const ok = editing ? await submit(`/admin/team/${member.id}`, body, "PUT") : await submit("/admin/team", body);
    if (ok) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {editing ? (
          <Button size="icon-sm" variant="ghost" aria-label={d.users.edit(member.name)}>
            <Pencil />
          </Button>
        ) : (
          <Button variant="primary">
            <Plus />
            {x.addMember}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{editing ? member.name : x.addMember}</DialogTitle>
            <DialogDescription>
              {editing
                ? x.editMemberHint
                : x.addMemberHint}
            </DialogDescription>
            <FormMessage text={message} />
            <Field label={d.users.name} htmlFor="name" error={fields.name}>
              <Input {...control("name")} name="name" defaultValue={member?.name} />
            </Field>
            <Field
              label={d.users.email}
              htmlFor="email"
              error={fields.email}
              help={member?.emailLocked ? d.users.emailLocked : undefined}
            >
              <Input {...control("email")} name="email" type="email" defaultValue={member?.email} disabled={member?.emailLocked} />
            </Field>
            <Field
              label={d.users.roleField}
              htmlFor="role"
              error={fields.role}
              help={member?.isSelf ? x.ownRole : x.internalRoleHint[role]}
            >
              <NativeSelect {...control("role")} value={role} disabled={member?.isSelf} onChange={(e) => setRole(e.target.value as InternalRole)}>
                {(["super_admin", "developer"] as InternalRole[]).map((r) => (
                  <option key={r} value={r}>
                    {x.internalRole[r]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {editing && role === "super_admin" && member.role === "developer" && member.access.length > 0 && (
              <p className="text-xs text-fg-2">{x.accessRevokedOnPromote(member.access.length)}</p>
            )}
            {editing && member.status === "invited" && <InviteNotice path={`/admin/team/${member.id}/invite`} email={member.email} />}
            {editing && !member.isSelf && (
              <div className="flex flex-wrap items-center gap-2">
                <Switch id="member-active" checked={active} onCheckedChange={setActive} />
                <Label htmlFor="member-active">{d.users.accountActive}</Label>
                {!active && member.status !== "inactive" && (
                  <span className="text-xs text-fg-2">{x.memberDeactivate}</span>
                )}
              </div>
            )}
            {fields.status && <p className="text-xs">{fields.status}</p>}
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

// ---------- akses developer ----------

/** Beri developer akses ke seluruh PT atau satu Produk Klien di PT ini. */
export function GrantAccessDialog({
  orgId,
  developers,
  products,
}: {
  orgId: string;
  developers: DeveloperOption[];
  products: ClientProduct[];
}) {
  const [open, setOpen] = React.useState(false);
  const [scope, setScope] = React.useState<"organization" | "product">("organization");
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const { d } = useI18n();
  const x = d.internal;
  const activeProducts = products.filter((p) => p.status === "active");

  function onOpenChange(o: boolean) {
    setOpen(o);
    if (o) {
      reset();
      setScope("organization");
    }
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      userId: String(f.get("userId") ?? ""),
      organizationId: scope === "organization" ? orgId : "",
      clientProductId: scope === "product" ? String(f.get("clientProductId") ?? "") : "",
    };
    if (await submit("/admin/access", body)) setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm" disabled={developers.length === 0} title={developers.length === 0 ? x.noDeveloperAccounts : undefined}>
          <KeyRound />
          {x.grantAccess}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{x.grantAccessTitle}</DialogTitle>
            <DialogDescription>{x.grantAccessHint}</DialogDescription>
            <FormMessage text={message} />
            <Field label={x.developer} htmlFor="userId" error={fields.userId}>
              <NativeSelect {...control("userId")} name="userId" defaultValue="">
                <option value="">{x.chooseDeveloper}</option>
                {developers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} · {d.email}
                    {d.status === "invited" ? " (belum pernah masuk)" : ""}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <div className="flex flex-col gap-1.5">
              <span className="text-sm font-medium">{x.scope}</span>
              <Segmented
                aria-label={x.scopeLabel}
                value={scope}
                onValueChange={setScope}
                options={[
                  { value: "organization", label: x.wholeOrg },
                  { value: "product", label: x.oneProduct },
                ]}
              />
              <p className="text-xs text-fg-3">
                {scope === "organization"
                  ? x.scopeOrgHint
                  : x.scopeProductHint}
              </p>
            </div>
            {scope === "product" && (
              <Field label={d.ticket.product} htmlFor="clientProductId" error={fields.scope}>
                <NativeSelect {...control("clientProductId")} name="clientProductId" defaultValue="">
                  <option value="">{d.ticket.chooseProduct}</option>
                  {activeProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.productName}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            {scope === "organization" && fields.scope && <p className="text-xs">{fields.scope}</p>}
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : x.grantAccess}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Cabut satu akses, dengan konfirmasi. Tiket terbuka yang tak lagi terlihat developer itu dilepas di server. */
export function RevokeAccessButton({ grant }: { grant: AccessGrant }) {
  const [open, setOpen] = React.useState(false);
  const { submit, pending, message, reset } = useSubmit();
  const { d } = useI18n();
  const x = d.internal;
  const target = grant.scope === "organization" ? x.revokeTarget(grant.orgCode) : `${grant.productName} (${grant.orgCode})`;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="icon-sm" variant="ghost" aria-label={x.revokeAria(grant.userName, target)}>
          <X />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogBody>
          <DialogTitle>{x.revokeTitle}</DialogTitle>
          <DialogDescription>
            {x.revokeText(grant.userName, target)}
          </DialogDescription>
          <FormMessage text={message} />
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            {d.common.cancel}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={pending}
            onClick={async () => {
              if (await submit(`/admin/access/${grant.id}`, null, "DELETE")) setOpen(false);
            }}
          >
            {pending ? x.revoking : x.revoke}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
