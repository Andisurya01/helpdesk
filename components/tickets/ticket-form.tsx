"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Banner } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { apiSend, withFiles } from "@/lib/client-api";
import { AttachmentPicker, useAttachments } from "@/components/tickets/attachments";
import { PRIORITIES, PRIORITY_LABEL, type Priority } from "@/lib/ticket-status";
import { PRIORITY_HINT, TICKET_TYPES, TYPE_HINT, TYPE_LABEL, type ProductOption, type TicketType } from "@/lib/tickets";
import { cn } from "@/lib/utils";

type Errors = Record<string, string>;

/** Form "Laporkan masalah". Dipakai portal klien dan panel internal (buat atas nama klien). */
export function TicketForm({ products, detailBase }: { products: ProductOption[]; detailBase: string }) {
  const router = useRouter();
  const [productId, setProductId] = React.useState(products.length === 1 ? products[0].id : "");
  const [type, setType] = React.useState<TicketType | "">("");
  const [priority, setPriority] = React.useState<Priority>("medium");
  const [errors, setErrors] = React.useState<Errors>({});
  const [message, setMessage] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const multiOrg = new Set(products.map((p) => p.orgCode)).size > 1;
  const attachments = useAttachments();

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "");
    setPending(true);
    setMessage("");
    const data = {
      clientProductId: productId,
      type,
      priority,
      title: text("title"),
      description: text("description"),
      environment: text("environment"),
      pageUrl: text("pageUrl"),
      steps: text("steps"),
      expected: text("expected"),
      actual: text("actual"),
      clientInfo: browserInfo(),
    };
    const res = await apiSend<{ ticketNo: string }>("/tickets", withFiles(data, attachments.files));
    if (res.ok && res.data) {
      router.push(`${detailBase}/${res.data.ticketNo}?baru=1`);
      return;
    }
    setPending(false);
    if (!res.ok) {
      setErrors(res.fields);
      setMessage(Object.keys(res.fields).length ? "Ada isian yang perlu diperbaiki." : res.message);
      const first = Object.keys(res.fields)[0];
      if (first) document.getElementById(first)?.focus();
    }
  }

  const err = (k: string) => errors[k];
  const aria = (k: string) => (errors[k] ? { "aria-invalid": true, "aria-describedby": `${k}-error` } : {});

  if (products.length === 0) {
    return (
      <Banner variant="quiet">
        Akun Anda belum diberi akses ke produk mana pun. Hubungi Admin perusahaan Anda untuk meminta akses.
      </Banner>
    );
  }

  return (
    <form onSubmit={onSubmit} onPaste={attachments.onPaste} noValidate className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Produk dan jenis</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Produk" htmlFor="clientProductId" error={err("clientProductId")}>
            <NativeSelect id="clientProductId" value={productId} onChange={(e) => setProductId(e.target.value)} {...aria("clientProductId")}>
              <option value="">Pilih produk</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {multiOrg ? `${p.orgCode} · ${p.orgName} — ${p.name}` : p.name}
                </option>
              ))}
            </NativeSelect>
          </Field>

          <fieldset className="flex flex-col gap-1.5">
            <legend id="type" tabIndex={-1} className="mb-1.5 text-sm font-medium">
              Jenis laporan
            </legend>
            <div role="radiogroup" aria-labelledby="type" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {TICKET_TYPES.map((t) => (
                <ChoiceCard key={t} checked={type === t} onSelect={() => setType(t)} title={TYPE_LABEL[t]} hint={TYPE_HINT[t]} />
              ))}
            </div>
            {err("type") && <p className="text-xs text-fg">{err("type")}</p>}
            {(type === "revision" || type === "feature") && (
              <p className="text-xs text-fg-2">Akan diestimasi dulu oleh tim, lalu perlu persetujuan Admin perusahaan Anda.</p>
            )}
          </fieldset>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Detail</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Field label="Judul" htmlFor="title" error={err("title")} help="Satu kalimat singkat, mis. “Tombol simpan error di menu transaksi”.">
            <Input id="title" name="title" maxLength={200} {...aria("title")} />
          </Field>
          <Field label="Deskripsi" htmlFor="description" error={err("description")}>
            <Textarea id="description" name="description" rows={5} {...aria("description")} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lingkungan" htmlFor="environment" error={err("environment")}>
              <NativeSelect id="environment" name="environment" defaultValue="production">
                <option value="production">Production (yang dipakai sehari-hari)</option>
                <option value="staging">Staging (uji coba)</option>
              </NativeSelect>
            </Field>
            <Field label="Halaman / menu" htmlFor="pageUrl" optional error={err("pageUrl")}>
              <Input id="pageUrl" name="pageUrl" placeholder="mis. Transaksi › Penjualan" {...aria("pageUrl")} />
            </Field>
          </div>

          {type === "bug" && (
            <>
              <Field label="Langkah untuk memunculkan masalah" htmlFor="steps" error={err("steps")}>
                <Textarea id="steps" name="steps" rows={3} placeholder={"1. Buka menu …\n2. Klik …"} {...aria("steps")} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Yang seharusnya terjadi" htmlFor="expected" error={err("expected")}>
                  <Textarea id="expected" name="expected" rows={2} {...aria("expected")} />
                </Field>
                <Field label="Yang terjadi" htmlFor="actual" error={err("actual")}>
                  <Textarea id="actual" name="actual" rows={2} {...aria("actual")} />
                </Field>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lampiran (opsional)</CardTitle>
        </CardHeader>
        <CardContent>
          <AttachmentPicker state={attachments} serverError={err("files")} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prioritas</CardTitle>
        </CardHeader>
        <CardContent>
          <div role="radiogroup" aria-label="Prioritas" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {PRIORITIES.map((p) => (
              <ChoiceCard
                key={p}
                checked={priority === p}
                onSelect={() => setPriority(p)}
                title={PRIORITY_LABEL[p].id}
                hint={PRIORITY_HINT[p]}
              />
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-page/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
        {message && (
          <p role="alert" className="text-sm text-fg">
            {message}
          </p>
        )}
        <Button type="submit" variant="primary" disabled={pending} className="ml-auto">
          <Send />
          {pending ? "Mengirim…" : "Kirim laporan"}
        </Button>
      </div>
    </form>
  );
}

function ChoiceCard({ checked, onSelect, title, hint }: { checked: boolean; onSelect: () => void; title: string; hint: string }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      onClick={onSelect}
      className={cn(
        "flex flex-col items-start gap-1 rounded-md border border-line-strong bg-surface p-3 text-left transition-colors hover:border-line-hover focus-visible:shadow-ring",
        checked && "border-fg bg-sunken shadow-[inset_0_0_0_1px_var(--text)]",
      )}
    >
      <span className="text-sm font-medium">{title}</span>
      <span className="text-xs text-fg-2">{hint}</span>
    </button>
  );
}

/** Perangkat dan browser pelapor, diisi otomatis (PRD: Isi tiket). */
function browserInfo() {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    screen: `${window.screen.width}x${window.screen.height}`,
    viewport: `${window.innerWidth}x${window.innerHeight}`,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}
