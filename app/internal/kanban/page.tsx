import { Suspense } from "react";
import { PageBody, PageHeader } from "@/components/app/page-header";
import { Skeleton } from "@/components/ui/feedback";
import { Tr } from "@/components/app/i18n";
import { KanbanBoard } from "@/components/kanban/kanban-board";
import { apiGet } from "@/lib/server-api";
import type { Board } from "@/lib/board";
import { pageTitle } from "@/lib/i18n/metadata";

export const generateMetadata = pageTitle("Kanban", "Kanban");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function KanbanPage({ searchParams }: Props) {
  return (
    <PageBody className="max-w-none">
      <PageHeader title="Kanban" description={<Tr k="board.description" />} />
      <Suspense fallback={<BoardSkeleton />}>
        <BoardData searchParams={searchParams} />
      </Suspense>
    </PageBody>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

async function BoardData({ searchParams }: Props) {
  const sp = await searchParams;
  const filter = { org: one(sp.org), product: one(sp.product), assignee: one(sp.assignee) };
  const q = new URLSearchParams(Object.entries(filter).filter(([, v]) => v));
  const board = await apiGet<Board>(`/board${q.size ? `?${q}` : ""}`);
  return <KanbanBoard board={board} filter={filter} />;
}

function BoardSkeleton() {
  return (
    <div className="flex flex-col gap-3">
      <Skeleton className="h-8 w-96 max-w-full" />
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-96 w-72 shrink-0" />
        ))}
      </div>
    </div>
  );
}
