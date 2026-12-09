"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Hand, Lock, MessageSquare, RotateCcw, Send, X } from "lucide-react";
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
import { CANCEL_REASON_LABEL, type Option, type TicketPermissions } from "@/lib/tickets";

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
}: {
  ticketNo: string;
  canInternal: boolean;
  /** Anggota tim yang bisa di-mention di catatan internal (yang boleh melihat tiket ini). */
  people?: Option[];
}) {
  const [mode, setMode] = React.useState<"public" | "internal">("public");
  const [body, setBody] = React.useState("");
  const { run, pending, error, fields } = useMutation();
  const attachments = useAttachments();
  const internal = mode === "internal";
  const canSend = body.trim() !== "" || attachments.files.length > 0;
  const mention = useMentions({ people, value: body, setValue: setBody, enabled: internal && people.length > 0 });
  const { onMentionKey, ...mentionProps } = mention.textareaProps;

  async function submit() {
    const mentions = internal ? mention.mentions() : [];
    if (await run(path(ticketNo, "/messages"), withFiles({ body, internal, mentions }, attachments.files))) {
      setBody("");
      attachments.clear();
      mention.reset();
    }
  }

  return (
    <Card className={internal ? "border-dashed bg-sunken" : undefined}>
      <CardContent className="flex flex-col gap-3 py-3">
        {canInternal && (
          <Segmented
            aria-label="Jenis pesan"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: "public", label: "Balas klien" },
              { value: "internal", label: "Catatan internal" },
            ]}
          />
        )}
        <Textarea
          {...mentionProps}
          aria-label={internal ? "Catatan internal" : "Balasan"}
          placeholder={
            internal
              ? people.length > 0
                ? "Hanya terlihat tim internal. Ketik @ untuk menyebut anggota tim"
                : "Hanya terlihat tim internal"
              : canInternal
                ? "Klien melihat balasan ini atas nama Tim Support"
                : "Tulis balasan"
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
          <span className="ml-auto hidden text-xs text-fg-3 sm:inline">Tempel screenshot dengan Ctrl+V · Ctrl+Enter untuk kirim</span>
          <Button variant="primary" onClick={submit} disabled={pending || !canSend}>
            {internal ? <Lock /> : <Send />}
            {pending ? "Mengirim…" : internal ? "Simpan catatan" : "Kirim"}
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
}: {
  ticketNo: string;
  status: TicketStatus;
  permissions: TicketPermissions;
}) {
  const { run, pending, error } = useMutation();
  const can = (s: TicketStatus) => permissions.transitions.includes(s);
  const uat = status === "ready_for_uat" && can("resolved");

  return (
    <div className="flex flex-col gap-3">
      {status === "need_info" && permissions.reply && (
        <Banner variant="attention">
          <MessageSquare />
          <span className="flex-1">Tim Support menunggu jawaban Anda. Balas di kolom bawah.</span>
        </Banner>
      )}
      {status === "awaiting_approval" && (
        <Banner variant="quiet">Estimasi sedang menunggu persetujuan Admin perusahaan Anda.</Banner>
      )}
      {uat && (
        <div className="flex flex-col gap-3 rounded-lg border border-primary bg-primary p-4 text-on-primary">
          <div>
            <p className="font-medium">Perbaikan sudah selesai. Silakan dicek.</p>
            <p className="text-sm opacity-80">Coba lagi langkah yang tadi bermasalah, lalu beri tahu kami hasilnya.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              className="border-on-primary bg-on-primary text-primary hover:opacity-90"
              disabled={pending}
              onClick={() => run(path(ticketNo, "/status"), { status: "resolved" })}
            >
              <Check />
              Sudah beres
            </Button>
            <NoteDialog
              ticketNo={ticketNo}
              to="in_progress"
              title="Masih bermasalah"
              description="Ceritakan apa yang masih terjadi supaya tim bisa langsung memperbaikinya."
              confirm="Kirim ke tim"
              trigger={
                <Button variant="ghost" className="text-on-primary hover:bg-[color-mix(in_srgb,var(--on-primary)_12%,transparent)] hover:text-on-primary">
                  <RotateCcw />
                  Masih bermasalah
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
      {!uat && can("resolved") && (
        <div className="flex justify-end">
          <NoteDialog
            ticketNo={ticketNo}
            to="resolved"
            title="Tutup tiket"
            description="Tiket ditutup dan tidak dikerjakan lagi. Tuliskan alasannya, mis. “ternyata bukan masalah”."
            confirm="Tutup tiket"
            trigger={
              <Button size="sm" variant="ghost">
                <X />
                Tutup tiket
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
          <Field label="Keterangan" htmlFor="status-note" error={fields.note || error}>
            <Textarea id="status-note" rows={4} value={note} onChange={(e) => setNote(e.target.value)} aria-invalid={!!fields.note || undefined} />
          </Field>
        </DialogBody>
        <DialogFooter>
          <Button onClick={() => setOpen(false)}>Batal</Button>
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
            {pending ? "Mengirim…" : confirm}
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
        <Field label="Status" htmlFor="prop-status" error={status$.fields.note || status$.error}>
          <div className="flex flex-col gap-2">
            <p className="text-sm">
              Sekarang: <span className="font-medium">{statusDisplay(status, "internal").label}</span>
              <span className="text-fg-3"> · klien melihat “{statusDisplay(status, "client").label}”</span>
            </p>
            {permissions.transitions.length > 0 && (
              <NativeSelect id="prop-status" value={to} onChange={(e) => setTo(e.target.value as TicketStatus)}>
                <option value="">Pindahkan ke…</option>
                {permissions.transitions.map((s) => (
                  <option key={s} value={s}>
                    {statusDisplay(s, "internal").label}
                  </option>
                ))}
              </NativeSelect>
            )}
            {to === "cancelled" && (
              <NativeSelect aria-label="Alasan pembatalan" value={reason} onChange={(e) => setReason(e.target.value)}>
                {Object.entries(CANCEL_REASON_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </NativeSelect>
            )}
            {to && (
              <>
                <Textarea
                  aria-label="Pesan ke klien"
                  placeholder={to === "need_info" ? "Pertanyaan untuk klien (disarankan)" : "Pesan ke klien (opsional, terlihat klien)"}
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                />
                <Button variant="primary" onClick={applyStatus} disabled={status$.pending}>
                  {status$.pending ? "Menyimpan…" : `Ubah ke ${statusDisplay(to, "internal").label}`}
                </Button>
              </>
            )}
          </div>
        </Field>

        {permissions.assign && (
          <Field label="Penanggung jawab" htmlFor="prop-assignee" error={assign$.fields.assigneeId || assign$.error}>
            <div className="flex gap-2">
              <NativeSelect
                id="prop-assignee"
                value={assigneeId ?? ""}
                disabled={assign$.pending}
                onChange={(e) => assign$.run(path(ticketNo, "/assign"), { assigneeId: e.target.value || null })}
              >
                <option value="">Belum di-assign</option>
                {assignees.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                    {a.id === meId ? " (saya)" : ""}
                  </option>
                ))}
              </NativeSelect>
              {canTakeIt && (
                <Button disabled={assign$.pending} onClick={() => assign$.run(path(ticketNo, "/assign"), { assigneeId: meId })}>
                  <Hand />
                  Ambil
                </Button>
              )}
            </div>
          </Field>
        )}

        {permissions.editPriority && (
          <Field label="Prioritas" htmlFor="prop-priority" error={priority$.fields.priority || priority$.error}>
            <NativeSelect
              id="prop-priority"
              value={priority}
              disabled={priority$.pending}
              onChange={(e) => priority$.run(path(ticketNo, "/priority"), { priority: e.target.value })}
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_LABEL[p].id}
                </option>
              ))}
            </NativeSelect>
          </Field>
        )}
      </CardContent>
    </Card>
  );
}
