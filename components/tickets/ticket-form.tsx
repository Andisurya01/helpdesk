"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiSend, withFiles } from "@/lib/client-api";
import { AttachmentPicker, useAttachments } from "@/components/tickets/attachments";
import { ProductAnnouncements, SimilarTickets } from "@/components/tickets/similar";
import { PRIORITIES, PRIORITY_LABEL, type Priority } from "@/lib/ticket-status";
import { TICKET_TYPES, type ProductOption, type TicketType } from "@/lib/tickets";
import { useI18n } from "@/components/app/i18n";
import { cn } from "@/lib/utils";

type Errors = Record<string, string>;

/** Form "Laporkan masalah". Dipakai portal klien dan panel internal (buat atas nama klien). */
export function TicketForm({
  products,
  detailBase,
  followUp,
}: {
  products: ProductOption[];
  detailBase: string;
  /** Laporan lanjutan dari tiket lama yang sudah ditutup (batas buka ulang lewat). */
  followUp?: { ticketNo: string; clientProductId: string; title: string };
}) {
  const router = useRouter();
  const { d, locale } = useI18n();
  const [productId, setProductId] = React.useState(
    followUp && products.some((p) => p.id === followUp.clientProductId) ? followUp.clientProductId : products.length === 1 ? products[0].id : "",
  );
  const [type, setType] = React.useState<TicketType | "">("");
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [title, setTitle] = React.useState("");
  const [errors, setErrors] = React.useState<Errors>({});
  const [message, setMessage] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const multiOrg = new Set(products.map((p) => p.orgCode)).size > 1;
  const customFields = (products.find((p) => p.id === productId)?.fields ?? []).filter((f) => type !== "" && f.types.includes(type));
  const attachments = useAttachments();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    setPending(true);
    setMessage("");
    const data = {
      clientProductId: productId,
      type,
      priority,
      title: text("title"),
      description: text("description"),
      environment: text("environment"),
      pageUrl: text("pageUrl"),
      steps: text("steps"),
      expected: text("expected"),
      actual: text("actual"),
      clientInfo: browserInfo(),
      followUpOf: followUp?.ticketNo ?? "",
      customFields: Object.fromEntries(customFields.map((c) => [c.key, text(`custom.${c.key}`)])),
    };
    const res = await apiSend<{ ticketNo: string }>("/tickets", withFiles(data, attachments.files));
    if (res.ok && res.data) {
      router.push(`${detailBase}/${res.data.ticketNo}?baru=1`);
      return;
    }
    setPending(false);
    if (!res.ok) {
      setErrors(res.fields);
      setMessage(Object.keys(res.fields).length ? d.ticket.fixFields : res.message);
      const first = Object.keys(res.fields)[0];
      if (first) document.getElementById(first)?.focus();
    }
  }

  const err = (k: string) => errors[k];
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  if (products.length === 0) {
    return (
      <Banner variant="quiet">
        {d.ticket.noAccess}
      </Banner>
    );
  }

  return (
    <form onSubmit={onSubmit} onPaste={attachments.onPaste} noValidate className="flex flex-col gap-4">
      {followUp && (
        <Banner variant="quiet">
          {d.followUp.followUpOf(followUp.ticketNo)} · {followUp.title}
        </Banner>
      )}
      {err("followUpOf") && <Banner variant="attention">{err("followUpOf")}</Banner>}
      <ProductAnnouncements clientProductId={productId} />
      <Card>
        <CardHeader>
          <CardTitle>{d.ticket.productAndType}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label={d.ticket.product} htmlFor="clientProductId" error={err("clientProductId")}>
            <NativeSelect id="clientProductId" value={productId} onChange={(e) => setProductId(e.target.value)} {...aria("clientProductId")}>
              <option value="">{d.ticket.chooseProduct}</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {multiOrg ? `${p.orgCode} · ${p.orgName} — ${p.name}` : p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <fieldset className="flex flex-col gap-1.5">
            <legend id="type" tabIndex={-1} className="mb-1.5 text-sm font-medium">
              {d.ticket.reportType}
            </legend>
            <div role="radiogroup" aria-labelledby="type" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {TICKET_TYPES.map((t) => (
                <ChoiceCard key={t} checked={type === t} onSelect={() => setType(t)} title={d.ticket.type[t]} hint={d.ticket.typeHint[t]} />
              ))}
            </div>
            {err("type") && <p className="text-xs text-fg">{err("type")}</p>}
            {(type === "revision" || type === "feature") && (
              <p className="text-xs text-fg-2">{d.ticket.needsEstimate}</p>
            )}
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{d.ticket.details}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label={d.ticket.titleField} htmlFor="title" error={err("title")} help={d.ticket.titleHelp}>
            <Input id="title" name="title" maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} {...aria("title")} />
          </Field>
          <SimilarTickets clientProductId={productId} title={title} client={detailBase === "/tiket"} />
          <Field label={d.ticket.description} htmlFor="description" error={err("description")}>
            <Textarea id="description" name="description" rows={5} {...aria("description")} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={d.ticket.environment} htmlFor="environment" error={err("environment")}>
              <NativeSelect id="environment" name="environment" defaultValue="production">
                <option value="production">{d.ticket.envProduction}</option>
                <option value="staging">{d.ticket.envStaging}</option>
              </NativeSelect>
            </Field>
            <Field label={d.ticket.pageField} htmlFor="pageUrl" optional error={err("pageUrl")}>
              <Input id="pageUrl" name="pageUrl" placeholder={d.ticket.pagePlaceholder} {...aria("pageUrl")} />
            </Field>
          </div>

          {type === "bug" && (
            <>
              <Field label={d.ticket.stepsField} htmlFor="steps" error={err("steps")}>
                <Textarea id="steps" name="steps" rows={3} placeholder={d.ticket.stepsPlaceholder} {...aria("steps")} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={d.ticket.expectedField} htmlFor="expected" error={err("expected")}>
                  <Textarea id="expected" name="expected" rows={2} {...aria("expected")} />
                </Field>
                <Field label={d.ticket.actualField} htmlFor="actual" error={err("actual")}>
                  <Textarea id="actual" name="actual" rows={2} {...aria("actual")} />
                </Field>
              </div>
            </>
          )}

          {customFields.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {customFields.map((f) => {
                const id = `custom.${f.key}`;
                const label = locale === "en" ? f.labelEn : f.labelId;
                return (
                  <Field key={f.key} label={label} htmlFor={id} optional={!f.required} error={err(id)}>
                    {f.type === "select" ? (
                      <NativeSelect id={id} name={id} defaultValue="" {...aria(id)}>
                        <option value="">{d.fields.choose}</option>
                        {f.options.map((o) => (
                          <option key={o} value={o}>
                            {o}
                          </option>
                        ))}
                      </NativeSelect>
                    ) : (
                      <Input
                        id={id}
                        name={id}
                        type={f.type === "date" ? "date" : "text"}
                        inputMode={f.type === "number" ? "decimal" : undefined}
                        maxLength={500}
                        {...aria(id)}
                      />
                    )}
                  </Field>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{d.ticket.attachmentsOptional}</CardTitle>
        </CardHeader>
        <CardContent>
          <AttachmentPicker state={attachments} serverError={err("files")} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{d.ticket.priority}</CardTitle>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label={d.ticket.priority} className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRIORITIES.map((p) => (
              <ChoiceCard
                key={p}
                checked={priority === p}
                onSelect={() => setPriority(p)}
                title={PRIORITY_LABEL[p][locale]}
                hint={d.ticket.priorityHint[p]}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        {message && (
          <p role="alert" className="text-sm text-fg">
            {message}
          </p>
        )}
        <Button type="submit" variant="primary" disabled={pending} className="ml-auto">
          <Send />
          {pending ? d.ticket.sending : d.ticket.submit}
        </Button>
      </div>
    </form>
  );
}

function ChoiceCard({ checked, onSelect, title, hint }: { checked: boolean; onSelect: () => void; title: string; hint: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "flex flex-col items-start gap-1 rounded-md border border-line-strong bg-surface p-3 text-left transition-colors hover:border-line-hover focus-visible:shadow-ring",
        checked && "border-fg bg-sunken shadow-[inset_0_0_0_1px_var(--text)]",
      )}
    >
      <span className="text-sm font-medium">{title}</span>
      <span className="text-xs text-fg-2">{hint}</span>
    </button>
  );
}

/** Perangkat dan browser pelapor, diisi otomatis (PRD: Isi tiket). */
function browserInfo() {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    screen: `${window.screen.width}x${window.screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
