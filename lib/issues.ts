import type { TicketStatus } from "@/lib/ticket-status";

/** Issue Induk (Fase 3): satu masalah produk yang dilaporkan beberapa PT. Hanya untuk tim internal. */
export type Issue = {
  id: string;
  productId: string;
  productName: string;
  title: string;
  description: string | null;
  status: "open" | "resolved";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
  ticketCount: number;
  openCount: number;
  orgCodes: string[];
};

export type IssueTicket = {
  ticketNo: string;
  title: string;
  status: TicketStatus;
  orgCode: string;
  orgName: string;
  priority: string;
  createdAt: string;
};

export type IssueDetail = Issue & { tickets: IssueTicket[]; hiddenCount: number };

export type IssueList = { items: Issue[]; products: { id: string; name: string }[] };

export function issueQuery(sp: Record<string, string | string[] | undefined>) {
  const p = new URLSearchParams();
  for (const k of ["status", "productId", "q"]) {
    const v = sp[k];
    if (typeof v === "string" && v) p.set(k, v);
  }
  const s = p.toString();
  return s ? `?${s}` : "";
}
