"use client";

import * as React from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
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
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import {
  formatDay,
  formatRupiah,
  type Contract,
  type RevisionMode,
} from "@/lib/contracts";
import { cn } from "@/lib/utils";

type Policy = { id: string; name: string };

/** Tambah kontrak ke Produk Klien, atau ubah/hapus kontrak yang ada. */
export function ContractDialog({
  clientProductId,
  productName,
  policies,
  contract,
}: {
  clientProductId: string;
  productName: string;
  policies: Policy[];
  contract?: Contract;
}) {
  const { d } = useI18n();
  const c = d.contract;
  const [open, setOpen] = React.useState(false);
  const [mode, setMode] = React.useState<RevisionMode>(
    contract?.revisionMode ?? "free",
  );
  const [confirming, setConfirming] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();
  const editing = !!contract;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const number = (k: string) =>
      text(k) === "" ? null : Number(text(k).replace(",", "."));
    const body = {
      kind: text("kind"),
      startsOn: text("startsOn"),
      endsOn: text("endsOn"),
      slaPolicyId: text("slaPolicyId"),
      revisionMode: mode,
      quotaUnit: text("quotaUnit"),
      quotaAmount: number("quotaAmount"),
      quotaPeriod: text("quotaPeriod"),
      rateAmount: number("rateAmount"),
      rateUnit: text("rateUnit"),
      notes: text("notes"),
    };
    const ok = editing
      ? await submit(`/admin/contracts/${contract.id}`, body, "PUT")
      : await submit(
          `/admin/client-products/${clientProductId}/contracts`,
          body,
        );
    if (ok) setOpen(false);
  }

  async function onDelete() {
    if (!contract) return;
    if (!confirming) {
      setConfirming(true);
      return;
    }
    if (await submit(`/admin/contracts/${contract.id}`, undefined, "DELETE"))
      setOpen(false);
    setConfirming(false);
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setMode(contract?.revisionMode ?? "free");
          setConfirming(false);
        }
      }}
    >
      <DialogTrigger asChild>
        {editing ? (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label={c.edit(productName)}
          >
            <Pencil />
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {c.add}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>
              {editing ? c.edit(productName) : `${c.add} · ${productName}`}
            </DialogTitle>
            <DialogDescription>{c.addHint}</DialogDescription>
            <FormMessage text={message || fields.contract || ""} />
            <Field label={c.kind} htmlFor="kind" error={fields.kind}>
              <NativeSelect
                {...control("kind")}
                name="kind"
                defaultValue={contract?.kind ?? "warranty"}
              >
                <option value="warranty">{c.kinds.warranty}</option>
                <option value="maintenance">{c.kinds.maintenance}</option>
              </NativeSelect>
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field
                label={c.startsOn}
                htmlFor="startsOn"
                error={fields.startsOn}
              >
                <Input
                  {...control("startsOn")}
                  name="startsOn"
                  type="date"
                  defaultValue={contract?.startsOn ?? ""}
                />
              </Field>
              <Field label={c.endsOn} htmlFor="endsOn" error={fields.endsOn}>
                <Input
                  {...control("endsOn")}
                  name="endsOn"
                  type="date"
                  defaultValue={contract?.endsOn ?? ""}
                />
              </Field>
            </div>
            <Field
              label={c.slaPolicy}
              htmlFor="slaPolicyId"
              error={fields.slaPolicyId}
            >
              <NativeSelect
                {...control("slaPolicyId")}
                name="slaPolicyId"
                defaultValue={contract?.slaPolicyId ?? ""}
              >
                <option value="">{c.noSla}</option>
                {policies.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            <Field
              label={c.revisionMode}
              htmlFor="revisionMode"
              error={fields.revisionMode}
              help={c.modeHint[mode]}
            >
              <NativeSelect
                {...control("revisionMode")}
                value={mode}
                onChange={(e) => setMode(e.target.value as RevisionMode)}
              >
                {(["free", "quota", "paid"] as const).map((m) => (
                  <option key={m} value={m}>
                    {c.modes[m]}
                  </option>
                ))}
              </NativeSelect>
            </Field>
            {mode === "quota" && (
              <div className="grid gap-3 sm:grid-cols-3">
                <Field
                  label={c.quotaAmount}
                  htmlFor="quotaAmount"
                  error={fields.quotaAmount}
                >
                  <Input
                    {...control("quotaAmount")}
                    name="quotaAmount"
                    inputMode="decimal"
                    defaultValue={contract?.quotaAmount ?? ""}
                  />
                </Field>
                <Field
                  label={c.quotaUnit}
                  htmlFor="quotaUnit"
                  error={fields.quotaUnit}
                >
                  <NativeSelect
                    {...control("quotaUnit")}
                    name="quotaUnit"
                    defaultValue={contract?.quotaUnit ?? "ticket"}
                  >
                    <option value="ticket">{c.units.ticket}</option>
                    <option value="hour">{c.units.hour}</option>
                  </NativeSelect>
                </Field>
                <Field
                  label={c.quotaPeriod}
                  htmlFor="quotaPeriod"
                  error={fields.quotaPeriod}
                >
                  <NativeSelect
                    {...control("quotaPeriod")}
                    name="quotaPeriod"
                    defaultValue={contract?.quotaPeriod ?? "monthly"}
                  >
                    <option value="monthly">{c.periods.monthly}</option>
                    <option value="contract">{c.periods.contract}</option>
                  </NativeSelect>
                </Field>
              </div>
            )}
            {mode === "paid" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <Field
                  label={c.rateAmount}
                  htmlFor="rateAmount"
                  error={fields.rateAmount}
                >
                  <Input
                    {...control("rateAmount")}
                    name="rateAmount"
                    inputMode="numeric"
                    defaultValue={contract?.rateAmount ?? ""}
                  />
                </Field>
                <Field
                  label={c.rateUnit}
                  htmlFor="rateUnit"
                  error={fields.rateUnit}
                >
                  <NativeSelect
                    {...control("rateUnit")}
                    name="rateUnit"
                    defaultValue={contract?.rateUnit ?? "hour"}
                  >
                    <option value="hour">{c.units.hour}</option>
                    <option value="ticket">{c.units.ticket}</option>
                  </NativeSelect>
                </Field>
              </div>
            )}
            <Field
              label={c.notes}
              htmlFor="notes"
              optional
              error={fields.notes}
            >
              <Textarea
                {...control("notes")}
                name="notes"
                rows={2}
                defaultValue={contract?.notes ?? ""}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            {editing && (
              <Button
                type="button"
                variant="ghost"
                className="mr-auto"
                onClick={onDelete}
                disabled={pending || contract.ticketCount > 0}
              >
                <Trash2 />
                {confirming ? c.confirmDelete : c.delete}
              </Button>
            )}
            <Button type="button" onClick={() => setOpen(false)}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? d.common.saving : editing ? d.common.save : c.add}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Daftar kontrak satu Produk Klien di detail PT. */
export function ContractList({
  clientProductId,
  productName,
  policies,
  contracts,
}: {
  clientProductId: string;
  productName: string;
  policies: Policy[];
  contracts: Contract[];
}) {
  const { d, locale } = useI18n();
  const c = d.contract;
  return (
    <div className="flex flex-col gap-1.5">
      {contracts.length === 0 && <p className="text-xs text-fg-3">{c.none}</p>}
      {contracts.length > 0 && !contracts.some((x) => x.state === "active") && (
        <p className="text-xs text-fg-2">{c.noActive}</p>
      )}
      {contracts.map((x) => (
        <div
          key={x.id}
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1 text-xs",
            x.state === "ended" && "text-fg-3",
          )}
        >
          <Badge variant={x.state === "active" ? "outline" : "subtle"}>
            {c.states[x.state]}
          </Badge>
          <span className="font-medium text-fg">{c.kinds[x.kind]}</span>
          <span className="tabular text-fg-2">
            {formatDay(x.startsOn, locale)} – {formatDay(x.endsOn, locale)}
          </span>
          <span className="text-fg-2">· {x.slaPolicyName ?? c.noSla}</span>
          <span className="text-fg-2">
            ·{" "}
            {x.revisionMode === "quota" && x.quotaAmount != null
              ? c.quotaShort(
                  String(x.quotaUsed ?? 0),
                  String(x.quotaAmount),
                  c.units[x.quotaUnit ?? "ticket"],
                  c.periods[x.quotaPeriod ?? "monthly"],
                )
              : x.revisionMode === "paid" && x.rateAmount != null
                ? c.rateLine(
                    formatRupiah(x.rateAmount, locale),
                    c.units[x.rateUnit ?? "hour"],
                  )
                : c.modes[x.revisionMode]}
          </span>
          {x.ticketCount > 0 && (
            <span className="text-fg-3">· {c.usedTickets(x.ticketCount)}</span>
          )}
          <ContractDialog
            clientProductId={clientProductId}
            productName={productName}
            policies={policies}
            contract={x}
          />
        </div>
      ))}
    </div>
  );
}
