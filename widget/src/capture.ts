import { domToCanvas } from "modern-screenshot";

/** Penanda sementara di halaman asli; ikut tersalin ke klon lalu dibaca onCloneEachNode. Dihapus begitu selesai. */
const SHIFT_ATTR = "data-hd-shift";

/**
 * Screenshot area yang sedang terlihat (viewport). Widget sendiri dikecualikan dari gambar.
 *
 * Klon di dalam gambar tidak bisa digulir, jadi posisi gulir (halaman dan wadah di dalamnya) ditiru dengan transform.
 * Akibatnya elemen fixed/sticky ikut tergeser; markPinned menghitung letak aslinya supaya header, modal, dan sidebar
 * tampil di tempat yang dilihat pengguna.
 */
export async function captureViewport(host: HTMLElement | null): Promise<HTMLImageElement> {
  const de = document.documentElement;
  const bg = getComputedStyle(document.body).backgroundColor;
  const unmark = markPinned(host);
  let canvas: HTMLCanvasElement;
  try {
    canvas = await domToCanvas(de, {
      width: window.innerWidth,
      height: window.innerHeight,
      scale: Math.min(window.devicePixelRatio || 1, 2),
      backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" ? bg : getComputedStyle(de).backgroundColor || "#ffffff",
      features: { restoreScrollPosition: true },
      filter: (node) => node !== host,
      onCloneEachNode: applyShift,
      timeout: 15000,
    });
  } finally {
    unmark();
  }
  const src = canvas.toDataURL("image/png");
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

const scrolled = (el: Element | null) => !!el && (el.scrollTop !== 0 || el.scrollLeft !== 0);
const px = (v: string) => parseFloat(v) || 0;

/** Tandai elemen fixed/sticky dengan letak penggantinya; mengembalikan fungsi untuk menghapus tanda. */
function markPinned(host: HTMLElement | null): () => void {
  const fixed: HTMLElement[] = [];
  const sticky: HTMLElement[] = [];
  for (const el of Array.from(document.body.querySelectorAll<HTMLElement>("*"))) {
    if (el === host || !(el instanceof HTMLElement)) continue;
    const pos = getComputedStyle(el).position;
    if (pos === "fixed") fixed.push(el);
    else if (pos === "sticky") sticky.push(el);
  }

  const marks = new Map<HTMLElement, string>();
  for (const el of fixed) {
    const anchor = movedAncestor(el);
    if (!anchor) continue;
    const s = getComputedStyle(el);
    const box = anchor.getBoundingClientRect();
    // Anak langsung wadah yang digulir juga digeser pustaka, jadi dikembalikan dulu.
    const own = el.parentElement;
    const left = px(s.left) - box.left - anchor.clientLeft + (own?.scrollLeft ?? 0);
    const top = px(s.top) - box.top - anchor.clientTop + (own?.scrollTop ?? 0);
    marks.set(el, `absolute,${left},${top}`);
  }
  for (const [el, d] of stickyShift(sticky)) marks.set(el, `relative,${d.x},${d.y}`);

  marks.forEach((v, el) => {
    // Saudara di wadah yang digulir ikut diberi transform dan akan menimpa elemen ini bila z-index-nya auto.
    const lift = scrolled(el.parentElement) && getComputedStyle(el).zIndex === "auto";
    el.setAttribute(SHIFT_ATTR, lift ? `${v},1` : v);
  });
  return () => marks.forEach((_, el) => el.removeAttribute(SHIFT_ATTR));
}

/** Leluhur terdekat yang di klon mendapat transform gulir (menjadi acuan elemen fixed); null = tidak perlu digeser. */
function movedAncestor(el: HTMLElement): HTMLElement | null {
  let anchor: HTMLElement | null = null;
  for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
    const s = getComputedStyle(a);
    // Sudah menjadi acuan fixed di halaman asli: klon mengikuti letaknya sendiri.
    if (s.transform !== "none" || s.filter !== "none" || s.perspective !== "none") return null;
    if (!anchor && scrolled(a.parentElement)) anchor = a;
  }
  return anchor;
}

/** Selisih letak sticky sekarang terhadap letak alaminya (diukur tanpa sempat tergambar di layar). */
function stickyShift(els: HTMLElement[]): Map<HTMLElement, { x: number; y: number }> {
  const out = new Map<HTMLElement, { x: number; y: number }>();
  if (!els.length) return out;
  const now = els.map((el) => el.getBoundingClientRect());
  const old = els.map((el) => [el.style.getPropertyValue("position"), el.style.getPropertyPriority("position")]);
  els.forEach((el) => el.style.setProperty("position", "static", "important"));
  const natural = els.map((el) => el.getBoundingClientRect());
  els.forEach((el, i) => {
    if (old[i][0]) el.style.setProperty("position", old[i][0], old[i][1]);
    else el.style.removeProperty("position");
    if (!el.getAttribute("style")) el.removeAttribute("style");
  });
  els.forEach((el, i) => {
    let x = now[i].left - natural[i].left;
    let y = now[i].top - natural[i].top;
    // Sticky di dalam sticky: geseran induknya sudah ikut terbawa.
    for (let a = el.parentElement; a; a = a.parentElement) {
      const p = els.indexOf(a);
      if (p < 0) continue;
      x -= now[p].left - natural[p].left;
      y -= now[p].top - natural[p].top;
      break;
    }
    out.set(el, { x, y });
  });
  return out;
}

function applyShift(cloned: Node) {
  if (!(cloned instanceof HTMLElement)) return;
  const v = cloned.getAttribute(SHIFT_ATTR);
  if (!v) return;
  cloned.removeAttribute(SHIFT_ATTR);
  const [position, left, top, zIndex] = v.split(",");
  const set = (k: string, val: string) => cloned.style.setProperty(k, val, "important");
  set("position", position);
  set("left", `${left}px`);
  set("top", `${top}px`);
  set("right", "auto");
  set("bottom", "auto");
  if (zIndex) set("z-index", zIndex);
}
