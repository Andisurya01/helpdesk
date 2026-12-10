// Tipe integrasi GitHub (Fase 4 Tahap 3). Sumber: helpdesk-api internal/ticket/github.go.

/** Rincian commit/PR pada pesan timeline kind "git" (internal saja). */
export type GitInfo = {
  provider: string;
  repo: string;
  repoUrl?: string;
  type: "commit" | "pull_request";
  /** sha lengkap (commit) atau nomor PR */
  ref: string;
  url?: string;
  title: string;
  message?: string;
  author?: string;
  branch?: string;
  action?: "opened" | "reopened" | "merged";
};

/** Satu baris panel Git di detail tiket internal. */
export type GitRef = {
  provider: string;
  repository: string;
  type: "commit" | "pull_request";
  ref: string;
  url: string;
  title: string;
  state?: string;
  createdAt: string;
};

export type GitHubDelivery = {
  at: string;
  event: string;
  deliveryId?: string;
  result: string;
  repo?: string;
  recorded: number;
  tickets?: string[];
};

export type GitHubIntegration = {
  webhookUrl: string;
  configured: boolean;
  encryptionReady: boolean;
  secretCreatedAt: string | null;
  secretCreatedBy: string;
  lastDelivery: GitHubDelivery | null;
};

/** Teks pendek rujukan: sha 7 karakter atau #nomor PR. */
export function shortRef(type: GitRef["type"], ref: string) {
  return type === "commit" ? ref.slice(0, 7) : `#${ref}`;
}
