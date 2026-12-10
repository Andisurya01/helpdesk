import { Suspense } from "react";
import { Skeleton } from "@/components/ui/feedback";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Tr } from "@/components/app/i18n";
import { KBGroups, KBSearchForm } from "@/components/kb/kb-bits";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { kbQuery, type KBGroup } from "@/lib/kb";

export const generateMetadata = pageTitle("Bantuan", "Help");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Knowledge base untuk klien: artikel terbit + publik dari produk yang bisa dilihat, plus artikel umum. */
export default function BantuanPage(props: Props) {
  return (
    <PageBody className="max-w-4xl">
      <PageHeader title={<Tr k="kb.title" />} description={<Tr k="kb.description" />} />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content {...props} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ searchParams }: Props) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const [data, { d }] = await Promise.all([apiGet<{ groups: KBGroup[] }>(`/kb${kbQuery(sp, ["q"])}`), getI18n()]);
  return (
    <>
      <KBSearchForm action="/bantuan" q={q} d={d} />
      <KBGroups groups={data.groups} d={d} q={q} />
    </>
  );
}
