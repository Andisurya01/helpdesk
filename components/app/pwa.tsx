"use client";

import * as React from "react";

/** Daftarkan service worker (web push + aplikasi terpasang). Tidak ada yang dirender. */
export function ServiceWorkerRegister() {
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Gagal mendaftar (mis. browser privat) tidak boleh mengganggu aplikasi.
    });
  }, []);
  return null;
}
