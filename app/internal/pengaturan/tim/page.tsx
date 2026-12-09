import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";
import { RevokeAccessButton, TeamMemberDialog } from "@/components/admin/team-dialogs";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { requireSuperAdmin } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import { INTERNAL_ROLE_LABEL, USER_STATUS_LABEL, type TeamMember } from "@/lib/admin";
import { Time } from "@/components/app/i18n";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Tim dan akses", "Team and access");

export default function TimPage() {
  return (
    <PageBody>
      <Button variant="link" asChild className="self-start text-fg-2">
        <Link href="/internal/pengaturan">
          <ArrowLeft />
          Pengaturan
        </Link>
      </Button>
      <PageHeader
        title="Tim dan akses"
        description="Developer hanya melihat tiket di PT atau produk yang ditugaskan. Beri akses dari halaman Klien → detail PT → tab Akses developer."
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
  const { items } = await apiGet<{ items: TeamMember[] }>("/admin/team");
  if (items.length === 0) {
    return <EmptyState icon={<Users />} title="Belum ada anggota tim" description="Tambahkan developer yang membantu menangani tiket." />;
  }
  return (
    <Card className="overflow-hidden">
      {items.map((m) => (
        <div key={m.id} className={cn("flex flex-col gap-2 border-b border-line px-3 py-3 text-sm last:border-b-0", m.status === "inactive" && "text-fg-3")}>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Avatar name={m.name} />
            <div className="flex min-w-48 flex-1 flex-col">
              <span className="font-medium">
                {m.name}
                {m.isSelf && <span className="font-normal text-fg-3"> (Anda)</span>}
              </span>
              <span className="text-xs text-fg-2">{m.email}</span>
            </div>
            <Badge variant={m.role === "super_admin" ? "outline" : "subtle"}>{INTERNAL_ROLE_LABEL[m.role]}</Badge>
            <span className="w-28 text-right text-xs text-fg-2 tabular">{m.openTickets} tiket aktif</span>
            <span className="w-36 text-right text-xs text-fg-3">
              {m.status === "active" && m.lastLoginAt ? <>Masuk <Time iso={m.lastLoginAt} /></> : USER_STATUS_LABEL[m.status]}
            </span>
            <TeamMemberDialog member={m} />
          </div>
          {m.role === "developer" && (
            <div className="flex flex-wrap items-center gap-1.5 pl-11">
              {m.access.length === 0 ? (
                <span className="text-xs text-fg-3">Belum punya akses. Belum melihat tiket apa pun.</span>
              ) : (
                m.access.map((g) => (
                  <span key={g.id} className="inline-flex items-center gap-1 rounded-md border border-line bg-sunken py-0.5 pl-2 text-xs">
                    <Link href={`/internal/klien/${g.organizationId}`} className="hover:underline">
                      <span className="font-mono">{g.orgCode}</span>
                      {g.scope === "organization" ? " · seluruh PT" : ` · ${g.productName}`}
                    </Link>
                    <RevokeAccessButton grant={g} />
                  </span>
                ))
              )}
            </div>
          )}
        </div>
      ))}
    </Card>
  );
}
