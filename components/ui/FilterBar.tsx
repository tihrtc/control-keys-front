"use client";

import React from "react";
import { LuSearch } from "react-icons/lu";

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  children?: React.ReactNode; // Permite injetar selects ou botões de filtro específicos
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  children,
  onResetFilters,
  hasActiveFilters = false,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-app-card border border-app-border p-3 rounded-xl mb-6 shadow-sm">
      <div className="flex flex-1 items-center gap-3">
        {/* Campo de Busca Padrão */}
        <div className="relative flex-1 max-w-md">
          <LuSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-app-text-secondary" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-9 pr-4 py-2 bg-app-surface border border-app-border rounded-lg text-sm text-app-text-primary placeholder:text-app-text-secondary focus:outline-none focus:ring-2 focus:ring-brand-blue"
          />
        </div>

        {/* Filtros customizados (Selects, Status, etc) */}
        {children}
      </div>

      {/* Botão de Limpar Filtros */}
      {hasActiveFilters && onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="text-xs font-medium text-rose-500 hover:bg-rose-500/10 px-3 py-2 rounded-lg transition-colors cursor-pointer"
        >
          Limpar Filtros
        </button>
      )}
    </div>
  );
}