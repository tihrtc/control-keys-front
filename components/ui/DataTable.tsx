"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import {
  LuArrowUp,
  LuArrowDown,
  LuArrowUpDown,
  LuCircleX,
  LuEyeOff,
  LuTrash2,
} from "react-icons/lu";
import { FaRegCheckCircle } from "react-icons/fa";
import { CustomCheckbox, Tooltip } from "@/components";
import { Column, SelectOption, SortDirection } from "@/types/shared";

export interface TableSortRule {
  field: string;
  direction: SortDirection;
}

export interface SortClickOptions {
  multi?: boolean;
}

// Helper centralizado para formatar opções de status garantindo o envio do public_id
export function formatStatusOptions(
  statusOptions: any[] = [],
  includeAllOption = true,
  allLabel = "Todos os Status"
): SelectOption[] {
  const mapped: SelectOption[] = statusOptions
    .filter((opt: any) => (opt?.value ?? opt?.public_id ?? opt?.id) !== "")
    .map((opt: any) => ({
      value: String(
        opt?.public_id || opt?.value || opt?.code || opt?.id || ""
      ),
      label: String(opt?.name || opt?.label || opt?.code || ""),
    }));

  return includeAllOption
    ? [{ value: "", label: allLabel }, ...mapped]
    : mapped;
}

// Helper centralizado para verificar se um registro está apagado (DELETED)
export function isRecordDeleted(item: any): boolean {
  const statusCode = String(
    item?.status_code || item?.status || ""
  ).toUpperCase();
  const statusName = String(item?.status_name || "").toLowerCase();
  return statusCode === "DELETED" || statusName === "apagado";
}

// Helper centralizado para verificar se um registro está ativo (ACTIVE)
export function isRecordActive(item: any): boolean {
  if (isRecordDeleted(item)) return false;
  const statusCode = String(
    item?.status_code || item?.status || ""
  ).toUpperCase();
  return (
    statusCode === "ACTIVE" ||
    item?.status_name === "Ativo" ||
    item?.status_id === 1
  );
}

// Componente Badge padronizado para colunas de Status em todas as DataTables
export function StatusBadge({ item }: { item: any }) {
  const statusName = String(item?.status_name || item?.status || "Inativo");
  const statusCode = String(item?.status_code || "").trim().toUpperCase();
  const statusLower = statusName.trim().toLowerCase();

  let badgeStyle =
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
  let icon = <LuCircleX className="w-3.5 h-3.5 shrink-0" />;
  let label = statusName;

  if (
    statusCode === "ACTIVE" ||
    statusCode === "AVAILABLE" ||
    statusCode === "RETURNED" ||
    statusLower === "ativo" ||
    statusLower === "disponível" ||
    statusLower === "disponivel" ||
    statusLower === "devolvido" ||
    item?.status_id === 1
  ) {
    badgeStyle =
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    icon = <FaRegCheckCircle className="w-3.5 h-3.5 shrink-0" />;
    label =
      statusCode === "ACTIVE" || statusLower === "ativo"
        ? "Ativo"
        : statusName;
  } else if (
    statusCode === "IN_USE" ||
    statusCode === "CHECKED_OUT" ||
    statusCode === "PENDING" ||
    statusLower === "em uso" ||
    statusLower === "em_uso" ||
    statusLower === "pendente"
  ) {
    badgeStyle =
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
    icon = <LuCircleX className="w-3.5 h-3.5 shrink-0" />;
    label = statusName;
  } else if (
    statusCode === "INVISIBLE" ||
    statusCode === "HIDDEN" ||
    statusLower === "oculto"
  ) {
    badgeStyle = "bg-badge-bg text-badge-text border-brand/30";
    icon = <LuEyeOff className="w-3.5 h-3.5 shrink-0" />;
    label = "Oculto";
  } else if (
    statusCode === "DELETED" ||
    statusCode === "MAINTENANCE" ||
    statusCode === "LOST" ||
    statusCode === "OVERDUE" ||
    statusLower === "apagado" ||
    statusLower === "manutenção" ||
    statusLower === "manutencao" ||
    statusLower === "perdida" ||
    statusLower === "em atraso"
  ) {
    badgeStyle =
      "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    icon = <LuTrash2 className="w-3.5 h-3.5 shrink-0" />;
    label =
      statusCode === "DELETED" || statusLower === "apagado"
        ? "Apagado"
        : statusName;
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${badgeStyle}`}
    >
      {icon}
      {label}
    </span>
  );
}

/**
 * Célula inteligente que detecta automaticamente se o conteúdo ultrapassou
 * a largura disponível na coluna e exibe um Tooltip apenas quando houver corte.
 */
function TableCellContent({
  children,
  tooltipText,
  align = "left",
}: {
  children: React.ReactNode;
  tooltipText?: string | null;
  align?: "left" | "center" | "right";
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [extractedText, setExtractedText] = useState<string>("");

  useEffect(() => {
    const el = contentRef.current;
    if (!el) return;

    const checkOverflow = () => {
      let overflowDetected = el.scrollWidth > el.clientWidth + 1;

      if (!overflowDetected) {
        const descendants = el.querySelectorAll<HTMLElement>("*");
        for (let i = 0; i < descendants.length; i++) {
          const child = descendants[i];
          if (
            child.scrollWidth > child.clientWidth + 1 ||
            child.scrollHeight > child.clientHeight + 1
          ) {
            overflowDetected = true;
            break;
          }
        }
      }

      setIsOverflowing(overflowDetected);

      const text = (el.textContent || "").trim();
      if (text && text !== "-") {
        setExtractedText(text);
      }
    };

    const rafId = requestAnimationFrame(checkOverflow);

    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => {
        requestAnimationFrame(checkOverflow);
      });
      observer.observe(el);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer?.disconnect();
    };
  }, [children, tooltipText]);

  const resolvedTooltip = useMemo(() => {
    if (tooltipText && tooltipText.trim() !== "" && tooltipText !== "-") {
      return tooltipText;
    }
    if (typeof children === "string" || typeof children === "number") {
      const str = String(children).trim();
      return str && str !== "-" ? str : null;
    }
    if (extractedText) {
      return extractedText;
    }
    return null;
  }, [children, tooltipText, extractedText]);

  const alignClass =
    align === "center"
      ? "text-center"
      : align === "right"
        ? "text-right"
        : "text-left";

  const innerContent = (
    <div
      ref={contentRef}
      className={`block w-full min-w-0 truncate ${alignClass}`}
    >
      {children}
    </div>
  );

  if (!isOverflowing || !resolvedTooltip) {
    return innerContent;
  }

  return (
    <Tooltip content={resolvedTooltip} maxWidthClass="max-w-sm" className="w-full">
      {innerContent}
    </Tooltip>
  );
}

// Estende Column<T> para aceitar tanto header/accessorKey/cell quanto label/key/render
export type DataTableColumn<T> = Partial<Column<T>> & {
  header?: string;
  label?: string;
  accessorKey?: keyof T | string;
  key?: keyof T | string;
  cell?: (item: T, index?: number) => React.ReactNode;
  render?: (item: T, index?: number) => React.ReactNode;
  disableAutoTooltip?: boolean;
};

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  keyExtractor?: (item: T, index?: number) => string;
  rowKey?: (item: T, index?: number) => string;
  isLoading?: boolean;
  selectedIds?: string[];
  onSelectAll?: (checked: boolean) => void;
  onSelectOne?: (id: string, checked: boolean) => void;
  sortField?: string;
  sortDirection?: SortDirection;
  sortRules?: TableSortRule[];
  onSort?: (field: string, options?: SortClickOptions) => void;
  renderActions?: (item: T) => React.ReactNode;
  emptyMessage?: string;
  tableFixed?: boolean;
  lazyLoad?: boolean;
  lazyBatchSize?: number;
  maxHeightClass?: string;
  statusOptions?: any[];
  footer?: React.ReactNode;
}

function getComparableFieldValue<T>(item: T, field: string): any {
  if (field === "id" || field === "public_id") {
    return (item as any).public_id || (item as any).id || "";
  }
  if (field === "status") {
    return (
      (item as any).status_name ||
      (item as any).status_code ||
      (item as any).status ||
      ""
    );
  }
  return (item as any)[field];
}

export function DataTable<T>({
  columns,
  data = [],
  keyExtractor,
  rowKey,
  isLoading = false,
  selectedIds,
  onSelectAll,
  onSelectOne,
  sortField: externalSortField,
  sortDirection: externalSortDirection,
  sortRules: externalSortRules,
  onSort: externalOnSort,
  renderActions,
  emptyMessage = "Nenhum registro encontrado.",
  tableFixed = true,
  lazyLoad = false,
  lazyBatchSize = 20,
  statusOptions = [],
  footer,
}: DataTableProps<T>) {
  const [internalSortRules, setInternalSortRules] = useState<TableSortRule[]>(
    []
  );

  const [visibleCount, setVisibleCount] = useState(lazyBatchSize);
  const sentinelRef = useRef<HTMLTableRowElement>(null);

  const formattedStatusOptions = useMemo(
    () => formatStatusOptions(statusOptions),
    [statusOptions]
  );

  const effectiveSortRules = useMemo<TableSortRule[]>(() => {
    if (externalSortRules && externalSortRules.length > 0) {
      return externalSortRules;
    }
    if (externalSortField) {
      return [
        {
          field: externalSortField,
          direction: externalSortDirection ?? "asc",
        },
      ];
    }
    return internalSortRules;
  }, [
    externalSortRules,
    externalSortField,
    externalSortDirection,
    internalSortRules,
  ]);

  const currentSortField =
    externalSortField ?? effectiveSortRules[0]?.field ?? "";
  const currentSortDirection =
    externalSortDirection ?? effectiveSortRules[0]?.direction ?? "asc";

  const getRowId = (item: T, index: number): string => {
    const extractor = keyExtractor || rowKey;
    const extracted = extractor ? extractor(item, index) : undefined;
    if (extracted) return String(extracted);

    const rawId = (item as any)?.id ?? (item as any)?.public_id;
    if (rawId !== undefined && rawId !== null && rawId !== "") {
      return `${rawId}-${index}`;
    }

    return `row-${index}`;
  };

  const hasSelection = Boolean(onSelectAll && onSelectOne && selectedIds);
  const isAllSelected =
    hasSelection &&
    data.length > 0 &&
    data.every((item, idx) => selectedIds!.includes(getRowId(item, idx)));

  const handleSort = (
    field: string,
    e: React.MouseEvent<HTMLTableCellElement>
  ) => {
    const isMulti = Boolean(e.shiftKey);

    if (externalOnSort) {
      externalOnSort(field, { multi: isMulti });
      return;
    }

    setInternalSortRules((prev) => {
      const idx = prev.findIndex((r) => r.field === field);
      if (isMulti) {
        if (idx >= 0) {
          const nextDir: SortDirection =
            prev[idx].direction === "asc" ? "desc" : "asc";
          return prev.map((rule, i) =>
            i === idx ? { ...rule, direction: nextDir } : rule
          );
        }
        return [...prev, { field, direction: "asc" }];
      }

      if (idx === 0 && prev.length === 1) {
        const nextDir: SortDirection =
          prev[0].direction === "asc" ? "desc" : "asc";
        return [{ field, direction: nextDir }];
      }
      return [{ field, direction: "asc" }];
    });
  };

  const sortedData = useMemo(() => {
    if (!data || data.length === 0 || effectiveSortRules.length === 0) {
      return data;
    }

    return [...data].sort((a, b) => {
      for (const rule of effectiveSortRules) {
        let valA = getComparableFieldValue(a, rule.field);
        let valB = getComparableFieldValue(b, rule.field);

        if (typeof valA === "string") valA = valA.toLowerCase();
        if (typeof valB === "string") valB = valB.toLowerCase();

        if (valA == null && valB != null)
          return rule.direction === "asc" ? -1 : 1;
        if (valA != null && valB == null)
          return rule.direction === "asc" ? 1 : -1;
        if (valA < valB) return rule.direction === "asc" ? -1 : 1;
        if (valA > valB) return rule.direction === "asc" ? 1 : -1;
      }
      return 0;
    });
  }, [data, effectiveSortRules]);

  useEffect(() => {
    if (lazyLoad) {
      setVisibleCount(lazyBatchSize);
    }
  }, [
    currentSortField,
    currentSortDirection,
    effectiveSortRules,
    lazyLoad,
    lazyBatchSize,
  ]);

  useEffect(() => {
    if (!lazyLoad || visibleCount >= sortedData.length) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((prev) =>
            Math.min(prev + lazyBatchSize, sortedData.length)
          );
        }
      },
      {
        rootMargin: "120px",
        threshold: 0.1,
      }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [lazyLoad, visibleCount, sortedData.length, lazyBatchSize]);

  const displayedData = useMemo(() => {
    if (!lazyLoad) return sortedData;
    return sortedData.slice(0, visibleCount);
  }, [lazyLoad, sortedData, visibleCount]);

  const hasMoreToLazyLoad = lazyLoad && visibleCount < sortedData.length;

  const renderHeaderCell = (col: DataTableColumn<T>, index: number) => {
    const fieldKey = col.sortKey || ((col.accessorKey ?? col.key) as string);
    const headerTitle = col.header ?? col.label ?? "";
    const isSortable = Boolean(col.sortable && fieldKey);
    const ruleIndex = isSortable
      ? effectiveSortRules.findIndex((r) => r.field === fieldKey)
      : -1;
    const activeRule = ruleIndex >= 0 ? effectiveSortRules[ruleIndex] : null;
    const showPriorityBadge = effectiveSortRules.length > 1 && ruleIndex >= 0;

    return (
      <th
        key={index}
        className={`p-4 text-xs font-bold tracking-wider uppercase text-secondary select-none first:rounded-tl-xl last:rounded-tr-xl ${
          isSortable
            ? "cursor-pointer hover:text-primary hover:bg-subtle/80 transition-colors"
            : ""
        } ${col.width ? col.width : ""} ${col.className || ""}`}
        onClick={(e) => isSortable && handleSort(fieldKey, e)}
      >
        <div
          className={`flex items-center gap-1.5 ${
            col.align === "center"
              ? "justify-center"
              : col.align === "right"
                ? "justify-end"
                : "justify-start"
          }`}
        >
          <span>{headerTitle}</span>
          {showPriorityBadge && (
            <span className="inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold rounded bg-badge-bg text-badge-text border border-brand/30 leading-none">
              {ruleIndex + 1}º
            </span>
          )}
          {isSortable && (
            <span className="text-secondary">
              {activeRule ? (
                activeRule.direction === "asc" ? (
                  <LuArrowUp className="w-3.5 h-3.5 text-brand" />
                ) : (
                  <LuArrowDown className="w-3.5 h-3.5 text-brand" />
                )
              ) : (
                <LuArrowUpDown className="w-3.5 h-3.5 opacity-65 hover:opacity-100 transition-opacity" />
              )}
            </span>
          )}
        </div>
      </th>
    );
  };

  return (
    <div
      data-status-options-count={formattedStatusOptions.length}
      className={`bg-surface border border-borderSubtle rounded-xl shadow-sm h-auto overflow-visible mb-6 transition-opacity duration-200 ${
        isLoading
          ? "opacity-60 pointer-events-none select-none"
          : "opacity-100"
      }`}
    >
      <div className="h-auto overflow-x-auto md:overflow-visible">
        <table
          className={`w-full text-left text-sm border-collapse ${
            tableFixed ? "table-fixed" : ""
          }`}
        >
          {/* Cabeçalho */}
          <thead className="sticky top-0 z-10 bg-surface rounded-t-xl">
            <tr className="border-b border-borderSubtle bg-subtle/60 text-secondary text-xs uppercase font-medium">
              {hasSelection && (
                <th className="p-4 w-12 text-center first:rounded-tl-xl">
                  <CustomCheckbox
                    checked={isAllSelected}
                    onChange={(checked) => onSelectAll!(checked)}
                  />
                </th>
              )}

              {columns.map((col, index) => renderHeaderCell(col, index))}

              {renderActions && (
                <th className="p-4 text-right pr-6 w-36 font-bold tracking-wider uppercase text-secondary last:rounded-tr-xl">
                  Ações
                </th>
              )}
            </tr>
          </thead>

          {/* Corpo da Tabela */}
          <tbody className="divide-y divide-borderSubtle text-primary">
            {displayedData.length === 0 ? (
              <tr>
                <td
                  colSpan={
                    columns.length +
                    (hasSelection ? 1 : 0) +
                    (renderActions ? 1 : 0)
                  }
                  className={`p-8 text-center text-secondary font-medium ${
                    !footer ? "rounded-b-xl" : ""
                  }`}
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              <>
                {displayedData.map((item, index) => {
                  const id = getRowId(item, index);
                  const isSelected = hasSelection && selectedIds!.includes(id);
                  const isLastRow =
                    !footer &&
                    !hasMoreToLazyLoad &&
                    index === displayedData.length - 1;

                  return (
                    <tr
                      key={id}
                      onClick={() => {
                        if (hasSelection) {
                          onSelectOne!(id, !isSelected);
                        }
                      }}
                      className={`transition-colors ${
                        hasSelection ? "cursor-pointer" : ""
                      } ${
                        isSelected
                          ? "bg-badge-bg/90"
                          : "hover:bg-subtle/60"
                      }`}
                    >
                      {/* Checkbox */}
                      {hasSelection && (
                        <td
                          className={`p-4 text-center ${
                            isLastRow ? "first:rounded-bl-xl" : ""
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CustomCheckbox
                            checked={isSelected}
                            onChange={(checked) => onSelectOne!(id, checked)}
                          />
                        </td>
                      )}

                      {/* Células de Dados */}
                      {columns.map((col, idx) => {
                        const renderer = col.cell || col.render;
                        const fieldKey = col.accessorKey ?? col.key;
                        const isStatusCol =
                          fieldKey === "status" || col.sortKey === "status";
                        const isFirstCell = !hasSelection && idx === 0;
                        const isLastCell =
                          !renderActions && idx === columns.length - 1;

                        const rawFieldValue =
                          fieldKey &&
                          (item as any)[fieldKey] !== undefined &&
                          (item as any)[fieldKey] !== null
                            ? String((item as any)[fieldKey])
                            : null;

                        const cellNode = renderer ? (
                          renderer(item, index)
                        ) : isStatusCol ? (
                          <StatusBadge item={item} />
                        ) : rawFieldValue ? (
                          <span className="text-primary">{rawFieldValue}</span>
                        ) : (
                          <span className="text-secondary/70">—</span>
                        );

                        return (
                          <td
                            key={idx}
                            className={`p-4 overflow-hidden text-primary ${
                              isLastRow && isFirstCell ? "rounded-bl-xl" : ""
                            } ${
                              isLastRow && isLastCell ? "rounded-br-xl" : ""
                            } ${
                              col.align === "center"
                                ? "text-center"
                                : col.align === "right"
                                  ? "text-right"
                                  : "text-left"
                            } ${col.className || ""}`}
                          >
                            {isStatusCol || col.disableAutoTooltip ? (
                              cellNode
                            ) : (
                              <TableCellContent
                                tooltipText={rawFieldValue}
                                align={col.align}
                              >
                                {cellNode}
                              </TableCellContent>
                            )}
                          </td>
                        );
                      })}

                      {/* Célula de Ações */}
                      {renderActions && (
                        <td
                          className={`p-4 text-right pr-6 whitespace-nowrap overflow-visible ${
                            isLastRow ? "rounded-br-xl" : ""
                          }`}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-end gap-2">
                            {renderActions(item)}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}

                {hasMoreToLazyLoad && (
                  <tr ref={sentinelRef} key="lazy-sentinel-row">
                    <td
                      colSpan={
                        columns.length +
                        (hasSelection ? 1 : 0) +
                        (renderActions ? 1 : 0)
                      }
                      className={`py-3 text-center text-xs text-secondary animate-pulse ${
                        !footer ? "rounded-b-xl" : ""
                      }`}
                    >
                      Carregando mais registros...
                    </td>
                  </tr>
                )}
              </>
            )}
          </tbody>
        </table>
      </div>

      {footer && (
        <div className="border-t border-borderSubtle rounded-b-xl">
          {footer}
        </div>
      )}
    </div>
  );
}