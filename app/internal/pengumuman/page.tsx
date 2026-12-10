import { Suspense } from "react";
import { Megaphone } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/feedback";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { Time, Tr } from "@/components/app/i18n";
import { AnnouncementDialog, CloseAnnouncementButton } from "@/components/admin/announcement-dialog";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { getI18n } from "@/lib/i18n/server";
import { pageTitle } from "@/lib/i18n/metadata";
import { annTitle, type AnnouncementList } from "@/lib/announcements";

export const generateMetadata = pageTitle("Pengumuman", "Announcements");

export default function PengumumanPage() {
  return (
    <PageBody className="max-w-4xl">
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  await requireSuperAdmin();
  const [data, { d, locale }] = await Promise.all([apiGet<AnnouncementList>("/admin/announcements"), getI18n()]);
  const scopes = { products: data.products, clientProducts: data.clientProducts };
  return (
    <>
      <PageHeader title={<Tr k="ann.title" />} description={<Tr k="ann.description" />} actions={<AnnouncementDialog scopes={scopes} />} />
      {data.items.length === 0 ? (
        <EmptyState icon={<Megaphone />} title={d.ann.empty} description={d.ann.emptyHint} />
      ) : (
        <Card className="overflow-hidden">
          {data.items.map((a) => (
            <ListRow
              key={a.id}
              className={a.state === "ended" ? "text-fg-3" : undefined}
              title={annTitle(a, locale)}
              subtitle={
                <>
                  {d.ann.kind[a.kind]} · {a.scopeName} · <Time iso={a.startsAt} />
                  {a.endsAt && (
                    <>
                      {" – "}
                      <Time iso={a.endsAt} />
                    </>
                  )}
                </>
              }
              meta={
                <Badge variant={a.state === "active" && a.kind === "incident" ? "solid" : a.state === "ended" ? "muted" : "outline"}>
                  {d.ann.state[a.state]}
                </Badge>
              }
              action={
                a.state !== "ended" && (
                  <div className="flex items-center gap-1">
                    <AnnouncementDialog scopes={scopes} item={a} />
                    <CloseAnnouncementButton id={a.id} />
                  </div>
                )
              }
            />
          ))}
        </Card>
      )}
    </>
  );
}
