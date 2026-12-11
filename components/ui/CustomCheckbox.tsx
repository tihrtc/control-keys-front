"use client";

import React from "react";
import { LuCheck, LuMinus } from "react-icons/lu";

export interface CustomCheckboxProps {
  label?: string;
  checked: boolean;
  indeterminate?: boolean;
  onChange?: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
}

export function CustomCheckbox({
  label,
  checked,
  indeterminate = false,
  onChange,
  disabled = false,
  className = "",
}: CustomCheckboxProps) {
  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (disabled) return;

    const nextValue = indeterminate ? true : !checked;
    onChange?.(nextValue);
  };

  const isActive = checked || indeterminate;

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? "mixed" : checked}
      aria-label={label}
      disabled={disabled}
      onClick={handleToggle}
      className={`inline-flex items-center gap-2 select-none text-left ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      } ${className}`}
    >
      <span
        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-all duration-150 ${
          isActive
            ? "bg-brand border-brand text-white shadow-2xs"
            : "bg-subtle border-borderSubtle text-transparent hover:border-brand"
        }`}
      >
        {indeterminate ? (
          <LuMinus className="w-3 h-3 stroke-3 text-white" />
        ) : (
          <LuCheck
            className={`w-3 h-3 stroke-3 text-white transition-transform duration-150 ${
              checked ? "scale-100 opacity-100" : "scale-0 opacity-0"
            }`}
          />
        )}
      </span>

      {label && (
        <span className="text-sm font-medium text-primary">{label}</span>
      )}
    </button>
  );
}