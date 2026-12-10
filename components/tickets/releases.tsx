"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Rocket, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import { TicketNoForm, useRawSend } from "@/components/tickets/issues";
import type { Release, ReleaseTarget } from "@/lib/releases";
import type { Option, TicketDetail } from "@/lib/tickets";

const releasePath = (id: string, rest = "") => `/releases/${encodeURIComponent(id)}${rest}`;

/** Buat atau ubah rilis. Produk hanya dipilih saat membuat; versi dan status terkunci setelah terpasang. */
export function ReleaseDialog({ products, item }: { products?: { id: string; name: string }[]; item?: Release }) {
  const { d } = useI18n();
  const x = d.release;
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const locked = !!item && item.deployCount > 0;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const body = {
      productId: item?.productId ?? text("productId"),
      version: locked ? item.version : text("version"),
      status: locked ? item.status : text("status"),
      notesId: text("notesId"),
      notesEn: text("notesEn"),
    };
    const res = item ? await submit(releasePath(item.id), body, "PUT") : await submit<{ id: string }>("/releases", body);
    if (!res) return;
    setOpen(false);
    const newId = (res.data as { id?: string } | undefined)?.id;
    if (!item && newId) router.push(`/internal/rilis/${newId}`);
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
        {item ? (
          <Button size="sm">
            <Pencil />
            {x.edit}
          </Button>
        ) : (
          <Button variant="primary">
            <Plus />
            {x.create}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{item ? x.edit : x.create}</DialogTitle>
            <DialogDescription>{locked ? x.lockedHint : x.notesHint}</DialogDescription>
            <FormMessage text={message} />
            {!item && (
              <Field label={x.product} htmlFor="productId" error={fields.productId}>
                <NativeSelect name="productId" defaultValue="" {...control("productId")}>
                  <option value="" disabled>
                    {d.ann.choose}
                  </option>
                  {(products ?? []).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={x.version} htmlFor="version" help={x.versionHint} error={fields.version}>
                <Input name="version" className="font-mono" defaultValue={item?.version} maxLength={40} disabled={locked} {...control("version")} />
              </Field>
              <Field label={x.statusLabel} htmlFor="status" error={fields.status}>
                <NativeSelect name="status" defaultValue={item?.status ?? "planned"} disabled={locked} {...control("status")}>
                  {(["planned", "staging", "released"] as const).map((s) => (
                    <option key={s} value={s}>
                      {x.status[s]}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            </div>
            <Field label={x.notesId} htmlFor="notesId" error={fields.notesId} optional>
              <Textarea name="notesId" rows={4} defaultValue={item?.notesId ?? ""} {...control("notesId")} />
            </Field>
            <Field label={x.notesEn} htmlFor="notesEn" error={fields.notesEn} optional>
              <Textarea name="notesEn" rows={4} defaultValue={item?.notesEn ?? ""} {...control("notesEn")} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" variant="primary" disabled={pending}>
              {d.common.save}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Ubah dan hapus rilis. */
export function ReleaseActions({ release }: { release: Release }) {
  const { d } = useI18n();
  const x = d.release;
  const router = useRouter();
  const { submit, pending, message, fields } = useSubmit();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ReleaseDialog item={release} />
      {release.deployCount === 0 && (
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={async () => {
            if (!window.confirm(x.removeConfirm)) return;
            if (await submit(releasePath(release.id), {}, "DELETE")) router.push("/internal/rilis");
          }}
        >
          <Trash2 />
          {x.remove}
        </Button>
      )}
      <FormMessage text={message || fields.release || ""} />
    </div>
  );
}

export function AddReleaseTicket({ releaseId }: { releaseId: string }) {
  const { d } = useI18n();
  const { send } = useRawSend();
  return (
    <TicketNoForm
      label={d.release.addTicket}
      hint={d.release.addHint}
      button={d.release.add}
      onSend={(no) => send(releasePath(releaseId, "/tickets"), { ticketNo: no.toUpperCase() })}
    />
  );
}

export function RemoveReleaseTicket({ releaseId, ticketNo }: { releaseId: string; ticketNo: string }) {
  const { d } = useI18n();
  const { submit, pending } = useSubmit();
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={`${d.release.removeTicket} ${ticketNo}`}
      disabled={pending}
      onClick={() => submit(releasePath(releaseId, `/tickets/${encodeURIComponent(ticketNo)}`), {}, "DELETE")}
    >
      <X />
    </Button>
  );
}

/** Tandai rilis terpasang di production satu PT (konfirmasi dulu karena tidak bisa dibatalkan). */
export function DeployButton({ releaseId, target }: { releaseId: string; target: ReleaseTarget }) {
  const { d } = useI18n();
  const x = d.release;
  const { submit, pending, message, fields } = useSubmit();
  const [done, setDone] = React.useState<number | null>(null);
  return (
    <span className="flex flex-col items-end gap-1">
      <Button
        size="sm"
        disabled={pending}
        onClick={async () => {
          if (!window.confirm(x.deployConfirm(target.orgName, target.ticketCount))) return;
          const res = await submit<{ tickets: number }>(releasePath(releaseId, "/deploy"), { clientProductId: target.clientProductId });
          if (res) setDone(res.data?.tickets ?? 0);
        }}
      >
        <Rocket />
        {x.deploy}
      </Button>
      {done !== null && (
        <span role="status" className="text-xs text-fg-2">
          {x.deployed(done)}
        </span>
      )}
      {(message || fields.clientProductId) && <span className="text-xs text-fg">{message || fields.clientProductId}</span>}
    </span>
  );
}

/** Panel internal di detail tiket: pilih atau lepas rilis. */
export function TicketReleasePanel({ t, options }: { t: TicketDetail; options: Option[] }) {
  const { d } = useI18n();
  const x = d.release;
  const { send } = useRawSend();
  const [err, setErr] = React.useState("");
  if (!t.permissions.release) return null;
  const path = `/tickets/${encodeURIComponent(t.ticketNo)}/release`;

  async function setRelease(next: string) {
    setErr("");
    const res = await send(path, { releaseId: next }, "PUT");
    if (res) setErr(Object.values(res.fields)[0] || res.message);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-2 py-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-medium">{x.panel}</h3>
          <Link href="/internal/rilis" className="text-xs text-fg-2 hover:underline">
            {x.manage}
          </Link>
        </div>
        {t.release ? (
          <div className="flex items-center gap-2">
            {t.release.id ? (
              <Link href={`/internal/rilis/${t.release.id}`} className="min-w-0 flex-1 truncate font-mono hover:underline">
                {t.release.version}
              </Link>
            ) : (
              <span className="min-w-0 flex-1 truncate font-mono">{t.release.version}</span>
            )}
            <span className="text-xs text-fg-3">
              {t.release.deployedAt ? x.inProduction(t.release.version) : t.release.status ? x.status[t.release.status] : ""}
            </span>
            {!t.release.deployedAt && (
              <Button size="icon-sm" variant="ghost" aria-label={x.removeTicket} onClick={() => setRelease("")}>
                <X />
              </Button>
            )}
          </div>
        ) : options.length > 0 ? (
          <NativeSelect aria-label={x.panel} value="" onChange={(e) => setRelease(e.target.value)}>
            <option value="">{x.choose}</option>
            {options.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </NativeSelect>
        ) : (
          <p className="text-xs text-fg-3">{x.noneOpen}</p>
        )}
        {err && <p className="text-xs text-fg">{err}</p>}
      </CardContent>
    </Card>
  );
}
