"use client";

import * as React from "react";
import { Check, Copy, KeyRound, Plus, RefreshCw, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/overlay";
import { EmptyState, Section } from "@/components/app/page-header";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { Time, useI18n } from "@/components/app/i18n";
import { PUBLIC_API_URL } from "@/lib/api";
import type { NewWidgetKey, WidgetKey, WidgetProductKeys } from "@/lib/widget";

/** Tab Kunci widget di detail PT: kunci per Produk Klien (Super Admin). */
export function WidgetKeysTab({ items }: { items: WidgetProductKeys[] }) {
  const { d } = useI18n();
  const x = d.widget;
  return (
    <Section title={x.tab} description={x.description}>
      {items.length === 0 ? (
        <EmptyState icon={<KeyRound />} title={x.noProducts} />
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((p) => (
            <ProductKeys key={p.clientProductId} product={p} />
          ))}
        </div>
      )}
    </Section>
  );
}

function ProductKeys({ product }: { product: WidgetProductKeys }) {
  const { d } = useI18n();
  const x = d.widget;
  const [showRevoked, setShowRevoked] = React.useState(false);
  const active = product.keys.filter((k) => !k.revokedAt);
  const revoked = product.keys.filter((k) => k.revokedAt);
  const inactive = product.status !== "active";

  return (
    <Card className="flex flex-col gap-3 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{product.productName}</span>
          {inactive && <span className="text-xs text-fg-3">{x.inactiveProduct}</span>}
        </div>
        {!inactive && <KeyFormDialog productId={product.clientProductId} productName={product.productName} />}
      </div>
      {active.length === 0 && <p className="text-sm text-fg-3">{x.noKeys}</p>}
      {active.map((k) => (
        <KeyRow key={k.id} k={k} />
      ))}
      {revoked.length > 0 && (
        <Button variant="link" size="sm" className="self-start px-0 text-fg-2" onClick={() => setShowRevoked((v) => !v)}>
          {showRevoked ? x.hideRevoked : x.showRevoked(revoked.length)}
        </Button>
      )}
      {showRevoked && revoked.map((k) => <KeyRow key={k.id} k={k} />)}
    </Card>
  );
}

function KeyRow({ k }: { k: WidgetKey }) {
  const { d } = useI18n();
  const x = d.widget;
  const revoked = !!k.revokedAt;
  return (
    <div className="flex flex-col gap-2 rounded-md border border-line p-3 sm:flex-row sm:items-start sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs tabular">{k.prefix}…</span>
          {k.label && <span className="text-sm">{k.label}</span>}
          <Badge variant={revoked ? "muted" : "subtle"}>{revoked ? x.revoked : x.active}</Badge>
          {!k.signed && !revoked && <Badge variant="outline">{x.unsigned}</Badge>}
        </div>
        <div className="flex flex-wrap gap-1">
          {k.allowedOrigins.map((o) => (
            <span key={o} className="rounded-sm bg-subtle px-1.5 py-0.5 font-mono text-xs text-fg-2 break-all">
              {o}
            </span>
          ))}
        </div>
        <p className="text-xs text-fg-3">
          {x.created(k.createdBy)} · <Time iso={k.createdAt} />
          {" · "}
          {k.lastUsedAt ? (
            <>
              {x.lastUsed} <Time iso={k.lastUsedAt} />
            </>
          ) : (
            x.neverUsed
          )}
          {revoked && k.revokedAt && (
            <>
              {" · "}
              {x.revoked} <Time iso={k.revokedAt} />
            </>
          )}
        </p>
      </div>
      {!revoked && (
        <div className="flex shrink-0 flex-wrap gap-1">
          <KeyFormDialog keyItem={k} />
          <RotateDialog k={k} />
          <RevokeDialog k={k} />
        </div>
      )}
    </div>
  );
}

/** Buat kunci baru (productId) atau ubah label + domain kunci yang ada (keyItem). */
function KeyFormDialog({ productId, productName, keyItem }: { productId?: string; productName?: string; keyItem?: WidgetKey }) {
  const { d } = useI18n();
  const x = d.widget;
  const [open, setOpen] = React.useState(false);
  const [label, setLabel] = React.useState(keyItem?.label ?? "");
  const [origins, setOrigins] = React.useState((keyItem?.allowedOrigins ?? []).join("\n"));
  const [created, setCreated] = React.useState<NewWidgetKey | null>(null);
  const { submit, pending, fields, message, reset, control } = useSubmit();
  const editing = !!keyItem;

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { label, allowedOrigins: origins.split(/[\s,]+/).filter(Boolean) };
    if (editing) {
      if (await submit(`/admin/widget-keys/${keyItem.id}`, body, "PUT")) setOpen(false);
      return;
    }
    const res = await submit<NewWidgetKey>(`/admin/client-products/${productId}/widget-keys`, body);
    if (res?.data) setCreated(res.data);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setCreated(null);
          setLabel(keyItem?.label ?? "");
          setOrigins((keyItem?.allowedOrigins ?? []).join("\n"));
        }
      }}
    >
      <DialogTrigger asChild>
        {editing ? (
          <Button size="sm" variant="ghost">
            {x.edit}
          </Button>
        ) : (
          <Button size="sm">
            <Plus />
            {x.create}
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className={created ? "sm:max-w-2xl" : undefined}>
        {created ? (
          <SecretOnce k={created} onDone={() => setOpen(false)} />
        ) : (
          <form onSubmit={send}>
            <DialogBody>
              <DialogTitle>{editing ? x.editTitle : x.createTitle(productName ?? "")}</DialogTitle>
              <FormMessage text={message} />
              <Field label={x.label} htmlFor="label" help={x.labelHint} error={fields.label} optional>
                <Input {...control("label")} value={label} maxLength={80} onChange={(e) => setLabel(e.target.value)} />
              </Field>
              <Field label={x.origins} htmlFor="allowedOrigins" help={x.originsHint} error={fields.allowedOrigins}>
                <Textarea
                  {...control("allowedOrigins")}
                  rows={4}
                  className="font-mono text-xs"
                  placeholder="https://app.contoh.co.id"
                  value={origins}
                  onChange={(e) => setOrigins(e.target.value)}
                />
              </Field>
            </DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => setOpen(false)}>
                {x.cancel}
              </Button>
              <Button type="submit" variant="primary" disabled={pending}>
                {pending ? (editing ? x.saving : x.creating) : editing ? x.save : x.create}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Kunci + rahasia yang baru dibuat, snippet siap salin, dan contoh menghitung userHash. */
function SecretOnce({ k, onDone }: { k: NewWidgetKey; onDone: () => void }) {
  const { d } = useI18n();
  const x = d.widget;
  // Hanya dirender di browser (isi dialog setelah kunci dibuat).
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  // Stub antrean: v1.js dimuat async, jadi identify()/open() yang dipanggil lebih dulu disimpan lalu diputar ulang.
  const snippet = `<script>window.HelpdeskWidget=window.HelpdeskWidget||{q:[],identify:function(u){this.q.push(["identify",u])},open:function(){this.q.push(["open"])}}</script>
<script src="${origin}/widget/v1.js" data-key="${k.key}" data-api="${PUBLIC_API_URL}" async></script>`;
  const identify = `// Halaman (setelah user login), nilai userHash dihitung di backend:
window.HelpdeskWidget.identify({ email: user.email, name: user.name, userHash });

// Go
mac := hmac.New(sha256.New, []byte(os.Getenv("HELPDESK_WIDGET_SECRET")))
mac.Write([]byte(strings.ToLower(strings.TrimSpace(email))))
userHash := hex.EncodeToString(mac.Sum(nil))

// Node.js
const userHash = require("crypto").createHmac("sha256", process.env.HELPDESK_WIDGET_SECRET)
  .update(email.trim().toLowerCase()).digest("hex");

// PHP
$userHash = hash_hmac('sha256', strtolower(trim($email)), getenv('HELPDESK_WIDGET_SECRET'));`;

  return (
    <>
      <DialogBody>
        <DialogTitle>{x.onceTitle}</DialogTitle>
        <DialogDescription>{x.onceText}</DialogDescription>
        <CopyBlock label={x.key} value={k.key} />
        <CopyBlock label={x.secret} value={k.secret} />
        <CopyBlock label={x.snippet} value={snippet} />
        <CopyBlock label={x.identify} hint={x.identifyText} value={identify} />
      </DialogBody>
      <DialogFooter>
        <Button type="button" variant="primary" onClick={onDone}>
          {x.done}
        </Button>
      </DialogFooter>
    </>
  );
}

export function CopyBlock({ label, value, hint }: { label: string; value: string; hint?: string }) {
  const { d } = useI18n();
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium">{label}</span>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            } catch {
              /* izin clipboard ditolak: user masih bisa memblok teksnya */
            }
          }}
        >
          {copied ? <Check /> : <Copy />}
          {copied ? d.widget.copied : d.widget.copy}
        </Button>
      </div>
      {hint && <p className="text-xs text-fg-3">{hint}</p>}
      <pre className="max-h-56 overflow-auto rounded-md border border-line bg-sunken p-2 font-mono text-xs break-all whitespace-pre-wrap select-all">
        {value}
      </pre>
    </div>
  );
}

function RotateDialog({ k }: { k: WidgetKey }) {
  const { d } = useI18n();
  const x = d.widget;
  const [open, setOpen] = React.useState(false);
  const [created, setCreated] = React.useState<NewWidgetKey | null>(null);
  const { submit, pending, message, reset } = useSubmit();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          reset();
          setCreated(null);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          <RefreshCw />
          {x.rotate}
        </Button>
      </DialogTrigger>
      <DialogContent className={created ? "sm:max-w-2xl" : undefined}>
        {created ? (
          <SecretOnce k={created} onDone={() => setOpen(false)} />
        ) : (
          <>
            <DialogBody>
              <DialogTitle>{x.rotateTitle}</DialogTitle>
              <DialogDescription>{x.rotateText}</DialogDescription>
              <FormMessage text={message} />
            </DialogBody>
            <DialogFooter>
              <Button type="button" onClick={() => setOpen(false)}>
                {x.cancel}
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={pending}
                onClick={async () => {
                  const res = await submit<NewWidgetKey>(`/admin/widget-keys/${k.id}/rotate`, null);
                  if (res?.data) setCreated(res.data);
                }}
              >
                {pending ? x.creating : x.rotate}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function RevokeDialog({ k }: { k: WidgetKey }) {
  const { d } = useI18n();
  const x = d.widget;
  const [open, setOpen] = React.useState(false);
  const { submit, pending, message, reset } = useSubmit();
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) reset();
      }}
    >
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost">
          <X />
          {x.revoke}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogBody>
          <DialogTitle>{x.revokeTitle}</DialogTitle>
          <DialogDescription>{x.revokeText}</DialogDescription>
          <FormMessage text={message} />
        </DialogBody>
        <DialogFooter>
          <Button type="button" onClick={() => setOpen(false)}>
            {x.cancel}
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={pending}
            onClick={async () => {
              if (await submit(`/admin/widget-keys/${k.id}/revoke`, null)) setOpen(false);
            }}
          >
            {pending ? x.revoking : x.revoke}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
