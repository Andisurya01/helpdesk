import { Suspense } from "react";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { Input, NativeSelect } from "@/components/ui/input";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { kbQuery, type KBList } from "@/lib/kb";

export const generateMetadata = pageTitle("Bantuan", "Help articles");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FILTERS = ["q", "productId", "status", "locale", "visibility"];

/** Knowledge base internal: semua artikel yang bisa dilihat (termasuk draf dan internal), dengan penyaring. */
export default function BantuanInternalPage(props: Props) {
  return (
    <PageBody className="max-w-5xl">
      <PageHeader
        title={<Tr k="kb.title" />}
        description={<Tr k="kb.internalDescription" />}
        actions={
          <Button variant="primary" asChild>
            <Link href="/internal/bantuan/baru">
              <Plus />
              <Tr k="kb.newArticle" />
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const val = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [data, { d }] = await Promise.all([apiGet<KBList>(`/kb/articles${kbQuery(sp, FILTERS)}`), getI18n()]);
  const x = d.kb;
  return (
    <>
      <form action="/internal/bantuan" method="get" className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_repeat(4,auto)_auto]">
        <Input name="q" defaultValue={val("q")} placeholder={x.searchPlaceholder} aria-label={x.search} />
        <NativeSelect name="productId" defaultValue={val("productId")} aria-label={x.filterProduct}>
          <option value="">{x.filterAllProducts}</option>
          <option value="general">{x.general}</option>
          {data.products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect name="status" defaultValue={val("status")} aria-label={x.filterStatus}>
          <option value="">{`${x.filterStatus}: ${x.filterAll}`}</option>
          <option value="draft">{x.status.draft}</option>
          <option value="published">{x.status.published}</option>
        </NativeSelect>
        <NativeSelect name="locale" defaultValue={val("locale")} aria-label={x.filterLocale}>
          <option value="">{`${x.filterLocale}: ${x.filterAll}`}</option>
          <option value="id">{x.langName.id}</option>
          <option value="en">{x.langName.en}</option>
        </NativeSelect>
        <NativeSelect name="visibility" defaultValue={val("visibility")} aria-label={x.filterVisibility}>
          <option value="">{`${x.filterVisibility}: ${x.filterAll}`}</option>
          <option value="public">{x.visibility.public}</option>
          <option value="internal">{x.visibility.internal}</option>
        </NativeSelect>
        <Button type="submit">{x.apply}</Button>
      </form>
      {data.items.length === 0 ? (
        <EmptyState icon={<BookOpen />} title={x.listEmpty} description={x.listEmptyHint} />
      ) : (
        <Card className="overflow-hidden">
          {data.items.map((a) => (
            <ListRow
              key={a.id}
              title={
                <Link href={`/internal/bantuan/${a.id}`} className="hover:underline">
                  {a.title}
                </Link>
              }
              subtitle={
                <>
                  {a.productName ?? x.general} · <Time iso={a.updatedAt} format="short" /> · {x.byLine(a.updatedBy)}
                  {a.translationLocale && ` · ${x.hasTranslation(x.langShort[a.translationLocale])}`}
                </>
              }
              meta={
                <>
                  <span className="font-mono text-fg-2">{x.langShort[a.locale]}</span>
                  {a.visibility === "internal" && <Badge variant="outline">{x.visibility.internal}</Badge>}
                  <Badge variant={a.status === "published" ? "subtle" : "outline"}>{x.status[a.status]}</Badge>
                </>
              }
            />
          ))}
        </Card>
      )}
    </>
  );
}
