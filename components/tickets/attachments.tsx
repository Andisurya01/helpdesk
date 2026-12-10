"use client";

import * as React from "react";
import { FileText, Film, Paperclip, PenLine, X } from "lucide-react";
import { AnnotateDialog } from "@/components/tickets/annotate";
import { isAnnotated, markAnnotated } from "@/lib/client-api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/app/i18n";
import { ACCEPTED_EXT, MAX_FILE_MB, MAX_FILES, formatBytes, type Attachment } from "@/lib/tickets";

// ---------- memilih file ----------

/** Daftar file yang akan dikirim, dengan cek awal (jumlah, ukuran, tipe). Server tetap memeriksa ulang. */
export function useAttachments() {
  const { d } = useI18n();
  const [files, setFiles] = React.useState<File[]>([]);
  const [error, setError] = React.useState("");

  const add = React.useCallback((incoming: File[]) => {
    setError("");
    setFiles((cur) => {
      const next = [...cur];
      for (const raw of incoming) {
        // Screenshot yang ditempel bernama "image.png"; beri nama yang bisa dibedakan.
        const file =
          raw.name === "image.png" || !raw.name
            ? new File([raw], `${d.ticket.pastedName}-${new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "")}.png`, { type: raw.type })
            : raw;
        const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
        if (!ACCEPTED_EXT.includes(ext)) {
          setError(d.ticket.badType(file.name));
          continue;
        }
        if (file.size > MAX_FILE_MB * 1024 * 1024) {
          setError(d.ticket.tooBig(file.name, MAX_FILE_MB));
          continue;
        }
        if (next.length >= MAX_FILES) {
          setError(d.ticket.tooMany(MAX_FILES));
          break;
        }
        next.push(file);
      }
      return next;
    });
  }, [d]);

  const remove = (i: number) => setFiles((cur) => cur.filter((_, j) => j !== i));
  /** Ganti file (mis. dengan hasil coretan). */
  const replace = (i: number, file: File) => setFiles((cur) => cur.map((f, j) => (j === i ? file : f)));
  const clear = () => {
    setFiles([]);
    setError("");
  };

  /** Pasang di form/kotak teks: gambar dari clipboard (Ctrl+V) langsung jadi lampiran. */
  const onPaste = (e: React.ClipboardEvent) => {
    const pasted = Array.from(e.clipboardData.files);
    if (pasted.length === 0) return;
    e.preventDefault();
    add(pasted);
  };

  return { files, error, add, remove, replace, clear, onPaste, setError };
}

type AttachmentState = ReturnType<typeof useAttachments>;

/** Area tarik-lepas + tombol pilih file + daftar file terpilih. `compact` untuk kolom balas. */
export function AttachmentPicker({ state, compact, serverError }: { state: AttachmentState; compact?: boolean; serverError?: string }) {
  const { d } = useI18n();
  const input = React.useRef<HTMLInputElement>(null);
  const [over, setOver] = React.useState(false);
  const [editing, setEditing] = React.useState<number | null>(null);
  const error = serverError || state.error;

  return (
    <div className="flex flex-col gap-2">
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={ACCEPTED_EXT.join(",")}
        onChange={(e) => {
          state.add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      {compact ? (
        <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => input.current?.click()}>
          <Paperclip />
          {d.ticket.attach}
        </Button>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            state.add(Array.from(e.dataTransfer.files));
          }}
          className={cn(
            "flex flex-col items-center gap-2 rounded-lg border border-dashed border-line-strong px-4 py-6 text-center text-sm",
            over ? "bg-hover" : "bg-sunken",
          )}
        >
          <Paperclip className="size-5 text-fg-3" />
          <p>
            {d.ticket.dropHint} <kbd className="rounded border border-line px-1 font-mono text-xs">Ctrl+V</kbd>, {d.ticket.dropOr}{" "}
            <button type="button" className="underline underline-offset-2" onClick={() => input.current?.click()}>
              {d.ticket.chooseFile}
            </button>
            .
          </p>
          <p className="text-xs text-fg-3">
            {d.ticket.fileRules(MAX_FILES, MAX_FILE_MB)}
          </p>
        </div>
      )}
      {state.files.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label={d.ticket.filesToSend}>
          {state.files.map((f, i) => (
            <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-md border border-line bg-surface py-1 pl-1 pr-1 text-xs">
              <FileThumb file={f} />
              <span className="max-w-44 truncate">{f.name}</span>
              <span className="text-fg-3">{formatBytes(f.size)}</span>
              {ANNOTATABLE.includes(f.type) && (
                <Button type="button" size="sm" variant="ghost" className="h-7 px-2" onClick={() => setEditing(i)}>
                  <PenLine />
                  {isAnnotated(f) ? d.annotate.again : d.annotate.open}
                </Button>
              )}
              <Button type="button" size="icon-sm" variant="ghost" aria-label={d.ticket.remove(f.name)} onClick={() => state.remove(i)}>
                <X />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {error && (
        <p id="files" role="alert" tabIndex={-1} className="text-xs text-fg">
          {error}
        </p>
      )}
      {editing !== null && state.files[editing] && (
        <AnnotateDialog
          file={state.files[editing]}
          open
          onOpenChange={(o) => !o && setEditing(null)}
          onSave={(file) => {
            markAnnotated(file);
            state.replace(editing, file);
          }}
        />
      )}
    </div>
  );
}

const ANNOTATABLE = ["image/png", "image/jpeg", "image/webp"];

function FileThumb({ file }: { file: File }) {
  const [src, setSrc] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    const frame = requestAnimationFrame(() => setSrc(url));
    return () => {
      cancelAnimationFrame(frame);
      URL.revokeObjectURL(url);
    };
  }, [file]);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- pratinjau lokal dari object URL, bukan gambar yang perlu dioptimasi
    return <img src={src} alt="" className="size-7 rounded object-cover" />;
  }
  return <FileIcon mime={file.type} />;
}

function FileIcon({ mime }: { mime: string }) {
  const Icon = mime.startsWith("video/") ? Film : FileText;
  return (
    <span className="grid size-7 place-items-center rounded bg-sunken text-fg-2">
      <Icon className="size-4" />
    </span>
  );
}

// ---------- menampilkan lampiran ----------

/** Lampiran tiket/pesan: gambar sebagai thumbnail, file lain sebagai tautan unduh. */
export function AttachmentList({ items }: { items: Attachment[] }) {
  if (items.length === 0) return null;
  const images = items.filter((a) => a.mimeType.startsWith("image/"));
  const others = items.filter((a) => !a.mimeType.startsWith("image/"));
  return (
    <div className="flex flex-col gap-2">
      {images.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {images.map((a) => (
            <a
              key={a.id}
              href={a.url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-md border border-line bg-sunken hover:border-line-strong"
              title={`${a.fileName} · ${formatBytes(a.size)}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- disajikan API lewat URL bertanda tangan yang berganti, tidak cocok untuk next/image */}
              <img src={a.url} alt={a.fileName} loading="lazy" className="h-28 max-w-56 object-contain" />
            </a>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {others.map((a) => (
            <li key={a.id}>
              <a
                href={a.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-md border border-line bg-surface py-1 pl-1 pr-2 text-xs hover:border-line-strong"
              >
                <FileIcon mime={a.mimeType} />
                <span className="max-w-56 truncate">{a.fileName}</span>
                <span className="text-fg-3">{formatBytes(a.size)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
