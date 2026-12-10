// Editor coretan screenshot: panah, kotak, teks, blur — perilaku sama dengan components/tickets/annotate.tsx
// (blur dipikselasi lebih dulu, coretan merah bergaris putih). Hasil coretan menggantikan gambar asli.
import type { Texts } from "./i18n";
import { h, trapFocus } from "./dom";

export type Tool = "arrow" | "box" | "text" | "blur";
export type Shape = { tool: Tool; x1: number; y1: number; x2: number; y2: number; text?: string };

const INK = "#e11d48";

export function openAnnotator(host: ShadowRoot, t: Texts, img: HTMLImageElement, initial: Shape[]): Promise<Shape[] | null> {
  return new Promise((resolve) => {
    const shapes = initial.slice();
    let draft: Shape | null = null;
    let tool: Tool = "arrow";
    const prevFocus = host.activeElement as HTMLElement | null;

    const canvas = h("canvas", { width: img.naturalWidth, height: img.naturalHeight, "aria-label": t.annTitle }) as HTMLCanvasElement;
    const ctx = canvas.getContext("2d")!;
    const textInput = h("input", { type: "text", placeholder: t.textPh, "aria-label": t.text, maxlength: "80", hidden: true }) as HTMLInputElement;
    const note = h("p", { class: "note", hidden: true }, t.blurNote);
    const useBtn = h("button", { type: "button", class: "btn primary sm" }, t.use) as HTMLButtonElement;
    const undoBtn = h("button", { type: "button", class: "btn ghost sm" }, t.undo) as HTMLButtonElement;
    const cancelBtn = h("button", { type: "button", class: "btn ghost sm" }, t.cancel);
    const toolBtns = (["arrow", "box", "text", "blur"] as Tool[]).map((k) => {
      const b = h("button", { type: "button", class: "btn sm", "aria-pressed": String(k === tool) }, t[k]) as HTMLButtonElement;
      b.addEventListener("click", () => {
        tool = k;
        toolBtns.forEach((x, i) => x.setAttribute("aria-pressed", String(["arrow", "box", "text", "blur"][i] === k)));
        textInput.hidden = k !== "text";
        canvas.style.cursor = k === "text" ? "text" : "crosshair";
        if (k === "text") textInput.focus();
      });
      return b;
    });

    const titleId = "hd-ann-title";
    const el = h(
      "div",
      { class: "ann", role: "dialog", "aria-modal": "true", "aria-labelledby": titleId },
      h("div", { class: "bar" }, h("h2", { id: titleId }, t.annTitle), h("div", { role: "toolbar", "aria-label": t.tools, class: "acts" }, ...toolBtns), textInput, h("div", { class: "end" }, undoBtn, cancelBtn, useBtn)),
      h("div", { class: "stage" }, canvas),
      note,
    );

    const redraw = () => {
      render(ctx, img, canvas.width, canvas.height, draft ? [...shapes, draft] : shapes);
      undoBtn.disabled = shapes.length === 0;
      note.hidden = !shapes.some((s) => s.tool === "blur");
    };

    const point = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      return { x: ((e.clientX - r.left) / r.width) * canvas.width, y: ((e.clientY - r.top) / r.height) * canvas.height };
    };
    canvas.addEventListener("pointerdown", (e) => {
      const p = point(e);
      if (tool === "text") {
        const txt = textInput.value.trim();
        if (txt) {
          shapes.push({ tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y, text: txt });
          textInput.value = "";
          redraw();
        } else textInput.focus();
        return;
      }
      canvas.setPointerCapture(e.pointerId);
      draft = { tool, x1: p.x, y1: p.y, x2: p.x, y2: p.y };
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!draft) return;
      const p = point(e);
      draft.x2 = p.x;
      draft.y2 = p.y;
      redraw();
    });
    const end = () => {
      if (draft && Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1) > 4) shapes.push(draft);
      draft = null;
      redraw();
    };
    canvas.addEventListener("pointerup", end);
    canvas.addEventListener("pointercancel", end);

    const release = trapFocus(el);
    const close = (result: Shape[] | null) => {
      release();
      el.remove();
      prevFocus?.focus();
      resolve(result);
    };
    el.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        close(null);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z" && e.target !== textInput) {
        e.preventDefault();
        shapes.pop();
        redraw();
      }
    });
    undoBtn.addEventListener("click", () => {
      shapes.pop();
      redraw();
    });
    cancelBtn.addEventListener("click", () => close(null));
    useBtn.addEventListener("click", () => close(shapes));

    host.querySelector(".root")!.appendChild(el);
    redraw();
    toolBtns[0].focus();
  });
}

/** Gambar screenshot + coretan ke canvas baru lalu jadikan Blob. */
export function renderToBlob(img: HTMLImageElement, shapes: Shape[], type: string, quality?: number): Promise<Blob | null> {
  const c = document.createElement("canvas");
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  render(c.getContext("2d")!, img, c.width, c.height, shapes);
  return new Promise((res) => c.toBlob(res, type, quality));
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
  strokeTwice(ctx, unit, () => {
    ctx.beginPath();
    ctx.moveTo(s.x1, s.y1);
    ctx.lineTo(s.x2, s.y2);
    ctx.moveTo(s.x2, s.y2);
    ctx.lineTo(s.x2 - head * Math.cos(angle - Math.PI / 6), s.y2 - head * Math.sin(angle - Math.PI / 6));
    ctx.moveTo(s.x2, s.y2);
    ctx.lineTo(s.x2 - head * Math.cos(angle + Math.PI / 6), s.y2 - head * Math.sin(angle + Math.PI / 6));
    ctx.stroke();
  });
}

/** Pikselasi area: diperkecil lalu diperbesar tanpa penghalusan, sehingga isi aslinya tidak bisa dibaca. */
function pixelate(ctx: CanvasRenderingContext2D, s: Shape, block: number) {
  const x = Math.round(Math.min(s.x1, s.x2));
  const y = Math.round(Math.min(s.y1, s.y2));
  const w = Math.round(Math.abs(s.x2 - s.x1));
  const hgt = Math.round(Math.abs(s.y2 - s.y1));
  if (w < 2 || hgt < 2) return;
  const small = document.createElement("canvas");
  small.width = Math.max(1, Math.ceil(w / block));
  small.height = Math.max(1, Math.ceil(hgt / block));
  const sctx = small.getContext("2d");
  if (!sctx) return;
  sctx.drawImage(ctx.canvas, x, y, w, hgt, 0, 0, small.width, small.height);
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(small, 0, 0, small.width, small.height, x, y, w, hgt);
  ctx.imageSmoothingEnabled = smooth;
}
