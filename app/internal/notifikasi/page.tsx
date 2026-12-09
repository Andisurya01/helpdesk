import { PageBody, PageHeader } from "@/components/app/page-header";
import { NotificationList } from "@/components/account/notification-list";
import { Tr } from "@/components/app/i18n";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Notifikasi", "Notifications");

export default function NotifikasiPage() {
  return (
    <PageBody className="max-w-2xl">
      <PageHeader title={<Tr k="notif.title" />} description={<Tr k="notif.description" />} />
      <NotificationList />
    </PageBody>
  );
}
