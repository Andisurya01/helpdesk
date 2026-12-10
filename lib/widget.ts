// Tipe data kunci widget (GET /admin/organizations/:id/widget-keys) dan info teknis laporan widget.

export type WidgetKey = {
  id: string;
  prefix: string;
  label: string;
  allowedOrigins: string[];
  signed: boolean;
  createdAt: string;
  createdBy: string;
  revokedAt: string | null;
  lastUsedAt: string | null;
};

export type WidgetProductKeys = {
  clientProductId: string;
  productName: string;
  status: string;
  keys: WidgetKey[];
};

/** Hasil buat / buat ulang: key dan secret hanya dikirim sekali ini. */
export type NewWidgetKey = WidgetKey & { key: string; secret: string };

/** tickets.client_info dari widget (sudah dibersihkan API). */
export type WidgetClientInfo = {
  userAgent?: string;
  language?: string;
  timezone?: string;
  platform?: string;
  screen?: string;
  viewport?: string;
  consoleErrors?: string[];
  identity?: { email: string; name: string; verified: boolean };
};
