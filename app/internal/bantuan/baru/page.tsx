import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { KBEditor } from "@/components/kb/kb-editor";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import type { KBDetail, KBList } from "@/lib/kb";

export const generateMetadata = pageTitle("Artikel baru", "New article");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Artikel baru, atau terjemahan dari artikel lain (?translationOf=id). */
export default function ArtikelBaruPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/bantuan">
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

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const sourceId = typeof sp.translationOf === "string" ? sp.translationOf : "";
  const [list, source, { d, locale }] = await Promise.all([
    apiGet<KBList>("/kb/articles?only=products"),
    sourceId ? apiGet<KBDetail>(`/kb/articles/${encodeURIComponent(sourceId)}`) : null,
    getI18n(),
  ]);
  return (
    <>
      <PageHeader
        title={d.kb.newArticle}
        description={source ? `${d.kb.translation}: ${source.title} (${d.kb.langShort[source.locale]})` : undefined}
      />
      <KBEditor products={list.products} canGeneral={list.canGeneral} translationOf={source ?? undefined} defaultLocale={locale} />
    </>
  );
}
