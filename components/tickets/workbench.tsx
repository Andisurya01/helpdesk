"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Bell, BellOff, Check, Eye, KeyRound, Plus, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger, Popover, PopoverContent, PopoverTrigger } from "@/components/ui/overlay";
import { apiSend } from "@/lib/client-api";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { Time, useI18n } from "@/components/app/i18n";
import type { Label, TicketDetail } from "@/lib/tickets";

const path = (no: string, rest: string) => `/tickets/${encodeURIComponent(no)}${rest}`;

/** Menit → "1 j 30 m" / "1 h 30 m". */
export function formatMinutes(min: number, unitH: string, unitM: string) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  return [h ? `${h} ${unitH}` : "", m || !h ? `${m} ${unitM}` : ""].filter(Boolean).join(" ");
}

/** Ikuti / berhenti mengikuti tiket. */
export function WatchButton({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const { submit, pending } = useSubmit();
  if (!t.permissions.watch) return null;
  return (
    <Button
      size="sm"
      disabled={pending}
      aria-pressed={t.watching}
      onClick={() => submit(path(t.ticketNo, "/watch"), {}, t.watching ? "DELETE" : "POST")}
    >
      {t.watching ? <BellOff /> : <Bell />}
      {t.watching ? d.work.unwatch : d.work.watch}
    </Button>
  );
}

/** Panel kerja internal: label, pengikut, catat waktu. */
export function WorkPanel({ t, allLabels, meId, superAdmin }: { t: TicketDetail; allLabels: Label[]; meId: string; superAdmin: boolean }) {
  const { d } = useI18n();
  const w = d.work;
  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-4 text-sm">
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">{w.labels}</h3>
            {t.permissions.labels && <LabelPicker t={t} all={allLabels} />}
          </div>
          {t.labels && t.labels.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {t.labels.map((l) => (
                <LabelChip key={l.id} label={l} />
              ))}
            </div>
          ) : (
            <p className="text-xs text-fg-3">{w.noLabels}</p>
          )}
        </section>

        <section className="flex flex-col gap-2 border-t border-line pt-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-medium">{w.watchers}</h3>
            <WatchButton t={t} />
          </div>
          <p className="text-xs text-fg-2">{t.watchers && t.watchers.length > 0 ? t.watchers.map((p) => p.name).join(", ") : w.noWatchers}</p>
        </section>

        {t.permissions.timeLog && <TimeLogs t={t} meId={meId} superAdmin={superAdmin} />}
      </CardContent>
    </Card>
  );
}

export function LabelChip({ label }: { label: Label }) {
  return (
    <Badge variant="outline" className="gap-1.5">
      <span aria-hidden className="size-2 rounded-full border border-line-strong" style={label.color ? { background: label.color, borderColor: label.color } : undefined} />
      {label.name}
    </Badge>
  );
}

function LabelPicker({ t, all }: { t: TicketDetail; all: Label[] }) {
  const { d } = useI18n();
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const current = React.useMemo(() => new Set((t.labels ?? []).map((l) => l.id)), [t.labels]);
  const [picked, setPicked] = React.useState<Set<string>>(current);
  const [pending, setPending] = React.useState(false);

  async function save() {
    setPending(true);
    const res = await apiSend(path(t.ticketNo, "/labels"), { labelIds: [...picked] }, "PUT");
    setPending(false);
    if (res.ok) {
      setOpen(false);
      router.refresh();
    }
  }

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) setPicked(new Set(current));
      }}
    >
      <PopoverTrigger asChild>
        <Button size="sm" variant="ghost">
          <Tag />
          {d.work.editLabels}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-60 flex-col gap-2 p-3">
        {all.length === 0 ? (
          <p className="text-xs text-fg-2">{d.work.noLabelsDefined}</p>
        ) : (
          <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
            {all.map((l) => (
              <li key={l.id}>
                <label className="flex cursor-pointer items-center gap-2 rounded-sm px-1 py-1 text-sm hover:bg-hover">
                  <Checkbox
                    checked={picked.has(l.id)}
                    onCheckedChange={(v) => {
                      const next = new Set(picked);
                      if (v === true) next.add(l.id);
                      else next.delete(l.id);
                      setPicked(next);
                    }}
                  />
                  <LabelChip label={l} />
                </label>
              </li>
            ))}
          </ul>
        )}
        <Button size="sm" variant="primary" disabled={pending || all.length === 0} onClick={save}>
          {pending ? d.common.saving : d.common.save}
        </Button>
      </PopoverContent>
    </Popover>
  );
}

function today() {
  const t = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`;
}

function TimeLogs({ t, meId, superAdmin }: { t: TicketDetail; meId: string; superAdmin: boolean }) {
  const { d, fmt } = useI18n();
  const w = d.work;
  const [adding, setAdding] = React.useState(false);
  const { submit, pending, fields, message, control } = useSubmit();
  const del = useSubmit();
  const logs = t.timeLogs ?? [];

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const hours = Number(String(f.get("hours") ?? "0").replace(",", ".")) || 0;
    const minutes = Number(f.get("mins") ?? 0) || 0;
    const ok = await submit(path(t.ticketNo, "/time"), {
      workDate: String(f.get("workDate") ?? ""),
      minutes: Math.round(hours * 60) + minutes,
      note: String(f.get("note") ?? ""),
    });
    if (ok) setAdding(false);
  }

  return (
    <section className="flex flex-col gap-2 border-t border-line pt-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-medium">
          {w.time}
          {(t.totalMinutes ?? 0) > 0 && <span className="ml-2 font-mono text-fg-2 tabular">{formatMinutes(t.totalMinutes ?? 0, w.h, w.m)}</span>}
        </h3>
        {!adding && (
          <Button size="sm" variant="ghost" onClick={() => setAdding(true)}>
            <Plus />
            {w.logTime}
          </Button>
        )}
      </div>
      {adding && (
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2 rounded-md border border-line p-2">
          <FormMessage text={message} />
          <div className="grid grid-cols-[1fr_auto_auto] items-end gap-2">
            <Field label={w.date} htmlFor="workDate" error={fields.workDate}>
              <Input {...control("workDate")} name="workDate" type="date" defaultValue={today()} max={today()} />
            </Field>
            <Field label={w.h} htmlFor="hours">
              <Input id="hours" name="hours" inputMode="decimal" className="w-14" defaultValue="0" />
            </Field>
            <Field label={w.m} htmlFor="minutes">
              <Input {...control("minutes")} name="mins" inputMode="numeric" className="w-14" defaultValue="30" />
            </Field>
          </div>
          {fields.minutes && <p className="text-xs">{fields.minutes}</p>}
          <Textarea name="note" rows={2} placeholder={w.notePlaceholder} aria-label={w.note} aria-invalid={!!fields.note || undefined} />
          {fields.note && <p className="text-xs">{fields.note}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" onClick={() => setAdding(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" size="sm" variant="primary" disabled={pending}>
              {pending ? d.common.saving : d.common.save}
            </Button>
          </div>
        </form>
      )}
      {logs.length === 0 && !adding ? (
        <p className="text-xs text-fg-3">{w.noTime}</p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {logs.map((l) => (
            <li key={l.id} className="flex items-start gap-2 text-xs">
              <span className="w-16 shrink-0 font-mono tabular">{formatMinutes(l.minutes, w.h, w.m)}</span>
              <span className="min-w-0 flex-1">
                <span className="text-fg-2">
                  {fmt.shortDate(l.workDate + "T00:00:00")} · {l.userName}
                </span>
                {l.note && <span className="block break-words">{l.note}</span>}
              </span>
              {(l.userId === meId || superAdmin) && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="-my-1 size-7 p-0"
                  aria-label={w.deleteTime}
                  disabled={del.pending}
                  onClick={() => del.submit(path(t.ticketNo, `/time/${l.id}`), {}, "DELETE")}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Kolom rahasia: daftar, tambah (tiket terbuka), buka (assignee/Super Admin). */
export function SecretsPanel({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const s = d.secret;
  if (t.secrets.length === 0 && !t.permissions.addSecret) return null;
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 py-4 text-sm">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 font-medium">
            <KeyRound className="size-4" />
            {s.title}
          </h3>
          {t.permissions.addSecret && <AddSecretDialog ticketNo={t.ticketNo} />}
        </div>
        {t.secrets.length === 0 ? (
          <p className="text-xs text-fg-2">{s.empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {t.secrets.map((x) => (
              <SecretRow key={x.id} ticketNo={t.ticketNo} secret={x} canReveal={t.permissions.revealSecret} />
            ))}
          </ul>
        )}
        <p className="text-xs text-fg-3">{s.policy}</p>
      </CardContent>
    </Card>
  );
}

function SecretRow({ ticketNo, secret, canReveal }: { ticketNo: string; secret: TicketDetail["secrets"][number]; canReveal: boolean }) {
  const { d } = useI18n();
  const s = d.secret;
  const [value, setValue] = React.useState<string | null>(null);
  const [error, setError] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  async function reveal() {
    setPending(true);
    setError("");
    const res = await apiSend<{ value: string }>(path(ticketNo, `/secrets/${secret.id}/reveal`), {});
    setPending(false);
    if (res.ok && res.data) setValue(res.data.value);
    else if (!res.ok) setError(res.fields.secret || res.message);
  }

  return (
    <li className="flex flex-col gap-1 rounded-md border border-line px-3 py-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium">{secret.label}</span>
        {secret.purgedAt && <Badge variant="muted">{s.purged}</Badge>}
        {!secret.purgedAt && canReveal && value === null && (
          <Button size="sm" variant="ghost" className="ml-auto" disabled={pending} onClick={reveal}>
            <Eye />
            {s.reveal}
          </Button>
        )}
      </div>
      <span className="text-xs text-fg-2">
        {secret.createdBy?.name ?? d.ticket.support} · <Time iso={secret.createdAt} />
      </span>
      {value !== null && (
        <div className="flex items-start gap-2">
          <pre className="min-w-0 flex-1 overflow-x-auto rounded-sm bg-sunken px-2 py-1.5 font-mono text-xs whitespace-pre-wrap break-all">{value}</pre>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
          >
            {copied ? <Check /> : null}
            {copied ? s.copied : s.copy}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setValue(null)}>
            {s.hide}
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-xs">
          {error}
        </p>
      )}
    </li>
  );
}

function AddSecretDialog({ ticketNo }: { ticketNo: string }) {
  const { d } = useI18n();
  const s = d.secret;
  const [open, setOpen] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          <Plus />
          {s.add}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          autoComplete="off"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const ok = await submit(path(ticketNo, "/secrets"), { label: String(f.get("label") ?? ""), value: String(f.get("value") ?? "") });
            if (ok) setOpen(false);
          }}
        >
          <DialogBody>
            <DialogTitle>{s.add}</DialogTitle>
            <DialogDescription>{s.addHint}</DialogDescription>
            <FormMessage text={message} />
            <Field label={s.label} htmlFor="label" error={fields.label}>
              <Input {...control("label")} name="label" maxLength={100} placeholder={s.labelPlaceholder} />
            </Field>
            <Field label={s.value} htmlFor="value" error={fields.value}>
              <Textarea {...control("value")} name="value" rows={3} spellCheck={false} className="font-mono" />
            </Field>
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
