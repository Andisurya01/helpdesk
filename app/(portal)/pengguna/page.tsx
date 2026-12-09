import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Users } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState, MetricCard, PageBody, PageHeader } from "@/components/app/page-header";
import { UserDialog } from "@/components/admin/org-dialogs";
import { ListSkeleton } from "@/components/tickets/ticket-list";
import { getCurrentUser } from "@/lib/session";
import { apiGet } from "@/lib/server-api";
import type { OrgUsersView } from "@/lib/admin";
import { getI18n } from "@/lib/i18n/server";
import { Time } from "@/components/app/i18n";
import { cn } from "@/lib/utils";
import { pageTitle } from "@/lib/i18n/metadata";
import { ListRow } from "@/components/app/list-row";

export const generateMetadata = pageTitle("Pengguna", "Users");

export default function PenggunaPage() {
  return (
    <PageBody>
      <Suspense fallback={<ListSkeleton />}>
        <Content />
      </Suspense>
    </PageBody>
  );
}

async function Content() {
  const me = await getCurrentUser();
  // Hanya Admin Klien; API juga menolak peran lain dengan 403.
  if (me.user.clientRole !== "admin") redirect("/");
  const [v, { d }] = await Promise.all([apiGet<OrgUsersView>("/org/users"), getI18n()]);
  const products = v.products.map((p) => ({ id: p.id, productName: p.name, status: "active" as const }));
  const productName = new Map(v.products.map((p) => [p.id, p.name]));
  const full = v.maxUsers !== null && v.userCount >= v.maxUsers;

  return (
    <>
      <PageHeader
        title={d.users.title}
        description={v.allowedEmailDomains.length ? d.users.descDomains(v.allowedEmailDomains.join(", ")) : d.users.desc}
        actions={<UserDialog products={products} />}
      />
      <div className="grid grid-cols-2 gap-3">
        <MetricCard label={d.users.seatsUsed} value={v.maxUsers ? d.users.ofMax(v.userCount, v.maxUsers) : v.userCount} mono />
        <MetricCard label={d.users.clientAdmins} value={d.users.ofMax(v.adminCount, v.maxAdmins)} mono />
      </div>
      {full && (
        <p role="status" className="rounded-md border border-line-strong bg-sunken px-3 py-2 text-sm">
          {d.users.limitReached}
        </p>
      )}
      {v.users.length === 0 ? (
        <EmptyState icon={<Users />} title={d.users.empty} />
      ) : (
        <Card className="overflow-hidden">
          {v.users.map((u) => (
            <ListRow
              key={u.id}
              className={cn(u.status === "inactive" && "text-fg-3")}
              lead={<Avatar name={u.name} />}
              title={
                <>
                  {u.name}
                  {u.id === me.user.id && <span className="font-normal text-fg-3"> ({d.users.you})</span>}
                </>
              }
              subtitle={u.email}
              meta={
                <>
                  <Badge variant={u.role === "admin" ? "outline" : "subtle"}>{d.users.role[u.role]}</Badge>
                  <span className="hidden max-w-56 truncate text-fg-2 md:inline">
                    {u.role === "admin" ? d.users.allProducts : u.productIds.map((p) => productName.get(p)).filter(Boolean).join(", ") || d.users.noProducts}
                  </span>
                  <span className="text-fg-3 sm:w-36 sm:text-right">
                    {u.status === "active" && u.lastLoginAt ? <>{d.users.lastLogin} <Time iso={u.lastLoginAt} /></> : d.users.status[u.status]}
                  </span>
                </>
              }
              action={<UserDialog user={u} products={products} />}
            />
          ))}
        </Card>
      )}
    </>
  );
}
