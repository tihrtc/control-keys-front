"use client";

import React, { useMemo } from "react";
import {
  LuChevronLeft,
  LuChevronRight,
  LuChevronsLeft,
  LuChevronsRight,
} from "react-icons/lu";
import { CustomSelect } from "@/components";
import { SelectOption } from "@/types/shared";

export const ALL_ITEMS_PER_PAGE_VALUE = -1;

export interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (itemsPerPage: number) => void;
  pageSizeOptions?: number[];
  allowAllOption?: boolean;
  allOptionLabel?: string;
  isAllSelected?: boolean;
}

function toSafeInt(value: unknown, fallback: number, min = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) {
    return fallback;
  }
  return Math.floor(num);
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  pageSizeOptions = [10, 20, 50, 100],
  allowAllOption = true,
  allOptionLabel = "Todos",
  isAllSelected = false,
}: PaginationProps) {
  const safeTotalItems = toSafeInt(totalItems, 0, 0);
  const effectivePageSize = isAllSelected
    ? Math.max(1, safeTotalItems || 1)
    : toSafeInt(itemsPerPage, 20, 1);

  const computedTotalPages = Math.max(
    1,
    Math.ceil(safeTotalItems / effectivePageSize)
  );
  const safeTotalPages = isAllSelected
    ? 1
    : typeof totalPages === "number" &&
      Number.isFinite(totalPages) &&
      totalPages > 0
    ? Math.floor(totalPages)
    : computedTotalPages;

  const safeCurrentPage = Math.min(
    Math.max(1, toSafeInt(currentPage, 1, 1)),
    safeTotalPages
  );

  const calculateStartItem = (): number => {
    if (safeTotalItems === 0) return 0;
    if (isAllSelected) return 1;
    return (safeCurrentPage - 1) * effectivePageSize + 1;
  };

  const calculateEndItem = (): number => {
    if (safeTotalItems === 0) return 0;
    if (isAllSelected) return safeTotalItems;
    return Math.min(safeCurrentPage * effectivePageSize, safeTotalItems);
  };

  const getPageNumbers = (): (number | string)[] => {
    const siblingCount = 1;
    const totalPageNumbers = siblingCount + 5;

    if (safeTotalPages <= totalPageNumbers) {
      return Array.from({ length: safeTotalPages }, (_, index) => index + 1);
    }

    const leftSiblingIndex = Math.max(safeCurrentPage - siblingCount, 1);
    const rightSiblingIndex = Math.min(
      safeCurrentPage + siblingCount,
      safeTotalPages
    );

    const shouldShowLeftDots = leftSiblingIndex > 2;
    const shouldShowRightDots = rightSiblingIndex < safeTotalPages - 1;

    const firstPageIndex = 1;
    const lastPageIndex = safeTotalPages;

    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = 3 + 2 * siblingCount;
      const leftRange = Array.from({ length: leftItemCount }, (_, i) => i + 1);
      return [...leftRange, "...", safeTotalPages];
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = 3 + 2 * siblingCount;
      const rightRange = Array.from(
        { length: rightItemCount },
        (_, i) => safeTotalPages - rightItemCount + i + 1
      );
      return [firstPageIndex, "...", ...rightRange];
    }

    if (shouldShowLeftDots && shouldShowRightDots) {
      const middleRange = Array.from(
        { length: rightSiblingIndex - leftSiblingIndex + 1 },
        (_, i) => leftSiblingIndex + i
      );
      return [firstPageIndex, "...", ...middleRange, "...", lastPageIndex];
    }

    return [];
  };

  const pageNumbers = getPageNumbers();

  const selectOptions = useMemo<SelectOption[]>(() => {
    const baseOptions: SelectOption[] = pageSizeOptions.map((size) => ({
      value: String(size),
      label: `${size} por pág.`,
    }));

    if (allowAllOption) {
      baseOptions.push({
        value: String(ALL_ITEMS_PER_PAGE_VALUE),
        label: allOptionLabel,
      });
    }

    return baseOptions;
  }, [pageSizeOptions, allowAllOption, allOptionLabel]);

  const selectedOptionValue = isAllSelected
    ? String(ALL_ITEMS_PER_PAGE_VALUE)
    : String(toSafeInt(itemsPerPage, 20, 1));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 items-center gap-4 py-4 px-2 text-xs text-secondary w-full">
      {/* 1. Esquerda: Total de registros */}
      <div className="text-center sm:text-left">
        Mostrando{" "}
        <span className="font-semibold text-primary">
          {calculateStartItem()}
        </span>{" "}
        a{" "}
        <span className="font-semibold text-primary">
          {calculateEndItem()}
        </span>{" "}
        de{" "}
        <span className="font-semibold text-primary">{safeTotalItems}</span>{" "}
        registros
      </div>

      {/* 2. Centro: Botões de navegação centralizados */}
      <div className="flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safeCurrentPage <= 1}
          className="p-1.5 rounded-lg border border-borderSubtle bg-surface hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Primeira página"
        >
          <LuChevronsLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          className="p-1.5 rounded-lg border border-borderSubtle bg-surface hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Página anterior"
        >
          <LuChevronLeft className="w-4 h-4" />
        </button>

        {pageNumbers.map((pageItem, idx) => {
          if (pageItem === "...") {
            return (
              <span
                key={`dots-${idx}`}
                className="px-2 py-1 text-xs text-secondary select-none"
              >
                ...
              </span>
            );
          }

          const pageNumber = pageItem as number;
          const isActive = safeCurrentPage === pageNumber;

          return (
            <button
              key={pageNumber}
              type="button"
              onClick={() => onPageChange(pageNumber)}
              className={`min-w-8 h-8 px-2.5 rounded-lg border text-xs font-medium transition-colors flex items-center justify-center cursor-pointer ${
                isActive
                  ? "bg-brand text-white border-brand font-semibold shadow-sm"
                  : "bg-surface border-borderSubtle text-primary hover:bg-subtle"
              }`}
            >
              {pageNumber}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= safeTotalPages || safeTotalPages === 0}
          className="p-1.5 rounded-lg border border-borderSubtle bg-surface hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Próxima página"
        >
          <LuChevronRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safeTotalPages)}
          disabled={safeCurrentPage >= safeTotalPages || safeTotalPages === 0}
          className="p-1.5 rounded-lg border border-borderSubtle bg-surface hover:bg-subtle disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
          title="Última página"
        >
          <LuChevronsRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3. Direita: Seletor de limite por página via CustomSelect */}
      <div className="flex items-center justify-center sm:justify-end gap-2">
        <span>Exibir:</span>
        <div className="w-32">
          <CustomSelect
            options={selectOptions}
            value={selectedOptionValue}
            onChange={(val: string) => {
              const parsed = Number(val);
              if (Number.isFinite(parsed)) {
                onItemsPerPageChange(parsed);
              }
            }}
            className="text-xs [&_button]:min-h-8 [&_button]:py-1 [&_button]:px-2.5 [&_button]:rounded-lg [&_button]:text-xs [&_button]:bg-surface"
          />
        </div>
      </div>
    </div>
  );
}