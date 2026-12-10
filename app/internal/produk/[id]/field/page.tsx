import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ListPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Tr } from "@/components/app/i18n";
import { CustomFieldDialog, type AdminCustomField } from "@/components/admin/custom-field-dialog";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import type { Product } from "@/lib/admin";

export const generateMetadata = pageTitle("Field tambahan", "Extra fields");

type Props = { params: Promise<{ id: string }> };

export default function FieldPage({ params }: Props) {
  return (
    <PageBody className="max-w-4xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/produk">
          <ArrowLeft />
          <Tr k="internal.products" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-80" />}>
        <Content params={params} />
      </Suspense>
    </PageBody>
  );
}

async function Content({ params }: Props) {
  await requireSuperAdmin();
  const { id } = await params;
  const [products, fields, { d, locale }] = await Promise.all([
    apiGet<{ items: Product[] }>("/admin/products"),
    apiGet<{ items: AdminCustomField[] }>(`/admin/products/${encodeURIComponent(id)}/fields`),
    getI18n(),
  ]);
  const product = products.items.find((p) => p.id === id);
  if (!product) notFound();
  const f = d.fields;
  const next = fields.items.reduce((n, x) => Math.max(n, x.sortOrder + 1), 0);
  return (
    <>
      <PageHeader title={`${f.title} · ${product.name}`} description={f.description} actions={<CustomFieldDialog productId={id} nextOrder={next} />} />
      {fields.items.length === 0 ? (
        <EmptyState icon={<ListPlus />} title={f.empty} />
      ) : (
        <Card className="overflow-hidden">
          {fields.items.map((x) => (
            <ListRow
              key={x.id}
              className={x.active ? undefined : "text-fg-3"}
              title={locale === "en" ? x.labelEn : x.labelId}
              subtitle={
                <>
                  <span className="font-mono">{x.key}</span> · {f.types[x.fieldType]} · {x.types.map((t) => d.ticket.type[t]).join(", ")}
                </>
              }
              meta={
                <>
                  {x.required && <Badge variant="outline">{f.required}</Badge>}
                  {!x.active && <Badge variant="muted">{f.inactive}</Badge>}
                </>
              }
              action={<CustomFieldDialog productId={id} item={x} />}
            />
          ))}
        </Card>
      )}
    </>
  );
}
