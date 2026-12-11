// CSS widget, hidup di dalam Shadow DOM sehingga tidak bocor ke / terpengaruh CSS halaman klien.
export const CSS = `
:host{all:initial}
*{box-sizing:border-box}
.root{
  --bg:#ffffff;--bg-2:#f6f7f9;--fg:#16181d;--fg-2:#5b6170;--line:#dfe2e8;--accent:#3b5b8c;--accent-fg:#ffffff;
  --danger:#c2273d;--ok:#1f7a4d;--shadow:0 12px 32px rgba(15,20,30,.18),0 2px 6px rgba(15,20,30,.08);
  font:400 14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;color:var(--fg);
  -webkit-font-smoothing:antialiased;
}
@media (prefers-color-scheme:dark){
  .root{--bg:#17191e;--bg-2:#1f2229;--fg:#e8eaee;--fg-2:#a0a6b3;--line:#2e323b;--accent:#7f9cc9;--accent-fg:#0e1116;
    --danger:#f07087;--ok:#5cc792;--shadow:0 12px 32px rgba(0,0,0,.5),0 2px 6px rgba(0,0,0,.35)}
}
button,input,textarea,select{font:inherit;color:inherit}
:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.launcher{position:fixed;right:16px;bottom:16px;z-index:2147483000;display:inline-flex;align-items:center;gap:6px;
  padding:9px 14px;border:0;border-radius:999px;background:var(--accent);color:var(--accent-fg);font-weight:500;
  box-shadow:var(--shadow);cursor:pointer}
.launcher:hover{filter:brightness(1.08)}
.launcher svg{width:16px;height:16px}
.overlay{position:fixed;inset:0;z-index:2147483001;display:flex;align-items:flex-end;justify-content:flex-end;
  padding:16px;background:rgba(10,12,16,.25)}
.panel{width:380px;max-width:100%;max-height:calc(100vh - 32px);display:flex;flex-direction:column;background:var(--bg);
  border:1px solid var(--line);border-radius:8px;box-shadow:var(--shadow);overflow:hidden}
.head{display:flex;align-items:flex-start;gap:8px;padding:14px 16px 10px;border-bottom:1px solid var(--line)}
.head h2{margin:0;font-size:15px;font-weight:500}
.head p{margin:2px 0 0;color:var(--fg-2);font-size:12.5px}
.icon-btn{margin-left:auto;flex:none;width:28px;height:28px;display:grid;place-items:center;border:0;border-radius:6px;
  background:transparent;color:var(--fg-2);cursor:pointer}
.icon-btn:hover{background:var(--bg-2);color:var(--fg)}
.icon-btn svg{width:16px;height:16px}
form{display:flex;flex-direction:column;min-height:0}
.body{padding:12px 16px;overflow:auto;display:flex;flex-direction:column;gap:12px}
.field{display:flex;flex-direction:column;gap:4px}
.row{display:flex;gap:8px}.row>.field{flex:1;min-width:0}
label,.label{font-size:12.5px;font-weight:500}
.hint{font-size:12px;color:var(--fg-2);margin:0}
.err{font-size:12px;color:var(--danger);margin:0}
input[type=text],input[type=email],textarea{width:100%;padding:7px 9px;border:1px solid var(--line);border-radius:6px;
  background:var(--bg);outline:none}
input[type=text]:focus,input[type=email]:focus,textarea:focus{border-color:var(--accent);box-shadow:0 0 0 2px color-mix(in srgb,var(--accent) 25%,transparent)}
[aria-invalid=true]{border-color:var(--danger)!important}
textarea{min-height:96px;resize:vertical}
.seg{display:flex;gap:4px;padding:3px;border:1px solid var(--line);border-radius:6px;background:var(--bg-2)}
.seg label{flex:1;position:relative;font-weight:400}
.seg input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.seg span{display:block;text-align:center;padding:5px 6px;border-radius:4px;color:var(--fg-2)}
.seg input:checked+span{background:var(--bg);color:var(--fg);box-shadow:0 1px 2px rgba(0,0,0,.12)}
.seg input:focus-visible+span{outline:2px solid var(--accent)}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:7px 12px;border:1px solid var(--line);
  border-radius:6px;background:var(--bg);cursor:pointer;font-weight:500;font-size:13px}
.btn:hover{background:var(--bg-2)}
.btn[disabled]{opacity:.6;cursor:default}
.btn.primary{background:var(--accent);border-color:var(--accent);color:var(--accent-fg)}
.btn.primary:hover{filter:brightness(1.08)}
.btn.ghost{border-color:transparent;background:transparent}
.btn.ghost:hover{background:var(--bg-2)}
.btn.sm{padding:4px 8px;font-size:12.5px}
.btn svg{width:15px;height:15px}
.btn[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--accent-fg)}
.shot{display:flex;gap:10px;align-items:center}
.shot img{width:96px;height:60px;object-fit:cover;object-position:top left;border:1px solid var(--line);border-radius:4px;background:var(--bg-2)}
.shot .acts{display:flex;flex-wrap:wrap;gap:4px;align-items:center}
.badge{font-size:11.5px;color:var(--fg-2)}
.foot{display:flex;gap:8px;justify-content:flex-end;align-items:center;padding:10px 16px;border-top:1px solid var(--line);background:var(--bg-2)}
.foot .err{margin-right:auto}
.done{padding:24px 16px;text-align:center;display:flex;flex-direction:column;gap:10px;align-items:center}
.done svg{width:36px;height:36px;color:var(--ok)}
.done h3{margin:0;font-size:15px;font-weight:500}
.done p{margin:0;color:var(--fg-2)}
[hidden]{display:none!important}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
/* editor coretan */
.ann{position:fixed;inset:0;z-index:2147483002;display:flex;flex-direction:column;background:var(--bg)}
.ann .bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px 12px;border-bottom:1px solid var(--line)}
.ann .bar h2{margin:0 8px 0 0;font-size:14px;font-weight:500}
.ann .bar [role=toolbar]{display:flex;gap:4px}
.ann .bar input{width:200px;max-width:100%}
.ann .bar .end{margin-left:auto;display:flex;gap:6px}
.ann .stage{flex:1;min-height:0;overflow:auto;padding:12px;display:flex;align-items:flex-start;justify-content:center;background:var(--bg-2)}
.ann canvas{max-width:100%;height:auto;touch-action:none;cursor:crosshair;box-shadow:var(--shadow)}
.ann .note{margin:0;padding:6px 12px;font-size:12px;color:var(--fg-2);border-top:1px solid var(--line)}
@media (max-width:520px){
  .overlay{padding:0;align-items:flex-end;justify-content:stretch}
  .panel{width:100%;max-height:92vh;border-radius:10px 10px 0 0;border-bottom:0}
  .row{flex-direction:column}
  .launcher{right:12px;bottom:12px}
  .ann .bar .end{margin-left:0;width:100%;justify-content:flex-end}
}
@media (prefers-reduced-motion:no-preference){.panel{animation:hd-in .14s ease-out}}
@keyframes hd-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
`;

// Ikon kecil (garis 2px, gaya Lucide) agar tidak butuh pustaka ikon.
const svg = (d: string) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const ICON = {
  bug: svg('<path d="M8 2l1.9 1.9M16 2l-1.9 1.9M9 7.1a3 3 0 0 1 6 0M12 20v-9M6.5 7.6A6 6 0 0 0 6 10v3a6 6 0 0 0 12 0v-3a6 6 0 0 0-.5-2.4M6 13H2M22 13h-4M3 21l3-2M21 21l-3-2M3 5l3.5 2.5M21 5l-3.5 2.5"/>'),
  x: svg('<path d="M18 6 6 18M6 6l12 12"/>'),
  camera: svg('<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>'),
  check: svg('<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>'),
};
