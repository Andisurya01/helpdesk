"use client";

import * as React from "react";
import { ArrowUpRight, Droplet, Square, Type, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/overlay";
import { useI18n } from "@/components/app/i18n";
import { cn } from "@/lib/utils";

type Tool = "arrow" | "box" | "text" | "blur";
type Shape = { tool: Tool; x1: number; y1: number; x2: number; y2: number; text?: string };

// Warna coretan: merah terang supaya terlihat di hampir semua screenshot; garis putih tipis di bawahnya
// menjaga kontras di latar gelap.
const INK = "#e11d48";
const MAX_SIDE = 2400;

/**
 * Coret screenshot sebelum diunggah (PRD: Coretan di screenshot): panah, kotak, teks, dan blur.
 * Hasilnya PNG baru yang menggantikan file asli, jadi gambar asli tidak ikut terkirim.
 */
export function AnnotateDialog({
  file,
  open,
  onOpenChange,
  onSave,
}: {
  file: File;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (file: File) => void;
}) {
  const { d } = useI18n();
  const a = d.annotate;
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const [img, setImg] = React.useState<HTMLImageElement | null>(null);
  const [scale, setScale] = React.useState(1);
  const [tool, setTool] = React.useState<Tool>("arrow");
  const [text, setText] = React.useState("");
  const [shapes, setShapes] = React.useState<Shape[]>([]);
  const [draft, setDraft] = React.useState<Shape | null>(null);

  // Muat gambar saat dialog dibuka.
  React.useEffect(() => {
    if (!open) return;
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      setScale(Math.min(1, MAX_SIDE / Math.max(el.naturalWidth, el.naturalHeight)));
      setImg(el);
    };
    el.src = url;
    return () => URL.revokeObjectURL(url);
  }, [open, file]);

  // Gambar ulang setiap ada perubahan.
  React.useEffect(() => {
    const c = canvas.current;
    if (!c || !img) return;
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    if (c.width !== w) c.width = w;
    if (c.height !== h) c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    render(ctx, img, w, h, draft ? [...shapes, draft] : shapes);
  }, [img, scale, shapes, draft]);

  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const c = canvas.current!;
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  }

  function onDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const p = point(e);
    if (tool === "text") {
      const t = text.trim();
      if (t) setShapes((s) => [...s, { tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y, text: t }]);
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraft({ tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y });
  }

  function onMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!draft) return;
    const p = point(e);
    setDraft({ ...draft, x2: p.x, y2: p.y });
  }

  function onUp() {
    if (!draft) return;
    if (Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1) > 4) setShapes((s) => [...s, draft]);
    setDraft(null);
  }

  function save() {
    const c = canvas.current;
    if (!c) return;
    c.toBlob((blob) => {
      if (!blob) return;
      const base = file.name.replace(/\.[^.]+$/, "");
      onSave(new File([blob], `${base}-${a.suffix}.png`, { type: "image/png" }));
      setShapes([]);
      onOpenChange(false);
    }, "image/png");
  }

  const tools: { key: Tool; label: string; icon: React.ReactNode }[] = [
    { key: "arrow", label: a.arrow, icon: <ArrowUpRight /> },
    { key: "box", label: a.box, icon: <Square /> },
    { key: "text", label: a.text, icon: <Type /> },
    { key: "blur", label: a.blur, icon: <Droplet /> },
  ];

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!o) setShapes([]);
        onOpenChange(o);
      }}
    >
      <DialogContent className="sm:max-w-4xl">
        <DialogBody>
          <DialogTitle>{a.title}</DialogTitle>
          <DialogDescription>{a.hint}</DialogDescription>
          <div role="toolbar" aria-label={a.tools} className="flex flex-wrap items-center gap-1.5">
            {tools.map((t) => (
              <Button key={t.key} type="button" size="sm" variant={tool === t.key ? "primary" : "ghost"} aria-pressed={tool === t.key} onClick={() => setTool(t.key)}>
                {t.icon}
                {t.label}
              </Button>
            ))}
            {tool === "text" && (
              <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={a.textPlaceholder} aria-label={a.text} className="h-control-sm w-44" maxLength={80} />
            )}
            <Button type="button" size="sm" variant="ghost" className="ml-auto" disabled={shapes.length === 0} onClick={() => setShapes((s) => s.slice(0, -1))}>
              <Undo2 />
              {a.undo}
            </Button>
          </div>
          <div className="max-h-[60vh] overflow-auto rounded-md border border-line bg-sunken">
            <canvas
              ref={canvas}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={() => setDraft(null)}
              className={cn("block h-auto max-w-full touch-none", tool === "text" ? "cursor-text" : "cursor-crosshair")}
              aria-label={a.canvas}
            />
          </div>
          {shapes.some((s) => s.tool === "blur") && <p className="text-xs text-fg-2">{a.blurNote}</p>}
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            {d.common.cancel}
          </Button>
          <Button type="button" variant="primary" disabled={!img || shapes.length === 0} onClick={save}>
            {a.use}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function render(ctx: CanvasRenderingContext2D, img: HTMLImageElement, w: number, h: number, shapes: Shape[]) {
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const unit = Math.max(2, Math.round(Math.max(w, h) / 400));
  // Blur dulu supaya coretan lain tetap terlihat di atasnya.
  for (const s of shapes.filter((x) => x.tool === "blur")) pixelate(ctx, s, unit * 6);
  for (const s of shapes) {
    if (s.tool === "box") strokeTwice(ctx, unit, () => ctx.strokeRect(Math.min(s.x1, s.x2), Math.min(s.y1, s.y2), Math.abs(s.x2 - s.x1), Math.abs(s.y2 - s.y1)));
    if (s.tool === "arrow") arrow(ctx, s, unit);
    if (s.tool === "text" && s.text) {
      ctx.font = `600 ${unit * 9}px system-ui, sans-serif`;
      ctx.textBaseline = "top";
      ctx.lineWidth = unit * 1.5;
      ctx.strokeStyle = "#fff";
      ctx.lineJoin = "round";
      ctx.strokeText(s.text, s.x1, s.y1);
      ctx.fillStyle = INK;
      ctx.fillText(s.text, s.x1, s.y1);
    }
  }
}

/** Garis putih tebal lalu garis merah di atasnya: terlihat di latar terang dan gelap. */
function strokeTwice(ctx: CanvasRenderingContext2D, unit: number, draw: () => void) {
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineWidth = unit * 2.5;
  draw();
  ctx.strokeStyle = INK;
  ctx.lineWidth = unit * 1.25;
  draw();
}

function arrow(ctx: CanvasRenderingContext2D, s: Shape, unit: number) {
  const angle = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
  const head = unit * 7;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.moveTo(s.x2, s.y2);
    ctx.lineTo(s.x2 - head * Math.cos(angle - Math.PI / 6), s.y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(s.x2, s.y2);
    ctx.lineTo(s.x2 - head * Math.cos(angle + Math.PI / 6), s.y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  };
  strokeTwice(ctx, unit, path);
}

/** Pikselasi area: diperkecil lalu diperbesar tanpa penghalusan, sehingga isi aslinya tidak bisa dibaca. */
function pixelate(ctx: CanvasRenderingContext2D, s: Shape, block: number) {
  const x = Math.round(Math.min(s.x1, s.x2));
  const y = Math.round(Math.min(s.y1, s.y2));
  const w = Math.round(Math.abs(s.x2 - s.x1));
  const h = Math.round(Math.abs(s.y2 - s.y1));
  if (w < 2 || h < 2) return;
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.ceil(w / block));
  small.height = Math.max(1, Math.ceil(h / block));
  const sctx = small.getContext("2d");
  if (!sctx) return;
  sctx.drawImage(ctx.canvas, x, y, w, h, 0, 0, small.width, small.height);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, h);
  ctx.imageSmoothingEnabled = smooth;
}
