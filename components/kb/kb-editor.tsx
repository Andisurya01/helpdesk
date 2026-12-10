"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Languages, Send, Trash2, TriangleAlert, Undo2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Banner } from "@/components/ui/feedback";
import { Field } from "@/components/ui/field";
import { Input, NativeSelect, Textarea } from "@/components/ui/input";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/overlay";
import { Segmented } from "@/components/ui/tabs";
import { Time, useI18n } from "@/components/app/i18n";
import { FormMessage } from "@/components/admin/org-dialogs";
import { useSubmit } from "@/components/admin/use-submit";
import { ArticleBody } from "@/components/kb/kb-bits";
import { otherLocale, type KBDetail, type KBLocale, type KBVisibility } from "@/lib/kb";

type Form = { productId: string; visibility: KBVisibility; locale: KBLocale; title: string; slug: string; body: string };

/**
 * Editor artikel knowledge base (buat baru, ubah, terjemahan). Format isi sama dengan balasan tiket: teks biasa,
 * baris baru dipertahankan; pratinjau memakai tampilan yang sama dengan portal.
 */
export function KBEditor({
  article,
  products,
  canGeneral,
  translationOf,
  defaultLocale,
}: {
  article?: KBDetail;
  products: { id: string; name: string }[];
  canGeneral: boolean;
  /** Artikel sumber bila halaman ini membuat terjemahan. */
  translationOf?: KBDetail;
  defaultLocale: KBLocale;
}) {
  const { d } = useI18n();
  const x = d.kb;
  const router = useRouter();
  const { submit, pending, fields, message, control } = useSubmit();
  const readOnly = article ? !article.canEdit : false;
  const initial = React.useMemo<Form>(
    () =>
      article
        ? {
            productId: article.productId ?? "",
            visibility: article.visibility,
            locale: article.locale,
            title: article.title,
            slug: article.slug,
            body: article.body,
          }
        : {
            productId: translationOf?.productId ?? (canGeneral ? "" : (products[0]?.id ?? "")),
            visibility: translationOf?.visibility ?? "public",
            locale: translationOf ? otherLocale(translationOf.locale) : defaultLocale,
            title: "",
            slug: "",
            body: "",
          },
    [article, translationOf, canGeneral, products, defaultLocale],
  );
  const [form, setForm] = React.useState<Form>(initial);
  const [mode, setMode] = React.useState<"write" | "preview">("write");
  const [saved, setSaved] = React.useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: v }));
  };
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const paired = Boolean(translationOf || article?.translation);

  async function save() {
    if (!article) {
      const res = await submit<{ id: string }>("/kb/articles", { ...form, translationOfId: translationOf?.id ?? "" });
      if (res?.data) router.push(`/internal/bantuan/${res.data.id}`);
      return;
    }
    const res = await submit(`/kb/articles/${article.id}`, form, "PUT");
    if (res) setSaved(true);
    return res;
  }

  async function setPublished(publish: boolean) {
    if (!article) return;
    // Perubahan yang belum disimpan ikut disimpan dulu supaya yang terbit sama dengan yang terlihat.
    if (dirty && !(await save())) return;
    await submit(`/kb/articles/${article.id}/${publish ? "publish" : "unpublish"}`, {});
  }

  const productOptions = (
    <>
      {canGeneral && <option value="">{x.generalOption}</option>}
      {/* Artikel umum yang dibaca developer: tampilkan pilihan "Umum" supaya nilainya terlihat. */}
      {!canGeneral && form.productId === "" && <option value="">{x.generalOption}</option>}
      {products.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name}
        </option>
      ))}
    </>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form
        className="flex min-w-0 flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        {article?.sourceTicketNo && (
          <Banner variant={article.status === "draft" ? "attention" : "info"}>
            <TriangleAlert />
            <span>{x.clientDataWarning}</span>
          </Banner>
        )}
        {readOnly && <Banner variant="quiet">{x.readOnly}</Banner>}
        <fieldset disabled={readOnly} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={x.fieldProduct} htmlFor="productId" error={fields.productId} help={translationOf ? x.translationProduct : undefined}>
              <NativeSelect
                {...control("productId")}
                value={form.productId}
                disabled={Boolean(translationOf)}
                onChange={(e) => set("productId", e.target.value)}
              >
                {productOptions}
              </NativeSelect>
            </Field>
            <Field label={x.fieldVisibility} htmlFor="visibility" error={fields.visibility} help={x.visibilityHint[form.visibility]}>
              <NativeSelect {...control("visibility")} value={form.visibility} onChange={(e) => set("visibility", e.target.value as KBVisibility)}>
                <option value="public">{x.visibility.public}</option>
                <option value="internal">{x.visibility.internal}</option>
              </NativeSelect>
            </Field>
            <Field label={x.fieldLocale} htmlFor="locale" error={fields.locale}>
              <NativeSelect
                {...control("locale")}
                value={form.locale}
                disabled={paired}
                onChange={(e) => set("locale", e.target.value as KBLocale)}
              >
                <option value="id">{x.langName.id}</option>
                <option value="en">{x.langName.en}</option>
              </NativeSelect>
            </Field>
          </div>
          <Field label={x.fieldTitle} htmlFor="title" error={fields.title}>
            <Input {...control("title")} value={form.title} maxLength={200} onChange={(e) => set("title", e.target.value)} />
          </Field>
          <Field label={x.fieldSlug} htmlFor="slug" error={fields.slug} help={x.slugHelp} optional>
            <Input
              {...control("slug")}
              value={form.slug}
              maxLength={100}
              className="font-mono"
              onChange={(e) => set("slug", e.target.value.toLowerCase())}
            />
          </Field>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="body" className="text-sm font-medium">
                {x.fieldBody}
              </label>
              <Segmented
                aria-label={x.fieldBody}
                value={mode}
                onValueChange={setMode}
                options={[
                  { value: "write", label: x.write },
                  { value: "preview", label: x.preview },
                ]}
              />
            </div>
            {mode === "write" ? (
              <Textarea
                {...control("body")}
                value={form.body}
                rows={16}
                onChange={(e) => set("body", e.target.value)}
                aria-describedby="body-help"
              />
            ) : (
              <Card>
                <CardContent className="min-h-40 py-4">
                  {form.body.trim() ? <ArticleBody body={form.body} /> : <p className="text-sm text-fg-3">{x.previewEmpty}</p>}
                </CardContent>
              </Card>
            )}
            <p id="body-help" className="text-xs text-fg-3">
              {fields.body ?? x.bodyHelp}
            </p>
          </div>
        </fieldset>
        <FormMessage text={message} />
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="primary" disabled={pending || (article && !dirty)}>
              {pending ? x.saving : article ? x.save : x.create}
            </Button>
            {saved && !dirty && <span className="text-xs text-fg-2">{x.saved}</span>}
          </div>
        )}
      </form>

      {article && (
        <div className="flex flex-col gap-4">
          <Card>
            <CardContent className="flex flex-col gap-3 py-4 text-sm">
              <div className="flex items-center gap-2">
                <Badge variant={article.status === "published" ? "subtle" : "outline"}>{x.status[article.status]}</Badge>
                <span className="font-mono text-xs text-fg-2">{x.langShort[article.locale]}</span>
              </div>
              <p className="text-xs text-fg-2">
                {x.created} <Time iso={article.createdAt} format="short" /> · {x.byLine(article.createdBy)}
              </p>
              {article.sourceTicketNo && (
                <Link href={`/internal/tiket/${article.sourceTicketNo}`} className="text-xs hover:underline">
                  {x.sourceTicket(article.sourceTicketNo)}
                </Link>
              )}
              {!readOnly && (
                <div className="flex flex-wrap gap-2">
                  {article.status === "draft" ? (
                    <Button size="sm" variant="primary" disabled={pending} onClick={() => setPublished(true)}>
                      <Send />
                      {pending ? x.publishing : x.publish}
                    </Button>
                  ) : (
                    <Button size="sm" disabled={pending} onClick={() => setPublished(false)}>
                      <Undo2 />
                      {pending ? x.publishing : x.unpublish}
                    </Button>
                  )}
                  <DeleteArticle id={article.id} />
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex flex-col gap-2 py-4 text-sm">
              <h3 className="font-medium">{x.translation}</h3>
              {article.translation ? (
                <Link href={`/internal/bantuan/${article.translation.id}`} className="flex items-center gap-2 hover:underline">
                  <Languages className="size-4 shrink-0 text-fg-2" />
                  <span className="min-w-0 flex-1 truncate">{article.translation.title}</span>
                  <span className="font-mono text-xs text-fg-2">{x.langShort[article.translation.locale]}</span>
                  <Badge variant={article.translation.status === "published" ? "subtle" : "outline"}>
                    {x.status[article.translation.status]}
                  </Badge>
                </Link>
              ) : (
                <>
                  <p className="text-xs text-fg-3">{x.noTranslation}</p>
                  {!readOnly && (
                    <Button size="sm" asChild className="self-start">
                      <Link href={`/internal/bantuan/baru?translationOf=${article.id}`}>
                        <Languages />
                        {x.makeTranslation(x.langName[otherLocale(article.locale)])}
                      </Link>
                    </Button>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

function DeleteArticle({ id }: { id: string }) {
  const { d } = useI18n();
  const x = d.kb;
  const router = useRouter();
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
          <Trash2 />
          {x.remove}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogBody>
          <DialogTitle>{x.removeTitle}</DialogTitle>
          <DialogDescription>{x.removeText}</DialogDescription>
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
              if (await submit(`/kb/articles/${id}`, {}, "DELETE")) {
                setOpen(false);
                router.push("/internal/bantuan");
              }
            }}
          >
            {pending ? x.removing : x.remove}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
