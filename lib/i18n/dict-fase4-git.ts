// Teks Fase 4 Tahap 3: integrasi GitHub (Pengaturan → Integrasi, pesan git di timeline, panel Git).
// Digabung ke kamus utama di dict.ts; struktur bahasa Inggris wajib sama (tipe F4Git).

const id = {
  git: {
    title: "Integrasi",
    description:
      "Hubungkan repositori GitHub: commit dan pull request yang menyebut nomor tiket (mis. fix PTA-0012) otomatis tercatat di tiket sebagai catatan internal.",
    github: "GitHub",
    githubText:
      "Pasang webhook di setiap repositori (Settings → Webhooks → Add webhook) atau sekali di organisasi GitHub. Isi kolomnya seperti di bawah.",
    webhookUrl: "Payload URL",
    contentType: "Content type",
    events: "Events",
    eventsValue: "Pilih “Let me select individual events”, lalu centang Pushes dan Pull requests.",
    secret: "Secret",
    secretSet: (date: string, by: string) => (by ? `Rahasia dibuat ${date} oleh ${by}.` : `Rahasia dibuat ${date}.`),
    secretNone: "Belum ada rahasia. Semua kiriman webhook ditolak sampai rahasia dibuat.",
    noEncryption:
      "ENCRYPTION_KEY belum diisi di server API, jadi rahasia webhook belum bisa dibuat. Isi ENCRYPTION_KEY di file .env helpdesk-api, lalu jalankan ulang API.",
    create: "Buat rahasia",
    regenerate: "Buat ulang",
    regenerateTitle: "Buat ulang rahasia?",
    regenerateText:
      "Rahasia lama langsung tidak berlaku. Ganti kolom Secret di semua webhook GitHub dengan rahasia baru.",
    creating: "Membuat…",
    remove: "Hapus",
    removeTitle: "Hapus rahasia webhook?",
    removeText:
      "Semua kiriman webhook GitHub ditolak sampai rahasia baru dibuat. Commit dan PR yang sudah tercatat di tiket tetap ada.",
    removing: "Menghapus…",
    cancel: "Batal",
    onceTitle: "Rahasia webhook GitHub",
    onceText: "Salin sekarang ke kolom Secret di webhook GitHub. Rahasia ini hanya ditampilkan sekali.",
    done: "Selesai",
    lastDelivery: "Pengiriman terakhir",
    noDelivery: "Belum ada kiriman dari GitHub. Setelah webhook dipasang, GitHub mengirim “ping” untuk menguji.",
    result: {
      ok: "Berhasil",
      ignored: "Diabaikan (event lain)",
      invalid_signature: "Ditolak: tanda tangan tidak cocok dengan rahasia",
      too_large: "Ditolak: isi terlalu besar",
      bad_payload: "Ditolak: isi tidak dikenali",
      error: "Gagal di server",
    } as Record<string, string>,
    recorded: (n: number) => (n ? `${n} rujukan baru` : "Tidak ada rujukan baru"),
    howTo: "Cara pakai",
    howToText:
      "Sebut nomor tiket di pesan commit, atau di judul, isi, atau nama branch pull request. Commit yang sama tidak dicatat dua kali. Pull request dicatat saat dibuka, dibuka ulang, dan di-merge. Klien tidak pernah melihat catatan ini.",
    // Timeline dan panel di detail tiket internal.
    commit: "Commit",
    pullRequest: "Pull request",
    by: (who: string) => `oleh ${who}`,
    onBranch: (branch: string) => `di ${branch}`,
    action: { opened: "dibuka", reopened: "dibuka ulang", merged: "di-merge" } as Record<string, string>,
    panel: "Git",
    panelEmpty: (no: string) => `Belum ada commit atau PR. Sebut ${no} di pesan commit atau pull request.`,
    state: { opened: "Terbuka", reopened: "Dibuka ulang", merged: "Merged" } as Record<string, string>,
    openOnGitHub: "Buka di GitHub",
  },
};

type F4Git = typeof id;

const en: F4Git = {
  git: {
    title: "Integrations",
    description:
      "Connect GitHub repositories: commits and pull requests that mention a ticket number (e.g. fix PTA-0012) are added to the ticket as internal notes.",
    github: "GitHub",
    githubText:
      "Add a webhook to each repository (Settings → Webhooks → Add webhook) or once to the GitHub organization. Fill in the fields as shown below.",
    webhookUrl: "Payload URL",
    contentType: "Content type",
    events: "Events",
    eventsValue: "Choose “Let me select individual events”, then tick Pushes and Pull requests.",
    secret: "Secret",
    secretSet: (date: string, by: string) => (by ? `Secret created ${date} by ${by}.` : `Secret created ${date}.`),
    secretNone: "No secret yet. Every webhook delivery is rejected until a secret is created.",
    noEncryption:
      "ENCRYPTION_KEY is not set on the API server, so a webhook secret can't be created yet. Set ENCRYPTION_KEY in the helpdesk-api .env file, then restart the API.",
    create: "Create secret",
    regenerate: "Regenerate",
    regenerateTitle: "Regenerate the secret?",
    regenerateText: "The old secret stops working right away. Replace the Secret field in every GitHub webhook with the new one.",
    creating: "Creating…",
    remove: "Delete",
    removeTitle: "Delete the webhook secret?",
    removeText:
      "Every GitHub webhook delivery is rejected until a new secret is created. Commits and PRs already recorded on tickets stay.",
    removing: "Deleting…",
    cancel: "Cancel",
    onceTitle: "GitHub webhook secret",
    onceText: "Copy it now into the Secret field of the GitHub webhook. This secret is shown only once.",
    done: "Done",
    lastDelivery: "Last delivery",
    noDelivery: "No deliveries from GitHub yet. After the webhook is added, GitHub sends a “ping” to test it.",
    result: {
      ok: "Succeeded",
      ignored: "Ignored (other event)",
      invalid_signature: "Rejected: the signature doesn't match the secret",
      too_large: "Rejected: payload too large",
      bad_payload: "Rejected: unrecognized payload",
      error: "Server error",
    },
    recorded: (n: number) => (n ? `${n} new ${n === 1 ? "reference" : "references"}` : "No new references"),
    howTo: "How to use",
    howToText:
      "Mention the ticket number in a commit message, or in a pull request's title, description or branch name. The same commit is never recorded twice. Pull requests are recorded when opened, reopened and merged. Clients never see these notes.",
    commit: "Commit",
    pullRequest: "Pull request",
    by: (who: string) => `by ${who}`,
    onBranch: (branch: string) => `on ${branch}`,
    action: { opened: "opened", reopened: "reopened", merged: "merged" },
    panel: "Git",
    panelEmpty: (no: string) => `No commits or PRs yet. Mention ${no} in a commit message or pull request.`,
    state: { opened: "Open", reopened: "Reopened", merged: "Merged" },
    openOnGitHub: "Open on GitHub",
  },
};

export const F4_GIT_DICTS = { id, en };
