import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Languages, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Time, Tr } from "@/components/app/i18n";
import { ArticleBody } from "@/components/kb/kb-bits";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import type { KBRead } from "@/lib/kb";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

async function load({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const lang = sp.lang === "en" || sp.lang === "id" ? `?lang=${sp.lang}` : "";
  return apiGet<KBRead>(`/kb/read/${encodeURIComponent(slug)}${lang}`);
}

export async function generateMetadata(props: Props) {
  const a = await load(props).catch(() => null);
  return { title: a?.title ?? "Bantuan" };
}

/** Satu artikel bantuan, dalam bahasa pembaca bila tersedia (fallback ke bahasa lain). */
export default function ArtikelPage(props: Props) {
  return (
    <PageBody className="max-w-3xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/bantuan">
          <ArrowLeft />
          <Tr k="kb.back" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content(props: Props) {
  const [a, { d }] = await Promise.all([load(props), getI18n()]);
  const x = d.kb;
  return (
    <>
      <PageHeader
        title={a.title}
        description={
          <>
            {a.productName ?? x.general} · {x.updated} <Time iso={a.updatedAt} format="short" />
          </>
        }
      />
      <Card>
        <CardContent className="py-4">
          <ArticleBody body={a.body} />
        </CardContent>
      </Card>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {a.translations.map((t) => (
          <Button key={t.locale} size="sm" variant="ghost" asChild>
            <Link href={`/bantuan/${t.slug}?lang=${t.locale}`} lang={t.locale}>
              <Languages />
              {x.langName[t.locale]}
            </Link>
          </Button>
        ))}
        <span className="ml-auto text-fg-2">{x.stillNeedHelp}</span>
        <Button size="sm" asChild>
          <Link href="/tiket/baru">
            <Plus />
            {x.createTicket}
          </Link>
        </Button>
      </div>
    </>
  );
}
