"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export const THEME_KEY = "hd-theme";

/**
 * Dijalankan sebelum halaman tampil (di <head>), supaya tidak ada kilatan tema terang saat
 * pengguna memilih gelap. Nilai tersimpan: "light" | "dark"; kosong = ikuti sistem.
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_KEY}');if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','light')}})()`;

function currentTheme(): "light" | "dark" {
  return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
}

function subscribeTheme(onChange: () => void) {
  const obs = new MutationObserver(onChange);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}

export function ThemeToggle() {
  const theme = React.useSyncExternalStore(subscribeTheme, currentTheme, () => null);

  const toggle = () => {
    const next = currentTheme() === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {}
  };

  return (
    <Button variant="ghost" size="icon-sm" onClick={toggle} aria-label={theme === "dark" ? "Tema terang" : "Tema gelap"}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}
