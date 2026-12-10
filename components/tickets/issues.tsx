"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCheck, GitMerge, Link2, Pencil, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/overlay";
import { apiSend } from "@/lib/client-api";
import { useSubmit } from "@/components/admin/use-submit";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useI18n } from "@/components/app/i18n";
import { TicketNo } from "@/components/app/ticket-bits";
import type { Issue } from "@/lib/issues";
import type { TicketDetail } from "@/lib/tickets";

const issuePath = (id: string, rest = "") => `/issues/${encodeURIComponent(id)}${rest}`;
const ticketPath = (no: string, rest: string) => `/tickets/${encodeURIComponent(no)}${rest}`;

/** Buat atau ubah issue. Produk hanya dipilih saat membuat. */
export function IssueDialog({ products, item }: { products?: { id: string; name: string }[]; item?: Issue }) {
  const { d } = useI18n();
  const x = d.issue;
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const body = { productId: item?.productId ?? text("productId"), title: text("title"), description: text("description") };
    const res = item ? await submit(issuePath(item.id), body, "PUT") : await submit<{ id: string }>("/issues", body);
    if (!res) return;
    setOpen(false);
    const newId = (res.data as { id?: string } | undefined)?.id;
    if (!item && newId) router.push(`/internal/issue/${newId}`);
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
            <DialogDescription>{x.description}</DialogDescription>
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
            <Field label={x.name} htmlFor="title" error={fields.title}>
              <Input name="title" defaultValue={item?.title} maxLength={200} {...control("title")} />
            </Field>
            <Field label={x.notes} htmlFor="description" error={fields.description} optional>
              <Textarea name="description" rows={5} defaultValue={item?.description ?? ""} {...control("description")} />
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

/** Selesaikan issue: tiket terbuka pindah ke Siap UAT, pesan publik opsional. */
export function ResolveIssueDialog({ issue }: { issue: Issue }) {
  const { d } = useI18n();
  const x = d.issue;
  const [open, setOpen] = React.useState(false);
  const [done, setDone] = React.useState<number | null>(null);
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const note = String(new FormData(e.currentTarget).get("note") ?? "").trim();
    const res = await submit<{ moved: number }>(issuePath(issue.id, "/resolve"), { note });
    if (res) {
      setOpen(false);
      setDone(res.data?.moved ?? 0);
    }
  }

  return (
    <>
      {done !== null && (
        <p role="status" className="text-sm text-fg-2">
          {x.resolved(done)}
        </p>
      )}
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (o) reset();
        }}
      >
        <DialogTrigger asChild>
          <Button variant="primary" size="sm">
            <CheckCheck />
            {x.resolve}
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-lg">
          <form onSubmit={onSubmit} noValidate>
            <DialogBody>
              <DialogTitle>{x.resolve}</DialogTitle>
              <DialogDescription>{x.resolveHint(issue.openCount)}</DialogDescription>
              <FormMessage text={message || fields.issue || ""} />
              <Field label={x.resolveNote} htmlFor="note" help={x.resolveNoteHint} error={fields.note} optional>
                <Textarea name="note" rows={4} {...control("note")} />
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="submit" variant="primary" disabled={pending}>
                {x.resolve}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Buka ulang dan hapus issue. */
export function IssueActions({ issue }: { issue: Issue }) {
  const { d } = useI18n();
  const x = d.issue;
  const router = useRouter();
  const { submit, pending, message } = useSubmit();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {issue.status === "resolved" ? (
        <Button size="sm" disabled={pending} onClick={() => submit(issuePath(issue.id, "/reopen"), {})}>
          <RotateCcw />
          {x.reopen}
        </Button>
      ) : (
        <ResolveIssueDialog issue={issue} />
      )}
      <IssueDialog item={issue} />
      {issue.ticketCount === 0 && (
        <Button
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={async () => {
            if (!window.confirm(x.removeConfirm)) return;
            if (await submit(issuePath(issue.id), {}, "DELETE")) router.push("/internal/issue");
          }}
        >
          <Trash2 />
          {x.remove}
        </Button>
      )}
      {message && <FormMessage text={message} />}
    </div>
  );
}

/** Form satu kolom nomor tiket (tautkan ke issue / terkait / gabung). */
export function TicketNoForm({
  label,
  hint,
  button,
  onSend,
}: {
  label: string;
  hint?: string;
  button: string;
  onSend: (no: string) => Promise<{ fields: Record<string, string>; message: string } | null>;
}) {
  const [err, setErr] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const id = React.useId();
  return (
    <form
      className="flex flex-col gap-1.5"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const no = String(new FormData(form).get("no") ?? "").trim();
        if (!no) return;
        setPending(true);
        const res = await onSend(no);
        setPending(false);
        setErr(res ? Object.values(res.fields)[0] || res.message : "");
        if (!res) form.reset();
      }}
    >
      <label htmlFor={id} className="text-xs text-fg-2">
        {label}
      </label>
      <div className="flex gap-2">
        <Input id={id} name="no" className="font-mono uppercase" placeholder="UJ-0012" aria-invalid={err ? true : undefined} />
        <Button type="submit" disabled={pending}>
          {button}
        </Button>
      </div>
      {err ? <p className="text-xs text-fg">{err}</p> : hint && <p className="text-xs text-fg-3">{hint}</p>}
    </form>
  );
}

export function LinkIssueTicket({ issueId }: { issueId: string }) {
  const { d } = useI18n();
  const { send } = useRawSend();
  return (
    <TicketNoForm
      label={d.issue.linkTicket}
      hint={d.issue.ticketNoHint}
      button={d.issue.link}
      onSend={(no) => send(issuePath(issueId, "/tickets"), { ticketNo: no.toUpperCase() })}
    />
  );
}

export function UnlinkIssueTicket({ issueId, ticketNo }: { issueId: string; ticketNo: string }) {
  const { d } = useI18n();
  const { submit, pending } = useSubmit();
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label={`${d.issue.unlink} ${ticketNo}`}
      disabled={pending}
      onClick={() => submit(issuePath(issueId, `/tickets/${encodeURIComponent(ticketNo)}`), {}, "DELETE")}
    >
      <X />
    </Button>
  );
}

/** Seperti useSubmit, tetapi mengembalikan error langsung (untuk form kecil tanpa state kolom). */
export function useRawSend() {
  const router = useRouter();
  const send = React.useCallback(
    async (path: string, body: unknown, method = "POST") => {
      const res = await apiSend(path, body, method);
      if (!res.ok) return { fields: res.fields, message: res.message };
      router.refresh();
      return null;
    },
    [router],
  );
  return { send };
}

/** Panel internal di detail tiket: Issue Induk, tiket terkait, dan gabung. */
export function RelationsPanel({ t, openIssues }: { t: TicketDetail; openIssues: Issue[] }) {
  const { d } = useI18n();
  const { send } = useRawSend();
  const { submit, pending } = useSubmit();
  const [issueErr, setIssueErr] = React.useState("");
  if (!t.permissions.issue && !t.permissions.relate) return null;
  const related = t.links.filter((l) => l.kind === "related");

  async function setIssue(next: string) {
    setIssueErr("");
    const res = next
      ? await send(issuePath(next, "/tickets"), { ticketNo: t.ticketNo })
      : t.issue
        ? await send(issuePath(t.issue.id, `/tickets/${encodeURIComponent(t.ticketNo)}`), {}, "DELETE")
        : null;
    if (res) setIssueErr(Object.values(res.fields)[0] || res.message);
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 py-4 text-sm">
        {t.permissions.issue && (
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-medium">{d.issue.panel}</h3>
              <Link href="/internal/issue" className="text-xs text-fg-2 hover:underline">
                {d.issue.newFromTicket}
              </Link>
            </div>
            {t.issue ? (
              <div className="flex items-center gap-2">
                <Link href={`/internal/issue/${t.issue.id}`} className="min-w-0 flex-1 truncate hover:underline">
                  {t.issue.title}
                </Link>
                <span className="text-xs text-fg-3">{d.issue.status[t.issue.status]}</span>
                <Button size="icon-sm" variant="ghost" aria-label={d.issue.unlink} onClick={() => setIssue("")}>
                  <X />
                </Button>
              </div>
            ) : openIssues.length > 0 ? (
              <NativeSelect aria-label={d.issue.panel} value="" onChange={(e) => setIssue(e.target.value)}>
                <option value="">{d.issue.choose}</option>
                {openIssues.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
              </NativeSelect>
            ) : (
              <p className="text-xs text-fg-3">{d.issue.noneOpen}</p>
            )}
            {issueErr && <p className="text-xs text-fg">{issueErr}</p>}
          </section>
        )}

        {t.permissions.relate && (
          <section className="flex flex-col gap-2 border-t border-line pt-3">
            <h3 className="font-medium">{d.rel.related}</h3>
            {related.map((l) => (
              <div key={l.ticketNo} className="flex items-center gap-2">
                <Link href={`/internal/tiket/${l.ticketNo}`} className="min-w-0 flex-1 truncate hover:underline">
                  <TicketNo>{l.ticketNo}</TicketNo> <span className="text-xs">{l.title}</span>
                </Link>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`${d.rel.remove} ${l.ticketNo}`}
                  disabled={pending}
                  onClick={() => submit(ticketPath(t.ticketNo, `/links/${encodeURIComponent(l.ticketNo)}`), {}, "DELETE")}
                >
                  <X />
                </Button>
              </div>
            ))}
            <TicketNoForm
              label={d.rel.addRelated}
              hint={d.rel.relatedHint}
              button={d.issue.link}
              onSend={(no) => send(ticketPath(t.ticketNo, "/links"), { ticketNo: no })}
            />
          </section>
        )}

        {t.permissions.merge && (
          <section className="border-t border-line pt-3">
            <MergeDialog ticketNo={t.ticketNo} />
          </section>
        )}
      </CardContent>
    </Card>
  );
}

function MergeDialog({ ticketNo }: { ticketNo: string }) {
  const { d } = useI18n();
  const r = d.rel;
  const [open, setOpen] = React.useState(false);
  const { submit, pending, fields, message, control, reset } = useSubmit();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const res = await submit(ticketPath(ticketNo, "/merge"), {
      into: String(f.get("into") ?? "").trim().toUpperCase(),
      note: String(f.get("note") ?? "").trim(),
    });
    if (res) setOpen(false);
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
        <Button size="sm" className="w-full">
          <GitMerge />
          {r.merge}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <form onSubmit={onSubmit} noValidate>
          <DialogBody>
            <DialogTitle>{r.mergeTitle}</DialogTitle>
            <DialogDescription>{r.mergeHint}</DialogDescription>
            <FormMessage text={message} />
            <Field label={r.into} htmlFor="into" error={fields.into}>
              <Input name="into" className="font-mono uppercase" placeholder="UJ-0012" {...control("into")} />
            </Field>
            <Field label={r.mergeNote} htmlFor="note" error={fields.note} optional>
              <Textarea name="note" rows={3} {...control("note")} />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="submit" variant="primary" disabled={pending}>
              <Link2 />
              {r.mergeDo}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
