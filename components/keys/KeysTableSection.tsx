"use client";

import React, { useMemo } from "react";
import { DataTable, DataTableColumn, Pagination } from "@/components";
import { KeyItem } from "@/types/key";
import { SortDirection } from "@/types/shared";

interface KeysTableSectionProps {
  keys: KeyItem[];
  isLoading?: boolean;
  selectedPublicIds: string[];
  onSelectAll: (checked: boolean) => void;
  onSelectOne: (publicId: string, checked: boolean) => void;
  onClearSelection: () => void;
  onDeleteSelected: () => void;
  onSelectKeyRow: (keyItem: KeyItem) => void;
  onEditKey: (keyItem: KeyItem) => void;
  onOpenQr: (keyItem: KeyItem) => void;
  sortField: string;
  sortDirection: SortDirection;
  onSort: (field: string) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (size: number) => void;
}

const KEY_STATUS_LABELS: Record<string, { label: string; className: string }> = {
  available: {
    label: "Disponível",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  },
  checked_out: {
    label: "Em uso",
    className: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  },
  overdue: {
    label: "Atrasada",
    className: "bg-rose-500/15 text-rose-400 border-rose-500/30",
  },
  maintenance: {
    label: "Manutenção",
    className: "bg-slate-500/15 text-slate-300 border-slate-500/30",
  },
};

export function KeysTableSection({
  keys,
  isLoading = false,
  selectedPublicIds,
  onSelectAll,
  onSelectOne,
  onClearSelection,
  onDeleteSelected,
  onSelectKeyRow,
  onEditKey,
  onOpenQr,
  sortField,
  sortDirection,
  onSort,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
}: KeysTableSectionProps) {
  const columns = useMemo<DataTableColumn<KeyItem>[]>(
    () => [
      {
        header: "Código",
        accessorKey: "identifier_code",
        sortable: true,
        width: "w-32",
        cell: (item) => (
          <span className="px-2.5 py-0.5 rounded-md bg-app-surface text-app-text-primary text-xs font-bold border border-app-border">
            {item.identifier_code}
          </span>
        ),
      },
      {
        header: "Nº Chave",
        accessorKey: "key_number",
        sortable: true,
        width: "w-28",
        cell: (item) => item.key_number || "-",
      },
      {
        header: "Sala / Ambiente",
        accessorKey: "room_name",
        sortable: true,
      },
      {
        header: "Localização",
        accessorKey: "block_name",
        sortable: true,
        cell: (item) => {
          const parts = [
            item.block_name,
            item.floor_name,
            item.department_name,
          ].filter(Boolean);
          return parts.length > 0 ? parts.join(" · ") : "-";
        },
      },
      {
        header: "Responsável Atual",
        accessorKey: "active_movement",
        cell: (item) => {
          if (!item.active_movement) return "-";
          return `${item.active_movement.requester_name} (${item.active_movement.requester_registration_number})`;
        },
      },
      {
        header: "Status",
        accessorKey: "status_name",
        sortKey: "status",
        sortable: true,
        align: "center",
        width: "w-36",
        disableAutoTooltip: true,
        cell: (item) => {
          const statusKey = String(item.status_name || "").toLowerCase();
          const badge = KEY_STATUS_LABELS[statusKey] || {
            label: item.status_name || "Indefinido",
            className:
              "bg-app-surface text-app-text-secondary border-app-border",
          };

          return (
            <span
              className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.className}`}
            >
              {badge.label}
            </span>
          );
        },
      },
    ],
    []
  );

  const safeCurrentPage =
    typeof currentPage === "number" && Number.isFinite(currentPage) && currentPage > 0
      ? Math.floor(currentPage)
      : 1;

  const safeTotalPages = Math.max(1, Number(totalPages) || 1);
  const safeTotalItems = Math.max(0, Number(totalItems) || 0);
  const safeItemsPerPage = Math.max(1, Number(itemsPerPage) || 20);

  return (
    <div className="space-y-3">
      {selectedPublicIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-app-surface border border-app-border">
          <span className="text-sm font-medium text-app-text-primary">
            {selectedPublicIds.length}{" "}
            {selectedPublicIds.length === 1
              ? "chave selecionada"
              : "chaves selecionadas"}
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClearSelection}
              className="px-3 py-1.5 rounded-lg bg-app-card hover:bg-app-surface border border-app-border text-xs font-semibold text-app-text-secondary hover:text-app-text-primary transition cursor-pointer"
            >
              Limpar seleção
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-xs font-semibold text-rose-400 transition cursor-pointer"
            >
              Excluir selecionadas
            </button>
          </div>
        </div>
      )}

      <DataTable<KeyItem>
        columns={columns}
        data={keys}
        keyExtractor={(item) => item.public_id}
        isLoading={isLoading}
        selectedIds={selectedPublicIds}
        onSelectAll={onSelectAll}
        onSelectOne={onSelectOne}
        sortField={sortField}
        sortDirection={sortDirection}
        onSort={onSort}
        emptyMessage="Nenhuma chave encontrada com os filtros atuais."
        renderActions={(item) => (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => onOpenQr(item)}
              className="px-2.5 py-1.5 rounded-lg bg-app-surface hover:bg-app-card border border-app-border text-xs font-semibold text-app-text-primary transition cursor-pointer"
            >
              QR Code
            </button>
            <button
              type="button"
              onClick={() => onEditKey(item)}
              className="px-2.5 py-1.5 rounded-lg bg-app-surface hover:bg-app-card border border-app-border text-xs font-semibold text-app-text-primary transition cursor-pointer"
            >
              Editar
            </button>
            <button
              type="button"
              onClick={() => onSelectKeyRow(item)}
              className="px-3 py-1.5 rounded-lg bg-app-surface hover:bg-app-card border border-app-border text-xs font-semibold text-app-text-primary transition cursor-pointer"
            >
              {item.status_name === "available" ? "Retirar" : "Devolver"}
            </button>
          </div>
        )}
      />

      <Pagination
        currentPage={safeCurrentPage}
        totalPages={safeTotalPages}
        totalItems={safeTotalItems}
        itemsPerPage={safeItemsPerPage}
        onPageChange={onPageChange}
        onItemsPerPageChange={onItemsPerPageChange}
      />
    </div>
  );
}