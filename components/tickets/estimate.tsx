"use client";

import * as React from "react";
import { Check, Send, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, Label } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { Time, useI18n } from "@/components/app/i18n";
import { formatRupiah, quotaLevel, quotaLine } from "@/lib/contracts";
import type { Person, TicketDetail } from "@/lib/tickets";
import type { Dict } from "@/lib/i18n/dict";

const path = (no: string, rest: string) => `/tickets/${encodeURIComponent(no)}${rest}`;

function who(p: Person | null, d: Dict) {
  if (!p) return d.ticket.system;
  return p.support && !p.id ? d.ticket.support : p.name;
}

const hoursText = (n: number) => String(n).replace(".", ",");

/** Form estimasi untuk tim internal saat tiket berstatus Estimasi. */
export function EstimateForm({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const e = d.estimate;
  const { submit, pending, fields, message, control } = useSubmit();
  const quota = t.revisionMode === "quota";
  const [counts, setCounts] = React.useState(true);
  const [hours, setHours] = React.useState("");
  const c = t.contract;
  const h = Number(hours.replace(",", "."));
  const cost = c?.quotaUnit === "hour" ? h || 0 : 1;
  const over = quota && counts && c?.quotaAmount != null && (c.quotaUsed ?? 0) + cost > c.quotaAmount;

  async function onSubmit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const f = new FormData(ev.currentTarget);
    const amount = String(f.get("amount") ?? "").replace(/[^\d]/g, "");
    await submit(path(t.ticketNo, "/estimate"), {
      hours: h || 0,
      amount: amount === "" ? null : Number(amount),
      note: String(f.get("note") ?? ""),
      countsAgainstQuota: quota ? counts : false,
    });
  }

  return (
    <Card>
      <CardHeader className="py-3">
        <span className="text-sm font-medium">{e.formTitle}</span>
        <span className="text-xs text-fg-2">{e.formHint}</span>
      </CardHeader>
      <CardContent className="pb-4">
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3">
          <FormMessage text={message} />
          {c && quotaLine(c, d) && <p className="text-xs text-fg-2">{quotaLine(c, d)}</p>}
          {!c && <p className="text-xs text-fg-2">{e.noContract}</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={e.hours} htmlFor="hours" error={fields.hours}>
              <Input {...control("hours")} inputMode="decimal" value={hours} onChange={(x) => setHours(x.target.value)} />
            </Field>
            {t.revisionMode !== "quota" && t.revisionMode !== "free" && (
              <Field label={e.amount} htmlFor="amount" error={fields.amount} optional={t.revisionMode !== "paid"}>
                <Input {...control("amount")} name="amount" inputMode="numeric" />
              </Field>
            )}
          </div>
          {quota && (
            <div className="flex items-center gap-2">
              <Checkbox id="counts" checked={counts} onCheckedChange={(v) => setCounts(v === true)} />
              <Label htmlFor="counts">{e.countsAgainstQuota}</Label>
            </div>
          )}
          {over && <p className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-xs">{e.overQuotaWarn}</p>}
          <Field label={e.note} htmlFor="note" error={fields.note} optional={!over}>
            <Textarea {...control("note")} name="note" rows={3} placeholder={e.notePlaceholder} />
          </Field>
          <Button type="submit" variant="primary" disabled={pending} className="self-end">
            <Send />
            {pending ? d.ticket.sending : e.send}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/** Ringkasan estimasi dan keputusannya (internal dan klien). */
export function EstimateCard({ t }: { t: TicketDetail }) {
  const { d, locale } = useI18n();
  const e = d.estimate;
  const x = t.estimate;
  if (!x) return null;
  return (
    <Card>
      <CardHeader className="flex-row flex-wrap items-center gap-2 py-3">
        <span className="text-sm font-medium">{e.title}</span>
        {x.decision === "approved" && (
          <Badge variant="outline">
            <Check />
            {e.approved}
          </Badge>
        )}
        {x.decision === "rejected" && (
          <Badge variant="solid">
            <X />
            {e.rejected}
          </Badge>
        )}
        {!x.decision && t.status === "awaiting_approval" && <Badge>{e.waiting}</Badge>}
      </CardHeader>
      <CardContent className="flex flex-col gap-2 pb-3 text-sm">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-base tabular">{e.hoursValue(hoursText(x.hours))}</span>
          {x.amount != null && <span className="font-mono tabular">{formatRupiah(x.amount, locale)}</span>}
          {x.countsAgainstQuota && <Badge variant="subtle">{e.countsQuota}</Badge>}
          {x.overQuota && <Badge variant="outline">{e.overQuota}</Badge>}
        </div>
        {x.note && <p className="whitespace-pre-wrap break-words">{x.note}</p>}
        <p className="text-xs text-fg-3">
          <Time iso={x.estimatedAt} /> · {e.estimatedBy(who(x.estimatedBy, d))}
        </p>
        {x.decision && x.decidedAt && (
          <p className="border-t border-line pt-2 text-xs text-fg-2">
            {x.decision === "approved" ? e.approved : e.rejected} · <Time iso={x.decidedAt} /> · {e.decidedBy(who(x.decidedBy, d))}
            {x.decisionNote && <span className="mt-1 block whitespace-pre-wrap text-sm text-fg">{x.decisionNote}</span>}
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** Admin Klien: setujui atau tolak estimasi. */
export function ApprovalPanel({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const e = d.estimate;
  const approve = useSubmit();
  const c = t.contract;
  const level = c ? quotaLevel(c) : null;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-primary bg-primary p-4 text-on-primary">
      <div>
        <p className="font-medium">{e.approveTitle}</p>
        <p className="text-sm opacity-80">{e.approveHint}</p>
        {c && quotaLine(c, d) && (
          <p className="mt-1 text-sm opacity-80">
            {quotaLine(c, d)}
            {level === "low" && ` · ${d.quota.low}`}
            {level === "out" && ` · ${d.quota.out}`}
          </p>
        )}
      </div>
      {approve.message && <p role="alert" className="text-sm">{approve.message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button
          className="border-on-primary bg-on-primary text-primary hover:opacity-90"
          disabled={approve.pending}
          onClick={() => approve.submit(path(t.ticketNo, "/approval"), { decision: "approve" })}
        >
          <Check />
          {e.approve}
        </Button>
        <RejectDialog ticketNo={t.ticketNo} />
      </div>
    </div>
  );
}

function RejectDialog({ ticketNo }: { ticketNo: string }) {
  const { d } = useI18n();
  const e = d.estimate;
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
        <Button variant="ghost" className="text-on-primary hover:bg-[color-mix(in_srgb,var(--on-primary)_12%,transparent)] hover:text-on-primary">
          <X />
          {e.reject}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          noValidate
          onSubmit={async (ev) => {
            ev.preventDefault();
            const note = String(new FormData(ev.currentTarget).get("note") ?? "");
            if (await submit(path(ticketNo, "/approval"), { decision: "reject", note })) setOpen(false);
          }}
        >
          <DialogBody>
            <DialogTitle>{e.rejectTitle}</DialogTitle>
            <DialogDescription>{e.rejectHint}</DialogDescription>
            <FormMessage text={message} />
            <Field label={e.rejectNote} htmlFor="note" error={fields.note}>
              <Textarea {...control("note")} name="note" rows={4} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.ticket.sending : e.reject}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
