"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          "flex h-9 w-full rounded border border-neutral-300 bg-white px-2 py-1 text-sm text-neutral-900",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
