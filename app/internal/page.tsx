import { Inbox } from "lucide-react";
import { EmptyState, PageBody, PageHeader } from "@/components/app/page-header";

export const metadata = { title: "Inbox" };

export default function InboxPage() {
  return (
    <PageBody>
      <PageHeader title="Inbox" description="Tiket yang perlu ditangani tim." />
      <EmptyState
        icon={<Inbox />}
        title="Inbox belum dibangun"
        description="Layout tiga kolom (tampilan, daftar, detail) menyusul di modul tiket. Rancangannya ada di docs/LAYAR-INTERNAL.md."
      />
    </PageBody>
  );
}
