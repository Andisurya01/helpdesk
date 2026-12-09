import * as React from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full min-w-0 rounded-md border border-line-strong bg-surface px-2.5 text-sm text-fg transition-[border-color,box-shadow] placeholder:text-fg-3 hover:border-line-hover focus:border-fg-3 focus:shadow-ring focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[1.5px] aria-invalid:border-fg";

export function Input({ className, type = "text", ...props }: React.ComponentProps<"input">) {
  return <input type={type} data-slot="input" className={cn(control, "h-control", className)} {...props} />;
}

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return <textarea data-slot="textarea" className={cn(control, "min-h-21 resize-y py-2", className)} {...props} />;
}

/** Select bawaan browser yang diberi gaya token. Ramah HP; Combobox (dengan pencarian) menyusul. */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <select
      data-slot="select"
      className={cn(
        control,
        "h-control cursor-pointer appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%2393938f%22 stroke-width=%222%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-position-[right_8px_center] bg-no-repeat pr-8",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
