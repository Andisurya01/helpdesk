import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-subtle", className)} {...props} />;
}

const bannerVariants = cva("flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm [&>svg]:size-4", {
  variants: {
    variant: {
      /** Informasi biasa. */
      info: "border-line-strong bg-surface text-fg",
      /** Tenang: menunggu pihak lain, tidak perlu tindakan. */
      quiet: "border-line bg-sunken text-fg-2",
      /** Perlu tindakan pengguna sekarang (paling menonjol). */
      attention: "border-primary bg-primary text-on-primary",
    },
  },
  defaultVariants: { variant: "info" },
});

export function Banner({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof bannerVariants>) {
  return <div role="status" className={cn(bannerVariants({ variant }), className)} {...props} />;
}
