import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-transparent text-sm font-medium leading-none transition-[background-color,border-color,color] focus-visible:shadow-ring disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4",
  {
    variants: {
      variant: {
        primary: "bg-primary text-on-primary hover:bg-primary-hover",
        secondary: "border-line-strong bg-surface text-fg shadow-xs hover:bg-sunken",
        ghost: "text-fg-2 hover:bg-hover hover:text-fg",
        // Sementara sama dengan secondary; bedanya lewat ikon dan teks. Warna menyusul.
        destructive: "border-line-strong bg-surface text-fg shadow-xs hover:bg-sunken",
        link: "h-auto border-0 px-0 text-fg underline-offset-4 hover:underline",
      },
      size: {
        md: "h-control px-3",
        sm: "h-control-sm px-2.5",
        icon: "size-control",
        "icon-sm": "size-control-sm",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
