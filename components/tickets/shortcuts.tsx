"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/badge";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/overlay";
import { useI18n } from "@/components/app/i18n";
import { apiSend } from "@/lib/client-api";

// Pintasan keyboard panel internal (PRD: R balas, N catatan internal, A ambil, J/K tiket berikut/sebelumnya).
// Tidak aktif saat mengetik (input/textarea/select/contenteditable), saat dialog/menu terbuka, atau dengan Ctrl/Alt/⌘,
// jadi tidak bentrok dengan Ctrl+K (pencarian) dan Ctrl+Enter (kirim).

/** Daftar tiket terakhir yang dibuka (urutan + alamatnya), untuk J/K di halaman detail. */
const LIST_KEY = "hd:ticket-list";
/** Event untuk composer di detail tiket: detail = "public" | "internal". */
export const COMPOSE_EVENT = "hd:compose";

function ignore(e: KeyboardEvent) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return true;
  const t = e.target as HTMLElement | null;
  if (t && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))) return true;
  return !!document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]');
}

function useKeys(handlers: Record<string, () => void>) {
  const ref = React.useRef(handlers);
  React.useEffect(() => {
    ref.current = handlers;
  });
  React.useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (ignore(e)) return;
      const key = e.key === "?" ? "?" : e.key.toLowerCase();
      const fn = ref.current[key];
      if (!fn) return;
      e.preventDefault();
      fn();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

function saveList(nos: string[]) {
  try {
    sessionStorage.setItem(LIST_KEY, JSON.stringify({ nos, href: location.pathname + location.search }));
  } catch {}
}

function readList(): { nos: string[]; href: string } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(LIST_KEY) ?? "null");
    return v && Array.isArray(v.nos) ? v : null;
  } catch {
    return null;
  }
}

/** Bantuan pintasan: tombol kecil (disembunyikan di HP) + dialog, juga dibuka dengan "?". */
function Help({ open, setOpen, context }: { open: boolean; setOpen: (o: boolean) => void; context: "list" | "detail" }) {
  const { d } = useI18n();
  const k = d.keys;
  const groups: [string, [string, string][]][] = [
    context === "detail"
      ? [k.detail, [["R", k.reply], ["N", k.note], ["A", k.take], ["J", k.next], ["K", k.prev]]]
      : [k.list, [["J", k.next], ["K", k.prev], ["Enter", k.open]]],
    [k.global, [["Ctrl K", k.search], ["?", k.help]]],
  ];
  return (
    <>
      <Button variant="ghost" size="icon-sm" className="hidden md:inline-flex" aria-label={k.button} title={`${k.button} (?)`} onClick={() => setOpen(true)}>
        <Keyboard />
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogBody>
            <DialogTitle>{k.title}</DialogTitle>
            <DialogDescription>{k.hint}</DialogDescription>
            {groups.map(([title, rows]) => (
              <section key={title} className="flex flex-col gap-1.5">
                <h3 className="text-xs text-fg-2">{title}</h3>
                <dl className="flex flex-col gap-1.5">
                  {rows.map(([key, label]) => (
                    <div key={key} className="flex items-center justify-between gap-3 text-sm">
                      <dt>{label}</dt>
                      <dd className="flex gap-1">
                        {key.split(" ").map((x) => (
                          <Kbd key={x}>{x}</Kbd>
                        ))}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ))}
          </DialogBody>
        </DialogContent>
      </Dialog>
    </>
  );
}

/**
 * Daftar tiket (Inbox): J/K memindah fokus antar baris (Enter membuka), urutan daftar disimpan
 * supaya J/K di halaman detail berpindah ke tiket berikut/sebelumnya dari daftar yang sama.
 */
export function ListShortcuts({ nos }: { nos: string[] }) {
  const [help, setHelp] = React.useState(false);
  const key = nos.join(",");
  React.useEffect(() => {
    saveList(key ? key.split(",") : []);
  }, [key]);

  function step(dir: 1 | -1) {
    const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-ticket-row]"));
    if (rows.length === 0) return;
    const i = rows.indexOf(document.activeElement as HTMLElement);
    const next = rows[i < 0 ? (dir === 1 ? 0 : rows.length - 1) : Math.min(rows.length - 1, Math.max(0, i + dir))];
    next.focus();
    next.scrollIntoView({ block: "nearest" });
  }
  useKeys({ j: () => step(1), k: () => step(-1), "?": () => setHelp(true) });
  return <Help open={help} setOpen={setHelp} context="list" />;
}

/** Detail tiket internal: R balas, N catatan internal, A ambil tiket, J/K tiket berikut/sebelumnya. */
export function DetailShortcuts({
  ticketNo,
  meId,
  assigneeId,
  canTake,
  canReply,
  canNote,
}: {
  ticketNo: string;
  meId: string;
  assigneeId: string | null;
  canTake: boolean;
  canReply: boolean;
  canNote: boolean;
}) {
  const { d } = useI18n();
  const router = useRouter();
  const [help, setHelp] = React.useState(false);
  const [msg, setMsg] = React.useState("");

  const compose = (mode: "public" | "internal") => window.dispatchEvent(new CustomEvent(COMPOSE_EVENT, { detail: mode }));

  async function take() {
    if (assigneeId === meId) return setMsg(d.keys.alreadyMine);
    if (!canTake) return;
    const res = await apiSend(`/tickets/${encodeURIComponent(ticketNo)}/assign`, { assigneeId: meId });
    setMsg(res.ok ? d.keys.taken : res.message);
    if (res.ok) router.refresh();
  }

  function step(dir: 1 | -1) {
    const list = readList();
    const i = list ? list.nos.indexOf(ticketNo) : -1;
    if (!list || i < 0) return setMsg(d.keys.noList);
    const next = list.nos[i + dir];
    if (!next) return setMsg(dir === 1 ? d.keys.last : d.keys.first);
    router.push(`/internal/tiket/${encodeURIComponent(next)}`);
  }

  useKeys({
    ...(canReply ? { r: () => compose("public") } : {}),
    ...(canReply && canNote ? { n: () => compose("internal") } : {}),
    a: () => void take(),
    j: () => step(1),
    k: () => step(-1),
    "?": () => setHelp(true),
  });

  return (
    <>
      <Help open={help} setOpen={setHelp} context="detail" />
      <p aria-live="polite" className="text-xs text-fg-2">
        {msg}
      </p>
    </>
  );
}
