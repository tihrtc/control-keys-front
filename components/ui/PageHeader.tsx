"use client";

import React from "react";
import { LuArrowLeft } from "react-icons/lu";

interface PageHeaderProps {
  title: string;
  description?: string;
  actionButton?: React.ReactNode;
  onBack?: () => void;
}

export function PageHeader({
  title,
  description,
  actionButton,
  onBack,
}: PageHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
      <div className="flex items-center gap-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            title="Voltar"
            className="w-10 h-10 rounded-xl border border-app-border bg-app-card hover:bg-app-surface text-app-text-secondary hover:text-app-text-primary flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <LuArrowLeft className="w-4 h-4" />
          </button>
        )}

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-app-text-primary">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-app-text-secondary mt-1">
              {description}
            </p>
          )}
        </div>
      </div>

      {actionButton && (
        <div className="flex items-center gap-3">{actionButton}</div>
      )}
    </div>
  );
}