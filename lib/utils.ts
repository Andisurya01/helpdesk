import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// tailwind-merge perlu tahu ukuran teks kustom (md) supaya tidak tertukar dengan warna teks.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["xs", "sm", "md", "lg", "xl"] }],
      h: ["h-control", "h-control-sm", "h-row", "h-topbar"],
      size: ["size-control", "size-control-sm"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
