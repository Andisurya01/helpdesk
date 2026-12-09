import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { ListRow } from "@/components/app/list-row";
import { RevokeAccessButton, TeamMemberDialog } from "@/components/admin/team-dialogs";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { TeamMember } from "@/lib/admin";
import { Time, Tr } from "@/components/app/i18n";
import { getI18n } from "@/lib/i18n/server";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Tim dan akses", "Team and access");

export default function TimPage() {
  return (
    <PageBody>
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          <Tr k="internal.settings" />
        </Link>
      </Button>
      <PageHeader
        title={<Tr k="internal.team" />}
        description={<Tr k="internal.teamDescription" />}
        actions={<TeamMemberDialog />}
      />
      <Suspense fallback={<ListSkeleton />}>
        <TeamList />
      </Suspense>
    </PageBody>
  );
}

async function TeamList() {
  await requireSuperAdmin();
  const [{ items }, { d }] = await Promise.all([apiGet<{ items: TeamMember[] }>("/admin/team"), getI18n()]);
  const x = d.internal;
  if (items.length === 0) {
    return <EmptyState icon={<Users />} title={x.noTeam} description={x.noTeamHint} />;
  }
  return (
    <Card className="overflow-hidden">
      {items.map((m) => (
        <ListRow
          key={m.id}
          className={cn("py-3", m.status === "inactive" && "text-fg-3")}
          lead={<Avatar name={m.name} />}
          title={
            <>
              {m.name}
              {m.isSelf && <span className="font-normal text-fg-3"> ({d.users.you})</span>}
            </>
          }
          subtitle={m.email}
          meta={
            <>
              <Badge variant={m.role === "super_admin" ? "outline" : "subtle"}>{x.internalRole[m.role]}</Badge>
              <span className="text-fg-2 tabular sm:w-28 sm:text-right">{x.openTickets(m.openTickets)}</span>
              <span className="text-fg-3 sm:w-36 sm:text-right">
                {m.status === "active" && m.lastLoginAt ? <>{d.users.lastLogin} <Time iso={m.lastLoginAt} /></> : d.users.status[m.status]}
              </span>
            </>
          }
          action={<TeamMemberDialog member={m} />}
          footer={
            m.role === "developer" && (
            <div className="flex flex-wrap items-center gap-1.5">
              {m.access.length === 0 ? (
                <span className="text-xs text-fg-3">{x.noAccess}</span>
              ) : (
                m.access.map((g) => (
                  <span key={g.id} className="inline-flex items-center gap-1 rounded-md border border-line bg-sunken py-0.5 pl-2 text-xs">
                    <Link href={`/internal/klien/${g.organizationId}`} className="hover:underline">
                      <span className="font-mono">{g.orgCode}</span>
                      {g.scope === "organization" ? ` · ${x.wholeOrgLower}` : ` · ${g.productName}`}
                    </Link>
                    <RevokeAccessButton grant={g} />
                  </span>
                ))
              )}
            </div>
            )
          }
        />
      ))}
    </Card>
  );
}
