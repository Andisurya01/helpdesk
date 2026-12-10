import type { TicketStatus } from "@/lib/ticket-status";
import type { TicketRef } from "@/lib/tickets";

/** Rilis (Fase 3): versi produk berisi tiket, dipasang per PT. Hanya untuk tim internal; klien melihat changelog. */
export type Release = {
  id: string;
  productId: string;
  productName: string;
  version: string;
  notesId: string | null;
  notesEn: string | null;
  status: "planned" | "staging" | "released";
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  ticketCount: number;
  deployCount: number;
};

export type ReleaseTicket = { ticketNo: string; title: string; status: TicketStatus; orgCode: string; deployedAt: string | null };

export type ReleaseTarget = {
  clientProductId: string;
  orgCode: string;
  orgName: string;
  installedVersion: string | null;
  deployedAt: string | null;
  deployedBy: string | null;
  ticketCount: number;
};

export type ReleaseDetail = Release & { tickets: ReleaseTicket[]; hiddenCount: number; targets: ReleaseTarget[] };

export type ReleaseList = { items: Release[]; products: { id: string; name: string }[] };

/** Changelog klien: Produk Klien yang terlihat beserta rilis yang sudah terpasang. */
export type ChangelogProduct = {
  clientProductId: string;
  productName: string;
  orgCode: string;
  orgName: string;
  installedVersion: string | null;
  goLiveDate: string | null;
  productionUrl: string | null;
  releases: { version: string; notes: string | null; deployedAt: string; tickets: TicketRef[] }[];
};
