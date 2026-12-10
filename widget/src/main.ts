// Widget "Laporkan Masalah" untuk produk klien (Fase 4 Tahap 2).
// Pasang: <script src="{web}/widget/v1.js" data-key="wk_…" data-api="{api}" [data-lang="id|en"] [data-button="false"] async></script>
// API JS: window.HelpdeskWidget.identify({ email, name, userHash }), .open(), .close().
// Panggilan sebelum skrip termuat bisa diantrekan lewat stub: window.HelpdeskWidget = { q: [["identify", {...}]] }.
import { domToCanvas } from "modern-screenshot";
import { openAnnotator, renderToBlob, type Shape } from "./annotate";
import { captureErrors, clientInfo } from "./context";
import { h, trapFocus } from "./dom";
import { pickLang, texts } from "./i18n";
import { CSS, ICON } from "./styles";

type Identity = { email: string; name?: string; userHash?: string };
type Config = { product: string; types: string[]; defaultType: string; lang: string; maxScreenshotMB: number };
type Shot = { img: HTMLImageElement; shapes: Shape[]; preview: string };
type QueuedCall = [string, ...unknown[]] | [string, IArguments];
type Api = {
  identify: (id?: Identity | null) => void;
  open: () => void;
  close: () => void;
  version: string;
};

declare global {
  interface Window {
    HelpdeskWidget?: Partial<Api> & { q?: QueuedCall[] };
    __hdWidgetLoaded?: boolean;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function boot() {
  if (window.__hdWidgetLoaded) return;
  window.__hdWidgetLoaded = true;
  captureErrors();

  const script = (document.currentScript as HTMLScriptElement | null) || document.querySelector<HTMLScriptElement>('script[data-key][src*="/widget/v1"]');
  const key = script?.dataset.key?.trim() || "";
  let apiBase = (script?.dataset.api || "").trim().replace(/\/+$/, "");
  if (!apiBase && script?.src) apiBase = new URL(script.src, location.href).origin;
  const lang = pickLang(script?.dataset.lang);
  const showButton = script?.dataset.button !== "false";
  const t = texts(lang);
  const url = (path: string) => `${apiBase}/widget/v1/${path}?key=${encodeURIComponent(key)}&lang=${lang}`;

  let identity: Identity | null = null;
  let config: Config | null = null;
  let wantOpen = false;
  let shadow: ShadowRoot | null = null;
  let launcher: HTMLButtonElement | null = null;
  let overlay: HTMLElement | null = null;
  let releaseTrap: (() => void) | null = null;
  let lastFocus: HTMLElement | null = null;
  let host: HTMLElement | null = null;
  let form: HTMLFormElement | null = null;
  let renderWho: (() => void) | null = null;
  let resetForm: (() => void) | null = null;

  // ---------- API publik ----------
  const api: Api = {
    version: "1",
    identify(id) {
      if (!id || typeof id.email !== "string" || !id.email.trim()) {
        identity = null;
      } else {
        identity = {
          email: id.email.trim(),
          name: typeof id.name === "string" ? id.name.trim() : undefined,
          userHash: typeof id.userHash === "string" ? id.userHash.trim() : undefined,
        };
      }
      renderWho?.();
    },
    open() {
      if (config) openPanel();
      else wantOpen = true;
    },
    close() {
      wantOpen = false;
      closePanel();
    },
  };
  const queued = window.HelpdeskWidget?.q;
  window.HelpdeskWidget = api;
  if (Array.isArray(queued)) {
    for (const call of queued) {
      const [method, ...rest] = call as [string, ...unknown[]];
      const args = rest.length === 1 && isArguments(rest[0]) ? Array.from(rest[0] as IArguments) : rest;
      const fn = (api as unknown as Record<string, unknown>)[method];
      if (typeof fn === "function") (fn as (...a: unknown[]) => void).apply(api, args);
    }
  }

  if (!key || !apiBase) return;

  // ---------- konfigurasi: gagal → tombol tidak tampil ----------
  fetch(url("config"), { credentials: "omit" })
    .then((r) => (r.ok ? r.json() : null))
    .then((c: Config | null) => {
      if (!c || !c.product) return;
      config = { ...c, types: c.types?.length ? c.types : ["bug", "question"], defaultType: c.defaultType || "bug" };
      whenBody(mount);
    })
    .catch(() => {
      /* widget tidak aktif untuk situs ini / jaringan: diam */
    });

  function mount() {
    host = document.createElement("div");
    host.setAttribute("data-helpdesk-widget", "");
    shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = CSS;
    const root = h("div", { class: "root", lang });
    shadow.append(style, root);
    if (showButton) {
      launcher = h("button", { type: "button", class: "launcher", "aria-haspopup": "dialog", html: ICON.bug }) as HTMLButtonElement;
      launcher.append(t.launcher);
      launcher.addEventListener("click", openPanel);
      root.append(launcher);
    }
    document.body.append(host);
    if (wantOpen) openPanel();
  }

  // ---------- panel + form ----------
  function openPanel() {
    wantOpen = false;
    if (!shadow || !config) return;
    if (overlay) return;
    lastFocus = (document.activeElement as HTMLElement | null) || null;
    if (!form) buildForm(config);
    renderWho?.();
    const titleId = "hd-title";
    const panel = h(
      "div",
      { class: "panel", role: "dialog", "aria-modal": "true", "aria-labelledby": titleId },
      h(
        "div",
        { class: "head" },
        h("div", {}, h("h2", { id: titleId }, t.title), h("p", {}, t.subtitle(config.product))),
        closeButton(),
      ),
      form!,
    );
    overlay = h("div", { class: "overlay" }, panel);
    overlay.addEventListener("mousedown", (e) => {
      if (e.target === overlay) closePanel();
    });
    overlay.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closePanel();
      }
    });
    shadow.querySelector(".root")!.append(overlay);
    releaseTrap = trapFocus(panel);
    const first = panel.querySelector<HTMLElement>("[data-autofocus]") || panel.querySelector<HTMLElement>("input,textarea,button");
    first?.focus();
  }

  function closeButton() {
    const b = h("button", { type: "button", class: "icon-btn", "aria-label": t.close, html: ICON.x });
    b.addEventListener("click", closePanel);
    return b;
  }

  function closePanel() {
    if (!overlay) return;
    releaseTrap?.();
    releaseTrap = null;
    overlay.remove();
    overlay = null;
    // Kembalikan fokus ke pemicu (tombol widget atau elemen halaman yang memanggil open()).
    if (launcher) launcher.focus();
    else lastFocus?.focus?.();
  }

  function buildForm(cfg: Config) {
    const errs: Record<string, HTMLElement> = {};
    const fieldErr = (name: string) => (errs[name] = h("p", { class: "err", id: `hd-err-${name}`, hidden: true, role: "alert" }));

    // Jenis laporan
    const seg = h("div", { class: "seg", role: "radiogroup", "aria-labelledby": "hd-l-type" });
    for (const ty of cfg.types) {
      const label = ty === "question" ? t.question : ty === "bug" ? t.bug : ty;
      seg.append(h("label", {}, h("input", { type: "radio", name: "type", value: ty, checked: ty === cfg.defaultType }), h("span", {}, label)));
    }
    const title = h("input", { type: "text", id: "hd-title-in", name: "title", maxlength: 200, placeholder: t.fTitlePh, required: true, "data-autofocus": true, autocomplete: "off" }) as HTMLInputElement;
    const desc = h("textarea", { id: "hd-desc", name: "description", rows: 5, placeholder: t.fDescPh, required: true }) as HTMLTextAreaElement;
    const name = h("input", { type: "text", id: "hd-name", name: "name", maxlength: 120, autocomplete: "name" }) as HTMLInputElement;
    const email = h("input", { type: "email", id: "hd-email", name: "email", maxlength: 254, autocomplete: "email", required: true }) as HTMLInputElement;

    const guest = h(
      "div",
      { class: "field" },
      h(
        "div",
        { class: "row" },
        h("div", { class: "field" }, h("label", { for: "hd-name" }, t.name), name, fieldErr("name")),
        h("div", { class: "field" }, h("label", { for: "hd-email" }, t.email), email, fieldErr("email")),
      ),
      h("p", { class: "hint" }, t.emailHint),
    );
    const who = h("p", { class: "hint" });
    renderWho = () => {
      guest.hidden = !!identity;
      who.hidden = !identity;
      if (identity) who.textContent = t.sendingAs(identity.name ? `${identity.name} (${identity.email})` : identity.email);
    };

    // Screenshot
    let shot: Shot | null = null;
    const shotBox = h("div", { class: "field" });
    const shotLabel = h("span", { class: "label", id: "hd-l-shot" }, t.shot);
    const shotStatus = h("p", { class: "hint", role: "status", "aria-live": "polite" });
    const renderShot = () => {
      shotBox.replaceChildren(shotLabel);
      if (!shot) {
        const take = h("button", { type: "button", class: "btn sm", html: ICON.camera }) as HTMLButtonElement;
        take.append(t.shotTake);
        take.addEventListener("click", async () => {
          take.disabled = true;
          shotStatus.textContent = t.shotTaking;
          try {
            const img = await captureViewport(host);
            shot = { img, shapes: [], preview: img.src };
            shotStatus.textContent = "";
          } catch {
            shotStatus.textContent = t.shotFail;
          }
          renderShot();
          (shotBox.querySelector("button") as HTMLButtonElement | null)?.focus();
        });
        shotBox.append(take);
      } else {
        const s = shot;
        const edit = h("button", { type: "button", class: "btn sm" }, t.shotEdit);
        const remove = h("button", { type: "button", class: "btn ghost sm" }, t.shotRemove);
        edit.addEventListener("click", async () => {
          const shapes = await openAnnotator(shadow!, t, s.img, s.shapes);
          if (shapes) {
            s.shapes = shapes;
            const blob = await renderToBlob(s.img, shapes, "image/png");
            if (blob) {
              if (s.preview !== s.img.src) URL.revokeObjectURL(s.preview);
              s.preview = URL.createObjectURL(blob);
            }
            renderShot();
          }
          (shotBox.querySelector("button") as HTMLButtonElement | null)?.focus();
        });
        remove.addEventListener("click", () => {
          if (s.preview !== s.img.src) URL.revokeObjectURL(s.preview);
          shot = null;
          renderShot();
          (shotBox.querySelector("button") as HTMLButtonElement | null)?.focus();
        });
        shotBox.append(
          h(
            "div",
            { class: "shot" },
            h("img", { src: s.preview, alt: t.shotAlt }),
            h("div", { class: "acts" }, edit, remove, s.shapes.length ? h("span", { class: "badge" }, t.shotEdited) : null),
          ),
        );
      }
      shotBox.append(shotStatus, errs.screenshot);
    };
    fieldErr("screenshot");

    const general = h("p", { class: "err", role: "alert", hidden: true });
    const cancel = h("button", { type: "button", class: "btn ghost" }, t.cancel);
    cancel.addEventListener("click", closePanel);
    const submit = h("button", { type: "submit", class: "btn primary" }, t.submit) as HTMLButtonElement;

    const body = h(
      "div",
      { class: "body" },
      h("div", { class: "field" }, h("span", { class: "label", id: "hd-l-type" }, t.type), seg, fieldErr("type")),
      h("div", { class: "field" }, h("label", { for: "hd-title-in" }, t.fTitle), title, fieldErr("title")),
      h("div", { class: "field" }, h("label", { for: "hd-desc" }, t.fDesc), desc, fieldErr("description")),
      who,
      guest,
      shotBox,
      h("p", { class: "hint" }, t.autoInfo),
    );
    form = h("form", { novalidate: true }, body, h("div", { class: "foot" }, general, cancel, submit)) as HTMLFormElement;
    renderShot();

    const inputs: Record<string, HTMLElement> = { title, description: desc, name, email, type: seg };
    const clearErrors = () => {
      for (const [k, el] of Object.entries(errs)) {
        el.hidden = true;
        el.textContent = "";
        inputs[k]?.removeAttribute("aria-invalid");
        inputs[k]?.removeAttribute("aria-describedby");
      }
      general.hidden = true;
      general.textContent = "";
    };
    const showErrors = (fields: Record<string, string>, message?: string) => {
      let firstBad: HTMLElement | null = null;
      const extra: string[] = [];
      for (const [k, msg] of Object.entries(fields)) {
        const target = errs[k];
        // Kolom identitas tersembunyi saat identify → tampilkan di pesan umum.
        if (!target || (identity && (k === "email" || k === "name"))) {
          extra.push(msg);
          continue;
        }
        target.textContent = msg;
        target.hidden = false;
        const input = inputs[k];
        if (input) {
          input.setAttribute("aria-invalid", "true");
          input.setAttribute("aria-describedby", target.id);
          firstBad ||= input;
        }
      }
      const g = [message, ...extra].filter(Boolean).join(" ");
      if (g) {
        general.textContent = g;
        general.hidden = false;
      }
      if (firstBad) (firstBad.querySelector<HTMLElement>("input") || firstBad).focus();
    };

    resetForm = () => {
      form = null;
      renderWho = null;
      if (shot && shot.preview !== shot.img.src) URL.revokeObjectURL(shot.preview);
      shot = null;
    };

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      clearErrors();
      const type = (form!.querySelector<HTMLInputElement>('input[name="type"]:checked')?.value || cfg.defaultType).trim();
      const v = { title: title.value.trim(), description: desc.value.trim(), name: name.value.trim(), email: email.value.trim() };
      const local: Record<string, string> = {};
      if (!v.title) local.title = t.required;
      else if (v.title.length < 3) local.title = t.titleShort;
      if (!v.description) local.description = t.required;
      if (!identity) {
        if (!v.email) local.email = t.required;
        else if (!EMAIL_RE.test(v.email)) local.email = t.emailInvalid;
      }
      if (Object.keys(local).length) return showErrors(local, t.check);

      submit.disabled = true;
      submit.textContent = t.sending;
      try {
        const data = {
          title: v.title,
          description: v.description,
          type,
          pageUrl: location.href,
          clientInfo: clientInfo(),
          identity: identity ? { ...identity } : { email: v.email, name: v.name },
        };
        const fd = new FormData();
        fd.append("data", JSON.stringify(data));
        if (shot) {
          const blob = await shotBlob(shot, cfg.maxScreenshotMB);
          if (blob) {
            fd.append("screenshot", blob, blob.type === "image/png" ? "screenshot.png" : "screenshot.jpg");
            // Hasil coretan menggantikan gambar asli (gambar asli tidak pernah dikirim).
            if (shot.shapes.length) fd.append("annotated", "1");
          }
        }
        const res = await fetch(url("reports"), { method: "POST", body: fd, credentials: "omit" });
        const json = await res.json().catch(() => null);
        if (res.status === 201 && json?.ticketNo) {
          showDone(String(json.ticketNo));
          return;
        }
        const err = json?.error;
        if (res.status === 422 && err?.fields) showErrors(err.fields, err.message || t.check);
        else showErrors({}, err?.message || t.failed);
      } catch {
        showErrors({}, t.failed);
      } finally {
        submit.disabled = false;
        submit.textContent = t.submit;
      }
    });
  }

  function showDone(ticketNo: string) {
    const panel = overlay?.querySelector(".panel");
    resetForm?.();
    if (!panel) return;
    const ok = h("button", { type: "button", class: "btn primary" }, t.doneClose);
    ok.addEventListener("click", closePanel);
    panel.replaceChildren(
      h("div", { class: "head" }, h("h2", { id: "hd-title" }, t.doneTitle), closeButton()),
      h("div", { class: "done", role: "status" }, h("span", { html: ICON.check }), h("p", {}, t.doneText(ticketNo)), ok),
    );
    ok.focus();
  }
}

function isArguments(v: unknown): boolean {
  return Object.prototype.toString.call(v) === "[object Arguments]";
}

function whenBody(fn: () => void) {
  if (document.body) fn();
  else document.addEventListener("DOMContentLoaded", fn, { once: true });
}

/** Screenshot area yang sedang terlihat (viewport). Widget sendiri dikecualikan dari gambar. */
async function captureViewport(host: HTMLElement | null): Promise<HTMLImageElement> {
  const de = document.documentElement;
  const bg = getComputedStyle(document.body).backgroundColor;
  const canvas = await domToCanvas(de, {
    width: window.innerWidth,
    height: window.innerHeight,
    scale: Math.min(window.devicePixelRatio || 1, 2),
    backgroundColor: bg && bg !== "rgba(0, 0, 0, 0)" ? bg : getComputedStyle(de).backgroundColor || "#ffffff",
    style: { transform: `translate(${-window.scrollX}px, ${-window.scrollY}px)`, transformOrigin: "0 0" },
    filter: (node) => node !== host,
    timeout: 15000,
  });
  const src = canvas.toDataURL("image/png");
  const img = new Image();
  img.src = src;
  await img.decode();
  return img;
}

/** PNG bila muat dalam batas; selain itu JPEG agar tidak ditolak server. */
async function shotBlob(shot: Shot, maxMB: number): Promise<Blob | null> {
  const limit = Math.max(1, maxMB || 5) * 1024 * 1024 * 0.95;
  const png = await renderToBlob(shot.img, shot.shapes, "image/png");
  if (png && png.size <= limit) return png;
  for (const q of [0.85, 0.7, 0.5]) {
    const jpg = await renderToBlob(shot.img, shot.shapes, "image/jpeg", q);
    if (jpg && jpg.size <= limit) return jpg;
  }
  return null;
}

boot();
