"use client";

import * as React from "react";
import { Pencil, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Label } from "@/components/ui/field";
import { Input, NativeSelect } from "@/components/ui/input";
import { Switch } from "@/components/ui/checkbox";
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
import { useI18n } from "@/components/app/i18n";
import { TIMEZONES } from "@/lib/i18n/format";
import { PRIORITY_LABEL, type Priority } from "@/lib/ticket-status";
import { SLA_PRIORITIES, type BusinessHour, type Holiday, type SLAPolicy, type SLASettings } from "@/lib/sla";

// ---------- Jam kerja ----------

type DayRow = { on: boolean; opensAt: string; closesAt: string };

export function CalendarForm({ calendar, timezones }: { calendar: SLASettings["calendar"]; timezones: string[] }) {
  const { d, locale } = useI18n();
  const s = d.sla;
  const { submit, pending, fields, message, control } = useSubmit();
  const [saved, setSaved] = React.useState(false);
  const [tz, setTz] = React.useState(calendar.timezone);
  const [days, setDays] = React.useState<DayRow[]>(() =>
    [1, 2, 3, 4, 5, 6, 7].map((wd) => {
      const h = calendar.hours.find((x) => x.weekday === wd);
      return h ? { on: true, opensAt: h.opensAt, closesAt: h.closesAt } : { on: false, opensAt: "08:00", closesAt: "17:00" };
    }),
  );
  const set = (i: number, patch: Partial<DayRow>) => {
    setSaved(false);
    setDays((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  };
  const tzLabel = (z: string) => TIMEZONES.find((t) => t.value === z)?.[locale] ?? z;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const hours: BusinessHour[] = days.flatMap((r, i) => (r.on ? [{ weekday: i + 1, opensAt: r.opensAt, closesAt: r.closesAt }] : []));
    if (await submit("/admin/sla/calendar", { timezone: tz, hours }, "PUT")) setSaved(true);
  }

  return (
    <Card className="flex flex-col gap-4 p-4">
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <FormMessage text={message} />
        <Field label={s.timezone} htmlFor="timezone" error={fields.timezone} className="sm:max-w-xs">
          <NativeSelect
            {...control("timezone")}
            value={tz}
            onChange={(e) => {
              setTz(e.target.value);
              setSaved(false);
            }}
          >
            {timezones.map((z) => (
              <option key={z} value={z}>
                {tzLabel(z)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="flex flex-col divide-y divide-line rounded-md border border-line" id="hours" tabIndex={-1}>
          {days.map((r, i) => {
            const key = `hours.${i + 1}`;
            const day = s.weekdays[i];
            return (
              <div key={day} className="flex flex-col gap-1 px-3 py-2">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <div className="flex w-32 items-center gap-2">
                    <Switch id={`day-${i + 1}`} checked={r.on} onCheckedChange={(on) => set(i, { on })} aria-label={s.dayAria(day)} />
                    <Label htmlFor={`day-${i + 1}`} className="font-normal">
                      {day}
                    </Label>
                  </div>
                  {r.on ? (
                    <div className="grid w-full grid-cols-[1fr_auto_1fr] items-center gap-2 text-sm sm:flex sm:w-auto">
                      <Input
                        type="time"
                        aria-label={`${day} · ${s.opens}`}
                        aria-invalid={fields[key] ? true : undefined}
                        className="w-full sm:w-36"
                        value={r.opensAt}
                        onChange={(e) => set(i, { opensAt: e.target.value })}
                        required
                      />
                      <span className="text-fg-3">–</span>
                      <Input
                        type="time"
                        aria-label={`${day} · ${s.closes}`}
                        aria-invalid={fields[key] ? true : undefined}
                        className="w-full sm:w-36"
                        value={r.closesAt}
                        onChange={(e) => set(i, { closesAt: e.target.value })}
                        required
                      />
                    </div>
                  ) : (
                    <span className="text-sm text-fg-3">{s.closed}</span>
                  )}
                </div>
                {fields[key] && <p className="text-xs">{fields[key]}</p>}
              </div>
            );
          })}
        </div>
        {fields.hours && <p className="text-xs">{fields.hours}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" disabled={pending}>
            {pending ? d.common.saving : d.common.save}
          </Button>
          {saved && <span className="text-sm text-fg-2">{d.common.saved}</span>}
        </div>
      </form>
    </Card>
  );
}

// ---------- Hari libur ----------

export function HolidayDialog({ year }: { year: number }) {
  const { d } = useI18n();
  const s = d.sla;
  const [open, setOpen] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const formRef = React.useRef<HTMLFormElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const ok = await submit("/admin/sla/holidays", { date: f.get("date"), name: f.get("name") });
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
        <Button size="sm">
          <Plus />
          {s.addHoliday}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form ref={formRef} onSubmit={onSubmit}>
          <DialogBody>
            <DialogTitle>{s.addHoliday}</DialogTitle>
            <DialogDescription>{s.addHolidayHint}</DialogDescription>
            <FormMessage text={message} />
            <Field label={s.date} htmlFor="date" error={fields.date}>
              <Input {...control("date")} name="date" type="date" defaultValue={`${year}-01-01`} required />
            </Field>
            <Field label={s.holidayName} htmlFor="name" error={fields.name}>
              <Input {...control("name")} name="name" placeholder={s.holidayPlaceholder} maxLength={100} required />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : d.users.addButton}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function RemoveHolidayButton({ holiday }: { holiday: Holiday }) {
  const { d } = useI18n();
  const { submit, pending } = useSubmit();
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      disabled={pending}
      aria-label={d.sla.removeHoliday(holiday.name)}
      onClick={() => submit(`/admin/sla/holidays/${holiday.id}`, null, "DELETE")}
    >
      <X />
    </Button>
  );
}

// ---------- Paket SLA ----------

type Unit = "min" | "hour";
type TargetRow = { fr: string; frUnit: Unit; res: string; resUnit: Unit; atc: boolean };

function split(min: number): [string, Unit] {
  return min % 60 === 0 ? [String(min / 60), "hour"] : [String(min), "min"];
}

function toMinutes(v: string, u: Unit) {
  const n = Number(v.replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  return Math.round(u === "hour" ? n * 60 : n);
}

// Contoh angka awal untuk paket baru; Super Admin menyesuaikan sebelum menyimpan.
const STARTER: Record<Priority, [number, number, boolean]> = {
  urgent: [60, 240, true],
  high: [120, 960, false],
  medium: [240, 1920, false],
  low: [480, 3840, false],
};

export function SLAPolicyDialog({ policy }: { policy?: SLAPolicy }) {
  const { d, locale } = useI18n();
  const s = d.sla;
  const editing = !!policy;
  const [open, setOpen] = React.useState(false);
  const [confirming, setConfirming] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const initial = React.useCallback(
    () =>
      Object.fromEntries(
        SLA_PRIORITIES.map((p) => {
          const t = policy?.targets.find((x) => x.priority === p);
          const [fr, res, atc] = t ? [t.firstResponseMinutes, t.resolutionMinutes, t.aroundTheClock] : STARTER[p];
          const [frV, frU] = split(fr);
          const [resV, resU] = split(res);
          return [p, { fr: frV, frUnit: frU, res: resV, resUnit: resU, atc }];
        }),
      ) as Record<Priority, TargetRow>,
    [policy],
  );
  const [rows, setRows] = React.useState(initial);
  const set = (p: Priority, patch: Partial<TargetRow>) => setRows((prev) => ({ ...prev, [p]: { ...prev[p], ...patch } }));

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const name = new FormData(e.currentTarget).get("name");
    const targets = SLA_PRIORITIES.map((p) => ({
      priority: p,
      firstResponseMinutes: toMinutes(rows[p].fr, rows[p].frUnit),
      resolutionMinutes: toMinutes(rows[p].res, rows[p].resUnit),
      aroundTheClock: p === "urgent" && rows[p].atc,
    }));
    const ok = editing
      ? await submit(`/admin/sla/policies/${policy.id}`, { name, targets }, "PUT")
      : await submit("/admin/sla/policies", { name, targets });
    if (ok) setOpen(false);
  }

  async function onDelete() {
    if (!policy) return;
    if (!confirming) return setConfirming(true);
    if (await submit(`/admin/sla/policies/${policy.id}`, null, "DELETE")) setOpen(false);
  }

  const amount = (p: Priority, which: "fr" | "res") => {
    const r = rows[p];
    const label = `${PRIORITY_LABEL[p][locale]} · ${which === "fr" ? s.firstResponse : s.resolution}`;
    return (
      <div className="flex items-center gap-1.5">
        <Input
          aria-label={label}
          inputMode="decimal"
          className="w-20"
          value={which === "fr" ? r.fr : r.res}
          onChange={(e) => set(p, which === "fr" ? { fr: e.target.value } : { res: e.target.value })}
          aria-invalid={fields[`targets.${p}`] ? true : undefined}
          required
        />
        <NativeSelect
          aria-label={`${label} · ${s.hoursUnit}/${s.minutesUnit}`}
          className="w-24"
          value={which === "fr" ? r.frUnit : r.resUnit}
          onChange={(e) => set(p, which === "fr" ? { frUnit: e.target.value as Unit } : { resUnit: e.target.value as Unit })}
        >
          <option value="hour">{s.hoursUnit}</option>
          <option value="min">{s.minutesUnit}</option>
        </NativeSelect>
      </div>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setRows(initial());
          setConfirming(false);
        }
      }}
    >
      <DialogTrigger asChild>
        {editing ? (
          <Button size="icon-sm" variant="ghost" aria-label={d.users.edit(policy.name)}>
            <Pencil />
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {s.addPolicy}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <form onSubmit={onSubmit}>
          <DialogBody>
            <DialogTitle>{editing ? policy.name : s.addPolicy}</DialogTitle>
            <DialogDescription>{s.policyHint}</DialogDescription>
            <FormMessage text={message || fields.policy || ""} />
            <Field label={s.policyName} htmlFor="name" error={fields.name}>
              <Input {...control("name")} name="name" defaultValue={policy?.name} placeholder={s.policyPlaceholder} maxLength={100} required />
            </Field>
            <div className="flex flex-col gap-3" id="targets" tabIndex={-1}>
              {SLA_PRIORITIES.map((p) => (
                <div key={p} className="flex flex-col gap-2 rounded-md border border-line p-3">
                  <span className="text-sm font-medium">{PRIORITY_LABEL[p][locale]}</span>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-fg-2">{s.firstResponse}</span>
                      {amount(p, "fr")}
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-xs text-fg-2">{s.resolution}</span>
                      {amount(p, "res")}
                    </div>
                  </div>
                  {p === "urgent" && (
                    <div className="flex items-start gap-2">
                      <Switch id="atc" checked={rows.urgent.atc} onCheckedChange={(atc) => set("urgent", { atc })} />
                      <div className="flex flex-col">
                        <Label htmlFor="atc">{s.aroundTheClock}</Label>
                        <span className="text-xs text-fg-3">{s.aroundTheClockHint}</span>
                      </div>
                    </div>
                  )}
                  {fields[`targets.${p}`] && <p className="text-xs">{fields[`targets.${p}`]}</p>}
                </div>
              ))}
              {fields.targets && <p className="text-xs">{fields.targets}</p>}
            </div>
          </DialogBody>
          <DialogFooter>
            {editing && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto"
                disabled={pending || policy.contractCount > 0}
                title={policy.contractCount > 0 ? s.cantDelete : undefined}
                onClick={onDelete}
              >
                {confirming ? (pending ? s.deleting : s.confirmDelete) : s.deletePolicy}
              </Button>
            )}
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
