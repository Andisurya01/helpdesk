"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { MoreHorizontal } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { NativeSelect, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/overlay";
import { PriorityIndicator, SlaBadge, TicketNo } from "@/components/app/ticket-bits";
import { useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";
import { WAITING_CLIENT, type Board, type BoardItem } from "@/lib/board";
import { statusDisplay, type TicketStatus } from "@/lib/ticket-status";
import { cn } from "@/lib/utils";

type Filter = { org: string; product: string; assignee: string };
type Pending = { item: BoardItem; to: TicketStatus; error?: string };

/** Perpindahan yang perlu keterangan atau pilihan sebelum dikirim. */
function needsDialog(from: TicketStatus, to: TicketStatus) {
  return to === "cancelled" || to === "need_info" || (from === "estimating" && to === "in_progress");
}

/**
 * Papan Kanban. Pindah kolom memakai POST /tickets/:no/status (aturan, SLA, notifikasi tetap berlaku);
 * setelah berhasil halaman dimuat ulang (router.refresh) dan notifikasi menyegarkan layar user lain.
 */
export function KanbanBoard({ board, filter }: { board: Board; filter: Filter }) {
  const { d, locale } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const label = (s: TicketStatus) => statusDisplay(s, "internal", locale).label;

  // Status sementara (optimistis) per tiket; berlaku hanya untuk data papan yang sedang tampil.
  const [local, setLocal] = React.useState<{ board: Board; status: Record<string, TicketStatus> }>({ board, status: {} });
  const overrides = local.board === board ? local.status : {};
  const statusOf = (it: BoardItem) => overrides[it.ticketNo] ?? it.status;

  const [drag, setDrag] = React.useState<BoardItem | null>(null);
  const [over, setOver] = React.useState<TicketStatus | null>(null);
  const [dialog, setDialog] = React.useState<Pending | null>(null);
  const [message, setMessage] = React.useState<{ text: string; error?: boolean } | null>(null);

  const allowed = (it: BoardItem, to: TicketStatus) => (board.transitions[statusOf(it)] ?? []).includes(to);

  function go(next: Partial<Filter>) {
    const p = new URLSearchParams(Object.entries({ ...filter, ...next }).filter(([, v]) => v));
    router.push(p.size ? `${pathname}?${p}` : pathname);
  }

  async function send(item: BoardItem, to: TicketStatus, note = "", cancelReason = "") {
    const from = statusOf(item);
    setLocal({ board, status: { ...overrides, [item.ticketNo]: to } });
    const res = await apiSend(`/tickets/${encodeURIComponent(item.ticketNo)}/status`, { status: to, note, cancelReason });
    if (!res.ok) {
      setLocal((l) => ({ board, status: { ...(l.board === board ? l.status : {}), [item.ticketNo]: from } }));
      // Catatan wajib (mis. melewati estimasi): minta lewat dialog.
      if (res.fields.note) setDialog({ item, to, error: res.fields.note });
      else setMessage({ text: res.message, error: true });
      return false;
    }
    setMessage({ text: d.board.moved(item.ticketNo, label(to)) });
    router.refresh();
    return true;
  }

  function move(item: BoardItem, to: TicketStatus) {
    const from = statusOf(item);
    if (from === to) return;
    if (!allowed(item, to)) {
      setMessage({ text: to === "awaiting_approval" ? d.board.estimateViaForm : d.board.notAllowed(label(from), label(to)), error: true });
      return;
    }
    if (needsDialog(from, to)) setDialog({ item, to });
    else void send(item, to);
  }

  const columns = board.statuses;
  const byStatus = new Map<TicketStatus, BoardItem[]>(columns.map((s) => [s, []]));
  for (const it of board.items) byStatus.get(statusOf(it))?.push(it);
  const multiOrg = board.orgs.length > 1;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {multiOrg && (
          <NativeSelect aria-label={d.board.org} className="w-auto min-w-40" value={filter.org} onChange={(e) => go({ org: e.target.value })}>
            <option value="">{d.board.allOrgs}</option>
            {board.orgs.map((o) => (
              <option key={o.id} value={o.id}>
                {o.code} · {o.name}
              </option>
            ))}
          </NativeSelect>
        )}
        {board.products.length > 1 && (
          <NativeSelect aria-label={d.board.product} className="w-auto min-w-40" value={filter.product} onChange={(e) => go({ product: e.target.value })}>
            <option value="">{d.board.allProducts}</option>
            {board.products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </NativeSelect>
        )}
        <NativeSelect aria-label={d.board.assignee} className="w-auto min-w-40" value={filter.assignee} onChange={(e) => go({ assignee: e.target.value })}>
          <option value="">{d.board.allAssignees}</option>
          <option value="me">{d.board.mine}</option>
          <option value="none">{d.board.unassigned}</option>
          {board.assignees.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </NativeSelect>
        <p aria-live="polite" className={cn("text-sm", message?.error ? "text-fg" : "text-fg-2")}>
          {message?.text}
        </p>
      </div>

      {board.truncated && <Banner variant="quiet">{d.board.truncated(board.items.length)}</Banner>}

      <div className="relative -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 md:mx-0 md:snap-none md:px-0">
        {columns.map((s) => {
          const items = byStatus.get(s) ?? [];
          const waiting = WAITING_CLIENT.includes(s);
          const canDrop = drag !== null && allowed(drag, s);
          return (
            <section
              key={s}
              aria-label={`${label(s)} (${items.length})`}
              onDragOver={(e) => {
                if (!canDrop) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (over !== s) setOver(s);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver((o) => (o === s ? null : o));
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(null);
                if (drag) move(drag, s);
                setDrag(null);
              }}
              className={cn(
                "flex w-[85vw] max-w-80 shrink-0 snap-start flex-col rounded-lg border border-line bg-sunken sm:w-72",
                drag && !canDrop && statusOf(drag) !== s && "opacity-50",
                over === s && "border-line-strong bg-hover",
              )}
            >
              <header className={cn("flex items-baseline gap-2 border-b border-line px-3 py-2", waiting && "text-fg-2")}>
                <h2 className="text-sm font-medium">{label(s)}</h2>
                <span className="font-mono text-xs tabular text-fg-3">{items.length}</span>
                {(waiting || s === "resolved") && (
                  <span className="ml-auto truncate text-xs text-fg-3">{s === "resolved" ? d.board.resolvedHint : d.board.waitingClient}</span>
                )}
              </header>
              <ul className={cn("flex min-h-24 flex-col gap-2 p-2", waiting && "opacity-80")}>
                {items.length === 0 && <li className="px-1 py-3 text-center text-xs text-fg-3">{d.board.empty}</li>}
                {items.map((it) => (
                  <Card
                    key={it.ticketNo}
                    item={it}
                    status={statusOf(it)}
                    targets={board.transitions[statusOf(it)] ?? []}
                    dragging={drag?.ticketNo === it.ticketNo}
                    onDragStart={() => setDrag(it)}
                    onDragEnd={() => {
                      setDrag(null);
                      setOver(null);
                    }}
                    onMove={(to) => move(it, to)}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <MoveDialog pending={dialog} onClose={() => setDialog(null)} onSubmit={send} />
    </div>
  );
}

function Card({
  item,
  status,
  targets,
  dragging,
  onDragStart,
  onDragEnd,
  onMove,
}: {
  item: BoardItem;
  status: TicketStatus;
  targets: TicketStatus[];
  dragging: boolean;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (to: TicketStatus) => void;
}) {
  const { d, locale } = useI18n();
  return (
    <li
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", item.ticketNo);
        onDragStart();
      }}
      onDragEnd={onDragEnd}
      className={cn(
        "group flex cursor-grab flex-col gap-1.5 rounded-md border border-line bg-raised p-2.5 shadow-xs active:cursor-grabbing",
        item.priority === "urgent" && "border-l-[3px] border-l-fg",
        dragging && "opacity-40",
      )}
    >
      <div className="flex items-center gap-2">
        <TicketNo>{item.ticketNo}</TicketNo>
        <PriorityIndicator priority={item.priority} />
        {item.sla && item.sla.state !== "met" && <SlaBadge sla={item.sla} compact />}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="ml-auto -my-1" aria-label={d.board.cardActions(item.ticketNo)}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>{d.board.moveTo}</DropdownMenuLabel>
            {targets.length === 0 && <p className="px-2 py-1.5 text-xs text-fg-3">{d.board.noMoves}</p>}
            {targets.map((to) => (
              <DropdownMenuItem key={to} onSelect={() => onMove(to)}>
                {statusDisplay(to, "internal", locale).label}
              </DropdownMenuItem>
            ))}
            {status === "estimating" && <p className="max-w-56 px-2 py-1.5 text-xs text-fg-3">{d.board.estimateViaForm}</p>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Link href={`/internal/tiket/${item.ticketNo}`} draggable={false} className="line-clamp-2 text-sm hover:underline focus-visible:shadow-ring rounded-sm">
        {item.title}
      </Link>
      <div className="flex items-center gap-2 text-xs text-fg-3">
        <span className="min-w-0 flex-1 truncate">
          {item.orgCode} · {item.productName}
        </span>
        {item.assignee ? (
          <span title={item.assignee.name}>
            <Avatar name={item.assignee.name} size="sm" />
          </span>
        ) : (
          <span>{d.board.unassigned}</span>
        )}
      </div>
    </li>
  );
}

function MoveDialog({
  pending,
  onClose,
  onSubmit,
}: {
  pending: Pending | null;
  onClose: () => void;
  onSubmit: (item: BoardItem, to: TicketStatus, note: string, cancelReason: string) => Promise<boolean>;
}) {
  const { d, locale } = useI18n();
  const [note, setNote] = React.useState("");
  const [reason, setReason] = React.useState("invalid");
  const [busy, setBusy] = React.useState(false);
  // Isian dikosongkan tiap kali dialog dibuka untuk perpindahan lain.
  const [shownFor, setShownFor] = React.useState<Pending | null>(null);
  if (pending !== shownFor) {
    setShownFor(pending);
    if (pending && pending.item.ticketNo !== shownFor?.item.ticketNo) {
      setNote("");
      setReason("invalid");
    }
  }
  if (!pending) return <Dialog open={false} />;
  const { item, to } = pending;
  const label = statusDisplay(to, "internal", locale).label;
  const placeholder =
    to === "need_info" ? d.ticket.questionForClient : item.status === "estimating" && to === "in_progress" ? d.estimate.skipHint : d.ticket.optionalMessage;

  return (
    <Dialog open onOpenChange={(o) => !o && !busy && onClose()}>
      <DialogContent>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            const ok = await onSubmit(item, to, note, to === "cancelled" ? reason : "");
            setBusy(false);
            if (ok) onClose();
          }}
        >
          <DialogBody>
            <DialogTitle>{d.board.dialogTitle(item.ticketNo, label)}</DialogTitle>
            <DialogDescription>{item.title}</DialogDescription>
            {to === "cancelled" && (
              <Field label={d.ticket.cancelReasonLabel} htmlFor="move-reason">
                <NativeSelect id="move-reason" value={reason} onChange={(e) => setReason(e.target.value)}>
                  {Object.entries(d.ticket.cancelReason).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </NativeSelect>
              </Field>
            )}
            <Field label={d.ticket.note} htmlFor="move-note" help={d.board.dialogHint} error={pending.error}>
              <Textarea
                id="move-note"
                rows={4}
                autoFocus
                placeholder={placeholder}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                aria-invalid={!!pending.error || undefined}
              />
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button type="button" onClick={onClose} disabled={busy}>
              {d.common.cancel}
            </Button>
            <Button type="submit" variant="primary" disabled={busy}>
              {busy ? d.board.moving : d.board.move}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
