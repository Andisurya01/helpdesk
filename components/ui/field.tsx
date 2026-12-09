import * as React from "react";
import { Label as LabelPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";
import { Tr } from "@/components/app/i18n";

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      data-slot="label"
      className={cn("text-sm font-medium text-fg peer-disabled:opacity-50", className)}
      {...props}
    />
  );
}

type FieldProps = {
  label: React.ReactNode;
  htmlFor: string;
  help?: React.ReactNode;
  error?: React.ReactNode;
  optional?: boolean;
  className?: string;
  children: React.ReactNode;
};

/** Label + kontrol + teks bantuan / pesan error. Kontrol di dalamnya diberi id = htmlFor. */
export function Field({ label, htmlFor, help, error, optional, className, children }: FieldProps) {
  return (
    <div data-slot="field" className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor}>
        {label}
        {optional && <span className="ml-1 font-normal text-fg-3">
            (<Tr k="common.optional" />)
          </span>}
      </Label>
      {children}
      {error ? (
        <p id={`${htmlFor}-error`} className="text-xs text-fg">
          {error}
        </p>
      ) : help ? (
        <p id={`${htmlFor}-help`} className="text-xs text-fg-3">
          {help}
        </p>
      ) : null}
    </div>
  );
}
