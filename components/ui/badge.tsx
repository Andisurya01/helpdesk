import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const badgeVariants = cva(
  "inline-flex h-5 shrink-0 items-center gap-1 whitespace-nowrap rounded-sm border border-transparent px-1.5 text-xs font-medium leading-none [&_svg]:size-3",
  {
    variants: {
      variant: {
        solid: "bg-primary text-on-primary",
        outline: "border-line-strong text-fg",
        subtle: "bg-subtle text-fg-2",
        muted: "bg-subtle text-fg-3 line-through",
      },
    },
    defaultVariants: { variant: "subtle" },
  },
);

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export function Kbd({ className, ...props }: React.ComponentProps<"kbd">) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "inline-flex h-4.5 items-center rounded-sm border border-b-2 border-line bg-surface px-1.5 font-mono text-[11px] font-medium leading-none text-fg-2",
        className,
      )}
      {...props}
    />
  );
}
