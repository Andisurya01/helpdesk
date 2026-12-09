import * as React from "react";
import { Headset } from "lucide-react";
import { cn } from "@/lib/utils";

type AvatarProps = {
  name?: string;
  src?: string | null;
  /** Avatar "Tim Support" yang dilihat klien untuk semua balasan internal. */
  support?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizes = { sm: "size-4.5 text-[9px]", md: "size-6 text-[10px]", lg: "size-9 text-xs" };

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

export function Avatar({ name = "", src, support, size = "md", className }: AvatarProps) {
  const base = cn("grid shrink-0 place-items-center overflow-hidden rounded-full font-medium", sizes[size], className);
  if (support) {
    return (
      <span className={cn(base, "bg-primary text-on-primary")} aria-label="Tim Support">
        <Headset className="size-[60%]" />
      </span>
    );
  }
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- foto profil Google, ukuran kecil
    return <img src={src} alt={name} className={cn(base, "object-cover")} referrerPolicy="no-referrer" />;
  }
  return (
    <span className={cn(base, "bg-subtle text-fg-2")} aria-label={name}>
      {initials(name)}
    </span>
  );
}
