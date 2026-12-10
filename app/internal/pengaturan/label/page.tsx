import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, MessageSquareText, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader, Section } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Tr } from "@/components/app/i18n";
import { DeleteButton, LabelDialog, TemplateDialog } from "@/components/admin/label-template-forms";
import { LabelChip } from "@/components/tickets/workbench";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { statusDisplay } from "@/lib/ticket-status";
import type { Label, Option, ReplyTemplate } from "@/lib/tickets";

export const generateMetadata = pageTitle("Label dan template balasan", "Labels and reply templates");

export default function LabelTemplatePage() {
  return (
    <PageBody className="max-w-4xl">
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

type LabelRow = Label & { tickets: number };

async function Content() {
  const me = await getCurrentUser();
  const superAdmin = me.user.internalRole === "super_admin";
  const [labels, templates, { d, locale }] = await Promise.all([
    superAdmin ? apiGet<{ items: LabelRow[] }>("/admin/labels") : null,
    apiGet<{ items: ReplyTemplate[]; products: Option[] }>("/templates"),
    getI18n(),
  ]);
  return (
    <>
      <PageHeader title={d.internal.settingsItems.labels[0]} description={d.internal.settingsItems.labels[1]} />
      {labels && (
        <Section title={d.labelAdmin.title} description={d.labelAdmin.description} actions={<LabelDialog />}>
          {labels.items.length === 0 ? (
            <EmptyState icon={<Tag />} title={d.labelAdmin.empty} />
          ) : (
            <Card className="overflow-hidden">
              {labels.items.map((l) => (
                <ListRow
                  key={l.id}
                  title={<LabelChip label={l} />}
                  meta={<span className="text-fg-2 sm:w-20 sm:text-right">{d.labelAdmin.tickets(l.tickets)}</span>}
                  action={
                    <div className="flex items-center gap-1">
                      <LabelDialog label={l} />
                      <DeleteButton path={`/admin/labels/${l.id}`} label={d.labelAdmin.remove} hint={d.labelAdmin.removeHint} />
                    </div>
                  }
                />
              ))}
            </Card>
          )}
        </Section>
      )}

      <Section title={d.tpl.title} description={d.tpl.description} actions={<TemplateDialog products={templates.products} />}>
        {templates.items.length === 0 ? (
          <EmptyState icon={<MessageSquareText />} title={d.tpl.empty} description={d.tpl.emptyHint} />
        ) : (
          <Card className="overflow-hidden">
            {templates.items.map((t) => (
              <ListRow
                key={t.id}
                title={t.title}
                subtitle={
                  <>
                    {t.productName ?? d.tpl.allProducts}
                    {t.setsStatus && ` · → ${statusDisplay(t.setsStatus, "internal", locale).label}`}
                    {` · ${d.tpl.by(t.creatorName)}`}
                  </>
                }
                meta={!t.shared && <Badge variant="muted">{d.tpl.private}</Badge>}
                action={
                  t.editable && (
                    <div className="flex items-center gap-1">
                      <TemplateDialog products={templates.products} item={t} />
                      <DeleteButton path={`/templates/${t.id}`} label={d.tpl.remove} />
                    </div>
                  )
                }
              />
            ))}
          </Card>
        )}
      </Section>
    </>
  );
}
