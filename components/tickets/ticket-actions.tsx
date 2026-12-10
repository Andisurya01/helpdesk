"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, CornerDownRight, Hand, Lock, MessageSquare, RotateCcw, Send, ThumbsDown, ThumbsUp, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { NativeSelect, Textarea } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Segmented } from "@/components/ui/tabs";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { apiSend, withFiles } from "@/lib/client-api";
import { AttachmentPicker, useAttachments } from "@/components/tickets/attachments";
import { useMentions } from "@/components/tickets/mentions";
import { PRIORITIES, PRIORITY_LABEL, statusDisplay, type Priority, type TicketStatus } from "@/lib/ticket-status";
import { type Option, type ReplyTemplate, type TicketDetail, type TicketPermissions } from "@/lib/tickets";
import { useI18n } from "@/components/app/i18n";
import { COMPOSE_EVENT } from "@/components/tickets/shortcuts";

const path = (no: string, rest: string) => `/tickets/${encodeURIComponent(no)}${rest}`;

/** Jalankan perubahan lalu muat ulang data halaman (komponen server mengambil ulang dari API). */
function useMutation() {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [fields, setFields] = React.useState<Record<string, string>>({});
  async function run(p: string, body: unknown) {
    setPending(true);
    setError("");
    setFields({});
    const res = await apiSend(p, body);
    setPending(false);
    if (!res.ok) {
      setFields(res.fields);
      setError(res.fields.body || res.fields.note || res.fields.files ? "" : res.message);
      return false;
    }
    router.refresh();
    return true;
  }
  return { run, pending, error, fields };
}

// ---------- kolom balas ----------

export function ReplyComposer({
  ticketNo,
  canInternal,
  people = [],
  templates = [],
  reporterLocale = "id",
  transitions = [],
}: {
  ticketNo: string;
  canInternal: boolean;
  /** Anggota tim yang bisa di-mention di catatan internal (yang boleh melihat tiket ini). */
  people?: Option[];
  /** Template balasan yang berlaku untuk produk tiket ini (internal). */
  templates?: ReplyTemplate[];
  reporterLocale?: "id" | "en";
  /** Status tujuan yang boleh dipilih; template yang mengubah status hanya dipakai bila diizinkan. */
  transitions?: TicketStatus[];
}) {
  const { d, locale } = useI18n();
  const [mode, setMode] = React.useState<"public" | "internal">("public");
  const [body, setBody] = React.useState("");
  const [template, setTemplate] = React.useState<ReplyTemplate | null>(null);
  const { run, pending, error, fields } = useMutation();
  const attachments = useAttachments();
  const internal = mode === "internal";
  const canSend = body.trim() !== "" || attachments.files.length > 0;
  const mention = useMentions({ people, value: body, setValue: setBody, enabled: internal && people.length > 0 });
  const { onMentionKey, ...mentionProps } = mention.textareaProps;

  // Pintasan R / N (components/tickets/shortcuts.tsx): pilih tab lalu fokus ke kolom tulis.
  React.useEffect(() => {
    function onCompose(e: Event) {
      const want = (e as CustomEvent<"public" | "internal">).detail;
      if (want === "internal" && !canInternal) return;
      setMode(want);
      requestAnimationFrame(() => {
        const el = document.getElementById("composer-body");
        el?.focus();
        el?.scrollIntoView({ block: "center" });
      });
    }
    window.addEventListener(COMPOSE_EVENT, onCompose);
    return () => window.removeEventListener(COMPOSE_EVENT, onCompose);
  }, [canInternal]);

  const setsStatus = !internal && template?.setsStatus && transitions.includes(template.setsStatus) ? template.setsStatus : null;

  async function submit() {
    const mentions = internal ? mention.mentions() : [];
    let ok: boolean;
    if (setsStatus) {
      // Template yang mengubah status: lampiran dikirim dulu, lalu balasannya menjadi catatan perubahan status.
      ok = attachments.files.length === 0 || (await run(path(ticketNo, "/messages"), withFiles({ body: "", internal: false, mentions: [] }, attachments.files)));
      if (ok) ok = await run(path(ticketNo, "/status"), { status: setsStatus, note: body });
    } else {
      ok = await run(path(ticketNo, "/messages"), withFiles({ body, internal, mentions }, attachments.files));
    }
    if (ok) {
      setBody("");
      setTemplate(null);
      attachments.clear();
      mention.reset();
    }
  }

  return (
    <Card className={internal ? "border-dashed bg-sunken" : undefined}>
      <CardContent className="flex flex-col gap-3 py-3">
        {canInternal && (
          <Segmented
            aria-label={d.ticket.messageKind}
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "public", label: d.ticket.replyClient },
              { value: "internal", label: d.ticket.internalNote },
            ]}
          />
        )}
        {!internal && templates.length > 0 && (
          <div className="flex flex-col gap-1">
            <NativeSelect
              aria-label={d.tpl.use}
              value={template?.id ?? ""}
              onChange={(e) => {
                const t = templates.find((x) => x.id === e.target.value) ?? null;
                setTemplate(t);
                if (t) setBody(reporterLocale === "en" ? t.bodyEn : t.bodyId);
              }}
            >
              <option value="">{d.tpl.use}…</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </NativeSelect>
            {template && (
              <p className="text-xs text-fg-2">
                {d.tpl.langNote(reporterLocale === "en" ? "English" : "Bahasa Indonesia")}
                {setsStatus && ` ${d.tpl.setsStatus(statusDisplay(setsStatus, "internal", locale).label)}`}
              </p>
            )}
          </div>
        )}
        <Textarea
          {...mentionProps}
          id="composer-body"
          aria-label={internal ? d.ticket.internalNote : d.ticket.reply}
          placeholder={
            internal
              ? people.length > 0
                ? d.ticket.internalHintMention
                : d.ticket.internalHint
              : canInternal
                ? d.ticket.asSupport
                : d.ticket.writeReply
          }
          value={body}
          onChange={(e) => {
            setBody(e.target.value);
            mentionProps.onSelect(e);
          }}
          onKeyDown={(e) => {
            if (onMentionKey(e)) return;
            if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && canSend) void submit();
          }}
          onPaste={attachments.onPaste}
          aria-invalid={!!fields.body || undefined}
          rows={4}
        />
        {mention.list}
        <AttachmentPicker state={attachments} compact serverError={fields.files} />
        <div className="flex flex-wrap items-center gap-2">
          {(fields.body || error) && (
            <p role="alert" className="text-xs text-fg">
              {fields.body || error}
            </p>
          )}
          <span className="ml-auto hidden text-xs text-fg-3 sm:inline">{d.ticket.pasteHint}</span>
          <Button variant="primary" onClick={submit} disabled={pending || !canSend}>
            {internal ? <Lock /> : <Send />}
            {pending ? d.ticket.sending : internal ? d.ticket.saveNote : d.ticket.send}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

// ---------- tindakan klien ----------

/** Kotak tindakan klien sesuai status: menunggu jawaban, silakan dicek, tutup tiket. */
export function ClientActions({
  ticketNo,
  status,
  permissions,
  meAffected = false,
}: {
  ticketNo: string;
  status: TicketStatus;
  permissions: TicketPermissions;
  meAffected?: boolean;
}) {
  const { d } = useI18n();
  const { run, pending, error } = useMutation();
  const can = (s: TicketStatus) => permissions.transitions.includes(s);
  const uat = status === "ready_for_uat" && can("resolved");

  return (
    <div className="flex flex-col gap-3">
      {status === "need_info" && permissions.reply && (
        <Banner variant="attention">
          <MessageSquare />
          <span className="flex-1">{d.ticket.waitingAnswer}</span>
        </Banner>
      )}
      {status === "awaiting_approval" && !permissions.approve && (
        <Banner variant="quiet">{d.ticket.awaitingApproval}</Banner>
      )}
      {uat && (
        <div className="flex flex-col gap-3 rounded-lg border border-primary bg-primary p-4 text-on-primary">
          <div>
            <p className="font-medium">{d.ticket.uatTitle}</p>
            <p className="text-sm opacity-80">{d.ticket.uatHint}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              className="border-on-primary bg-on-primary text-primary hover:opacity-90"
              disabled={pending}
              onClick={() => run(path(ticketNo, "/status"), { status: "resolved" })}
            >
              <Check />
              {d.ticket.uatOk}
            </Button>
            <NoteDialog
              ticketNo={ticketNo}
              to="in_progress"
              title={d.ticket.uatNotOk}
              description={d.ticket.uatNotOkHint}
              confirm={d.ticket.sendToTeam}
              trigger={
                <Button variant="ghost" className="text-on-primary hover:bg-[color-mix(in_srgb,var(--on-primary)_12%,transparent)] hover:text-on-primary">
                  <RotateCcw />
                  {d.ticket.uatNotOk}
                </Button>
              }
            />
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm">
          {error}
        </p>
      )}
      {(permissions.affected || meAffected) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <span className="mr-auto text-sm text-fg-2">{meAffected ? d.similar.marked : d.similar.affectedHint}</span>
          {permissions.affected && <AffectedButton ticketNo={ticketNo} />}
        </div>
      )}
      {status === "resolved" && (can("triage") || permissions.followUp) && (
        <div className="flex flex-wrap items-center justify-end gap-2">
          {permissions.followUp && <span className="mr-auto text-sm text-fg-2">{d.followUp.followUpHint}</span>}
          {can("triage") && (
            <NoteDialog
              ticketNo={ticketNo}
              to="triage"
              title={d.followUp.reopenTitle}
              description={d.followUp.reopenHint}
              confirm={d.followUp.reopen}
              trigger={
                <Button size="sm">
                  <RotateCcw />
                  {d.followUp.reopen}
                </Button>
              }
            />
          )}
          {permissions.followUp && (
            <Button size="sm" asChild>
              <Link href={`/tiket/baru?lanjutan=${encodeURIComponent(ticketNo)}`}>
                <CornerDownRight />
                {d.followUp.followUp}
              </Link>
            </Button>
          )}
        </div>
      )}
      {!uat && can("resolved") && (
        <div className="flex justify-end">
          <NoteDialog
            ticketNo={ticketNo}
            to="resolved"
            title={d.ticket.close}
            description={d.ticket.closeHint}
            confirm={d.ticket.close}
            trigger={
              <Button size="sm" variant="ghost">
                <X />
                {d.ticket.close}
              </Button>
            }
          />
        </div>
      )}
    </div>
  );
}

function NoteDialog({
  ticketNo,
  to,
  title,
  description,
  confirm,
  trigger,
}: {
  ticketNo: string;
  to: TicketStatus;
  title: string;
  description: string;
  confirm: string;
  trigger: React.ReactNode;
}) {
  const { d } = useI18n();
  const [open, setOpen] = React.useState(false);
  const [note, setNote] = React.useState("");
  const { run, pending, error, fields } = useMutation();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
          <Field label={d.ticket.note} htmlFor="status-note" error={fields.note || error}>
            <Textarea id="status-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} aria-invalid={!!fields.note || undefined} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>{d.common.cancel}</Button>
          <Button
            variant="primary"
            disabled={pending || !note.trim()}
            onClick={async () => {
              if (await run(path(ticketNo, "/status"), { status: to, note })) {
                setOpen(false);
                setNote("");
              }
            }}
          >
            {pending ? d.ticket.sending : confirm}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ---------- properti (internal) ----------

export function InternalProperties({
  ticketNo,
  status,
  priority,
  assigneeId,
  permissions,
  assignees,
  meId,
}: {
  ticketNo: string;
  status: TicketStatus;
  priority: Priority;
  assigneeId: string | null;
  permissions: TicketPermissions;
  assignees: Option[];
  meId: string;
}) {
  const { d, locale } = useI18n();
  const [to, setTo] = React.useState<TicketStatus | "">("");
  const [note, setNote] = React.useState("");
  const [reason, setReason] = React.useState("invalid");
  const status$ = useMutation();
  const assign$ = useMutation();
  const priority$ = useMutation();
  const canTakeIt = assigneeId !== meId && assignees.some((a) => a.id === meId);

  async function applyStatus() {
    if (!to) return;
    const ok = await status$.run(path(ticketNo, "/status"), { status: to, note, cancelReason: to === "cancelled" ? reason : "" });
    if (ok) {
      setTo("");
      setNote("");
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-4">
        <Field label={d.ticket.status} htmlFor="prop-status" error={status$.fields.note || status$.error}>
          <div className="flex flex-col gap-2">
            <p className="text-sm">
              {d.ticket.now}: <span className="font-medium">{statusDisplay(status, "internal", locale).label}</span>
              <span className="text-fg-3"> · {d.ticket.clientSees(statusDisplay(status, "client", locale).label)}</span>
            </p>
            {permissions.transitions.length > 0 && (
              <NativeSelect id="prop-status" value={to} onChange={(e) => setTo(e.target.value as TicketStatus)}>
                <option value="">{d.ticket.moveTo}</option>
                {permissions.transitions.map((s) => (
                  <option key={s} value={s}>
                    {statusDisplay(s, "internal", locale).label}
                  </option>
                ))}
              </NativeSelect>
            )}
            {to === "cancelled" && (
              <NativeSelect aria-label={d.ticket.cancelReasonLabel} value={reason} onChange={(e) => setReason(e.target.value)}>
                {Object.entries(d.ticket.cancelReason).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            )}
            {to && (
              <>
                <Textarea
                  aria-label={d.ticket.messageToClient}
                  placeholder={
                    to === "need_info"
                      ? d.ticket.questionForClient
                      : status === "estimating" && to === "in_progress"
                        ? d.estimate.skipHint
                        : d.ticket.optionalMessage
                  }
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <Button variant="primary" onClick={applyStatus} disabled={status$.pending}>
                  {status$.pending ? d.common.saving : d.ticket.changeTo(statusDisplay(to, "internal", locale).label)}
                </Button>
              </>
            )}
          </div>
        </Field>

        {permissions.assign && (
          <Field label={d.ticket.assignee} htmlFor="prop-assignee" error={assign$.fields.assigneeId || assign$.error}>
            <div className="flex gap-2">
              <NativeSelect
                id="prop-assignee"
                value={assigneeId ?? ""}
                disabled={assign$.pending}
                onChange={(e) => assign$.run(path(ticketNo, "/assign"), { assigneeId: e.target.value || null })}
              >
                <option value="">{d.ticket.unassigned}</option>
                {assignees.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.id === meId ? ` (${d.ticket.me})` : ""}
                  </option>
                ))}
              </NativeSelect>
              {canTakeIt && (
                <Button disabled={assign$.pending} onClick={() => assign$.run(path(ticketNo, "/assign"), { assigneeId: meId })}>
                  <Hand />
                  {d.ticket.take}
                </Button>
              )}
            </div>
          </Field>
        )}

        {permissions.editPriority && (
          <Field label={d.ticket.priority} htmlFor="prop-priority" error={priority$.fields.priority || priority$.error}>
            <NativeSelect
              id="prop-priority"
              value={priority}
              disabled={priority$.pending}
              onChange={(e) => priority$.run(path(ticketNo, "/priority"), { priority: e.target.value })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p][locale]}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
      </CardContent>
    </Card>
  );
}

function AffectedButton({ ticketNo }: { ticketNo: string }) {
  const { d } = useI18n();
  const { run, pending, error } = useMutation();
  return (
    <>
      {error && (
        <p role="alert" className="w-full text-sm">
          {error}
        </p>
      )}
      <Button size="sm" disabled={pending} onClick={() => run(path(ticketNo, "/affected"), {})}>
        <Users />
        {d.similar.affected}
      </Button>
    </>
  );
}

// ---------- rating (pelapor) ----------

/** Rating 👍/👎 dan komentar setelah tiket Selesai. Pelapor bisa mengubahnya. */
export function RatingCard({ t }: { t: TicketDetail }) {
  const { d } = useI18n();
  const f = d.followUp;
  const [editing, setEditing] = React.useState(!t.rating);
  const [value, setValue] = React.useState<"up" | "down" | "">(t.rating?.value ?? "");
  const [comment, setComment] = React.useState(t.rating?.comment ?? "");
  const { run, pending, error, fields } = useMutation();
  if (!t.permissions.rate && !t.rating) return null;

  if (!editing && t.rating) {
    return (
      <Card>
        <CardContent className="flex flex-wrap items-center gap-2 py-3 text-sm">
          {t.rating.value === "up" ? <ThumbsUp className="size-4" /> : <ThumbsDown className="size-4" />}
          <span className="font-medium">{t.rating.value === "up" ? f.up : f.down}</span>
          {t.rating.comment && <span className="text-fg-2">· {t.rating.comment}</span>}
          {t.permissions.rate && (
            <Button size="sm" variant="ghost" className="ml-auto" onClick={() => setEditing(true)}>
              {f.change}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 py-4">
        <div>
          <p className="font-medium">{f.rateTitle}</p>
          <p className="text-sm text-fg-2">{f.rateHint}</p>
        </div>
        <div role="radiogroup" aria-label={f.rateTitle} className="flex gap-2">
          {(["up", "down"] as const).map((v) => (
            <Button
              key={v}
              role="radio"
              aria-checked={value === v}
              variant={value === v ? "primary" : undefined}
              onClick={() => setValue(v)}
            >
              {v === "up" ? <ThumbsUp /> : <ThumbsDown />}
              {v === "up" ? f.up : f.down}
            </Button>
          ))}
        </div>
        {value && (
          <Field label={f.comment} htmlFor="rating-comment" error={fields.comment}>
            <Textarea id="rating-comment" rows={2} value={comment} onChange={(e) => setComment(e.target.value)} />
          </Field>
        )}
        {(error || fields.value) && (
          <p role="alert" className="text-sm">
            {fields.value || error}
          </p>
        )}
        <Button
          variant="primary"
          className="self-end"
          disabled={!value || pending}
          onClick={async () => {
            if (await run(path(t.ticketNo, "/rating"), { value, comment })) setEditing(false);
          }}
        >
          {pending ? d.ticket.sending : f.send}
        </Button>
      </CardContent>
    </Card>
  );
}
