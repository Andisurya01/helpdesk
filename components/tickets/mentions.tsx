"use client";

import * as React from "react";
import { useI18n } from "@/components/app/i18n";
import { Avatar } from "@/components/ui/avatar";
import type { Option } from "@/lib/tickets";
import { cn } from "@/lib/utils";

/** Teks "@kata" tepat sebelum kursor (boleh berisi spasi, mis. "@Budi D"), atau null bila bukan mention. */
function activeQuery(text: string, caret: number): { start: number; query: string } | null {
  const before = text.slice(0, caret);
  const at = before.lastIndexOf("@");
  if (at < 0 || (at > 0 && !/\s/.test(before[at - 1]))) return null;
  const query = before.slice(at + 1);
  if (query.length > 30 || /[\n@]/.test(query) || /\s{2}/.test(query)) return null;
  return { start: at, query };
}

/** ID orang yang dipilih dan namanya masih tertulis "@Nama" di teks (sama dengan aturan server). */
export function mentionedIds(body: string, picked: Option[]) {
  const lower = body.toLowerCase();
  return picked.filter((p) => lower.includes("@" + p.name.toLowerCase())).map((p) => p.id);
}

/**
 * Saran @nama untuk textarea catatan internal. Ketik "@" lalu nama; pilih dengan klik, Enter, atau Tab.
 * Mengembalikan props tambahan untuk textarea dan daftar saran yang ditaruh di bawahnya.
 */
export function useMentions({
  people,
  value,
  setValue,
  enabled,
}: {
  people: Option[];
  value: string;
  setValue: (v: string) => void;
  enabled: boolean;
}) {
  const ref = React.useRef<HTMLTextAreaElement>(null);
  const listId = React.useId();
  const { d } = useI18n();
  const [state, setState] = React.useState<{ start: number; query: string } | null>(null);
  const [active, setActive] = React.useState(0);
  const [picked, setPicked] = React.useState<Option[]>([]);

  const matches = React.useMemo(() => {
    if (!state) return [];
    const q = state.query.toLowerCase();
    return people
      .filter((p) => p.name.toLowerCase().includes(q))
      .sort((a, b) => Number(!a.name.toLowerCase().startsWith(q)) - Number(!b.name.toLowerCase().startsWith(q)))
      .slice(0, 6);
  }, [people, state]);
  const open = enabled && state !== null && matches.length > 0;

  function sync(el: HTMLTextAreaElement) {
    setState(enabled ? activeQuery(el.value, el.selectionStart) : null);
    setActive(0);
  }

  function pick(p: Option) {
    if (!state || !ref.current) return;
    const caret = state.start + 1 + state.query.length;
    const insert = `@${p.name} `;
    const next = value.slice(0, state.start) + insert + value.slice(caret);
    setValue(next);
    setPicked((list) => (list.some((x) => x.id === p.id) ? list : [...list, p]));
    setState(null);
    const pos = state.start + insert.length;
    requestAnimationFrame(() => {
      ref.current?.focus();
      ref.current?.setSelectionRange(pos, pos);
    });
  }

  const textareaProps = {
    ref,
    role: enabled ? "combobox" : undefined,
    "aria-autocomplete": enabled ? ("list" as const) : undefined,
    "aria-expanded": enabled ? open : undefined,
    "aria-controls": open ? listId : undefined,
    "aria-activedescendant": open ? `${listId}-${active}` : undefined,
    onSelect: (e: React.SyntheticEvent<HTMLTextAreaElement>) => sync(e.currentTarget),
    onBlur: () => setTimeout(() => setState(null), 120),
    /** true = tombol sudah ditangani saran mention. */
    onMentionKey: (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (!open) return false;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
        return true;
      }
      if ((e.key === "Enter" && !e.ctrlKey && !e.metaKey) || e.key === "Tab") {
        e.preventDefault();
        pick(matches[active]);
        return true;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        setState(null);
        return true;
      }
      return false;
    },
  };

  const list = open ? (
    <ul id={listId} role="listbox" aria-label={d.ticket.mentionList} className="flex flex-col gap-0.5 rounded-md border border-line bg-raised p-1 shadow-md">
      {matches.map((p, i) => (
        <li
          key={p.id}
          id={`${listId}-${i}`}
          role="option"
          aria-selected={i === active}
          onMouseDown={(e) => {
            e.preventDefault();
            pick(p);
          }}
          onMouseEnter={() => setActive(i)}
          className={cn("flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm", i === active && "bg-hover")}
        >
          <Avatar name={p.name} />
          {p.name}
        </li>
      ))}
    </ul>
  ) : null;

  return {
    textareaProps,
    list,
    mentions: () => mentionedIds(value, picked),
    reset: () => setPicked([]),
  };
}

/** Isi catatan dengan "@Nama" yang di-mention ditebalkan. */
export function MentionText({ body, names }: { body: string; names: string[] }) {
  if (names.length === 0) return <>{body}</>;
  const escaped = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).sort((a, b) => b.length - a.length);
  const re = new RegExp(`(@(?:${escaped.join("|")}))`, "gi");
  return (
    <>
      {body.split(re).map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="rounded bg-hover px-0.5 font-medium text-fg">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  );
}
