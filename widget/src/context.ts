// Info teknis yang dikirim otomatis bersama laporan: halaman, browser, layar, dan ≤20 error console terakhir.

const MAX_ERRORS = 20;
const MAX_LEN = 500;
const errors: string[] = [];

function describe(v: unknown): string {
  if (v instanceof Error) return v.stack || `${v.name}: ${v.message}`;
  if (typeof v === "string") return v;
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

export function pushError(msg: string) {
  const m = msg.trim();
  if (!m) return;
  errors.push(m.length > MAX_LEN ? m.slice(0, MAX_LEN - 1) + "…" : m);
  if (errors.length > MAX_ERRORS) errors.splice(0, errors.length - MAX_ERRORS);
}

/** Pasang penangkap error sedini mungkin (saat skrip dimuat). Error sebelum skrip dimuat tidak tertangkap. */
export function captureErrors() {
  const orig = console.error;
  console.error = function (...args: unknown[]) {
    try {
      pushError(args.map(describe).join(" "));
    } catch {
      /* jangan pernah mengganggu console halaman */
    }
    return orig.apply(this, args);
  };
  window.addEventListener("error", (e) => {
    if (e.error || e.message) {
      const where = e.filename ? ` (${e.filename}:${e.lineno}:${e.colno})` : "";
      pushError(e.error ? describe(e.error) : `${e.message}${where}`);
    }
  });
  window.addEventListener("unhandledrejection", (e) => pushError("Unhandled rejection: " + describe(e.reason)));
}

export function clientInfo() {
  let timezone = "";
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    /* abaikan */
  }
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  return {
    userAgent: navigator.userAgent,
    language: navigator.language || "",
    timezone,
    platform: nav.userAgentData?.platform || navigator.platform || "",
    screen: { width: screen.width, height: screen.height },
    viewport: { width: window.innerWidth, height: window.innerHeight },
    consoleErrors: errors.slice(),
  };
}
