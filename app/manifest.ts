import type { MetadataRoute } from "next";

/** PWA: aplikasi bisa dipasang di HP/desktop dan menerima web push (public/sw.js). Ikon sementara sampai logo final ada. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Helpdesk",
    short_name: "Helpdesk",
    description: "Laporkan masalah dan pantau perbaikan produk Anda.",
    lang: "id",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f6f6f5",
    theme_color: "#1a1a19",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
