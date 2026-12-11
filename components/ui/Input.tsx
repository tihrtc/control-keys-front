"use client";

import React, { InputHTMLAttributes } from "react";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "value"> {
  hasIcon?: boolean;
  value?: string | number | readonly string[] | null;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ hasIcon = false, className = "", value, ...props }, ref) => {
    return (
      <input
        ref={ref}
        value={value ?? ""}
        className={`block w-full h-10 rounded-xl border border-borderSubtle bg-subtle py-2 ${
          hasIcon ? "pl-10" : "pl-3.5"
        } pr-3.5 text-sm text-primary placeholder:text-secondary/75 transition-all duration-200 focus:bg-surface focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 hover:bg-surface hover:border-brand/50 disabled:opacity-50 disabled:cursor-not-allowed ${className}`}
        {...props}
      />
    );
  }
);

Input.displayName = "Input";