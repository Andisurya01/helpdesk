// SEMENTARA: data sesi palsu sampai login Google + sesi dari helpdesk-api tersedia.
// Setelah itu layout membaca sesi dari API dan file ini dihapus.

export const demoClient = {
  role: "admin",
  identity: { orgCode: "PTA", title: "PT Andalan Abadi", subtitle: "Admin Klien" },
  user: { name: "Budi Santoso", email: "budi@andalan.co.id" },
};

export const demoInternal = {
  role: "super_admin",
  identity: { title: "Panel internal", subtitle: "Super Admin" },
  user: { name: "Andi Surya", email: "andi@contoh.id" },
};
