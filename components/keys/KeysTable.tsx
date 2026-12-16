"use client";

import React, { useMemo } from "react";
import {
  LuCircleCheck,
  LuClock,
  LuTriangleAlert,
  LuCopy,
  LuBuilding2,
  LuLayers,
  LuTag,
  LuQrCode,
  LuPencil,
  LuTrash2,
  LuUserCheck,
} from "react-icons/lu";
import { DataTable, DataTableColumn, Pagination } from "@/components";
import { SortDirection } from "@/types/shared";
import { KeyItem } from "@/types/key";
import { CommonStatusOption } from "@/types/common";

function getStatusIcon(code?: string | null) {
  const normalized = (code || "").trim().toUpperCase();

  if (normalized === "AVAILABLE" || normalized === "DISPONIVEL") {
    return <LuCircleCheck className="w-3.5 h-3.5 shrink-0" />;
  }

  if (
    normalized === "IN_USE" ||
    normalized === "CHECKED_OUT" ||
    normalized === "EM_USO" ||
    normalized === "OVERDUE" ||
    normalized === "EM_ATRASO"
  ) {
    return <LuClock className="w-3.5 h-3.5 shrink-0" />;
  }

  return <LuTriangleAlert className="w-3.5 h-3.5 shrink-0" />;
}

function resolveStatusAppearance(
  item: KeyItem,
  commonStatuses: CommonStatusOption[] = []
) {
  const matchedCommon = commonStatuses.find(
    (s) =>
      (item.status_public_id && s.public_id === item.status_public_id) ||
      (item.status_code &&
        s.code &&
        s.code.trim().toUpperCase() === item.status_code.trim().toUpperCase())
  );

  const code = (
    item.status_code ||
    matchedCommon?.code ||
    "AVAILABLE"
  )
    .trim()
    .toUpperCase();

  const label =
    item.status_name?.trim() ||
    matchedCommon?.name?.trim() ||
    "Disponível";

  const rawColor = (
    item.status_color ||
    matchedCommon?.color ||
    "#10B981"
  ).trim();

  const validHex = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(
    rawColor
  )
    ? rawColor
    : "#10B981";

  return {
    label,
    icon: getStatusIcon(code),
    inlineStyle: {
      color: validHex,
      backgroundColor: `${validHex}1A`,
      borderColor: `${validHex}4D`,
    } as React.CSSProperties,
  };
}

export interface KeysTableProps {
  keys: KeyItem[];
  statuses?: CommonStatusOption[];
  isLoading: boolean;
  submitting?: boolean;
  selectedIds: string[];
  onSelectAll: (checked: boolean) => void;
  onSelectOne: (publicId: string, checked: boolean) => void;
  sortField: string;
  sortDirection: SortDirection;
  onSort: (field: string) => void;
  onOpenQrModal: (item: KeyItem) => void;
  onOpenEditModal: (item: KeyItem) => void;
  onDeleteKey: (item: KeyItem) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (itemsPerPage: number) => void;
  isAllSelected?: boolean;
  emptyMessage?: string;
}

export function KeysTable({
  keys,
  statuses = [],
  isLoading,
  submitting = false,
  selectedIds,
  onSelectAll,
  onSelectOne,
  sortField,
  sortDirection,
  onSort,
  onOpenQrModal,
  onOpenEditModal,
  onDeleteKey,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  isAllSelected = false,
  emptyMessage = "Nenhuma chave encontrada.",
}: KeysTableProps) {
  const columns = useMemo<DataTableColumn<KeyItem>[]>(
    () => [
      {
        header: "Código / Claviculário",
        accessorKey: "identifier_code",
        sortable: true,
        width: "w-44",
        cell: (item) => (
          <div>
            <div className="font-mono font-bold text-primary tracking-wide">
              {item.identifier_code}
            </div>
            {item.key_number && (
              <span className="inline-flex items-center gap-1 text-xs text-secondary mt-0.5">
                <LuTag className="w-3 h-3 shrink-0" /> Chave nº {item.key_number}
              </span>
            )}
          </div>
        ),
      },
      {
        header: "Sala / Referência",
        accessorKey: "room_name",
        sortable: true,
        cell: (item) => (
          <div>
            <div className="font-semibold text-primary">
              {item.room_name}
            </div>
            {item.active_movement && (
              <div className="inline-flex items-center gap-1 text-xs text-amber-500 mt-0.5">
                <LuUserCheck className="w-3 h-3 shrink-0" />
                Com {item.active_movement.requester_name} (Mat.{" "}
                {item.active_movement.requester_registration_number})
              </div>
            )}
            {!item.active_movement && item.notes && (
              <p className="text-xs text-secondary mt-0.5 line-clamp-1">
                {item.notes}
              </p>
            )}
          </div>
        ),
      },
      {
        header: "Localização",
        accessorKey: "block_name",
        sortable: true,
        width: "w-44",
        cell: (item) => (
          <div>
            <div className="flex items-center gap-1.5 text-primary text-xs font-medium">
              <LuBuilding2 className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span>{item.block_name || "—"}</span>
            </div>
            <div className="flex items-center gap-1.5 text-secondary text-xs mt-0.5">
              <LuLayers className="w-3.5 h-3.5 text-secondary shrink-0" />
              <span>{item.floor_name || "Geral / Único"}</span>
            </div>
          </div>
        ),
      },
      {
        header: "Setor / Subsetor",
        accessorKey: "department_name",
        sortable: true,
        width: "w-48",
        cell: (item) => (
          <div>
            <div className="text-xs font-medium text-primary/90">
              {item.department_name || "—"}
            </div>
            {item.subdepartment_name && (
              <div className="text-xs text-secondary mt-0.5">
                {item.subdepartment_name}
              </div>
            )}
          </div>
        ),
      },
      {
        header: "Cópia",
        accessorKey: "has_copy",
        align: "center",
        width: "w-24",
        disableAutoTooltip: true,
        cell: (item) =>
          item.has_copy ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-badge-bg text-badge-text border border-brand/30">
              <LuCopy className="w-3 h-3" /> Sim
            </span>
          ) : (
            <span className="text-xs text-secondary">Não</span>
          ),
      },
      {
        header: "Status",
        accessorKey: "status_name",
        sortKey: "status",
        sortable: true,
        width: "w-44",
        disableAutoTooltip: true,
        cell: (item) => {
          const appearance = resolveStatusAppearance(item, statuses);

          return (
            <span
              style={appearance.inlineStyle}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border"
            >
              {appearance.icon}
              {appearance.label}
            </span>
          );
        },
      },
    ],
    [statuses]
  );

  return (
    <DataTable<KeyItem>
      columns={columns}
      data={keys}
      keyExtractor={(item) => item.public_id}
      isLoading={isLoading}
      selectedIds={selectedIds}
      onSelectAll={onSelectAll}
      onSelectOne={onSelectOne}
      sortField={sortField}
      sortDirection={sortDirection}
      onSort={onSort}
      tableFixed={false}
      emptyMessage={emptyMessage}
      renderActions={(item) => (
        <div className="inline-flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={() => onOpenQrModal(item)}
            title="Visualizar / Imprimir Etiqueta QR Code"
            className="p-1.5 text-secondary hover:text-badge-text hover:bg-badge-bg rounded-lg transition-colors cursor-pointer"
          >
            <LuQrCode className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onOpenEditModal(item)}
            title="Editar chave"
            className="p-1.5 text-secondary hover:text-primary hover:bg-subtle rounded-lg transition-colors cursor-pointer"
          >
            <LuPencil className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onDeleteKey(item)}
            disabled={submitting}
            title="Remover chave"
            className="p-1.5 text-secondary hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
          >
            <LuTrash2 className="w-4 h-4" />
          </button>
        </div>
      )}
      footer={
        <Pagination
          currentPage={currentPage}
          totalPages={Math.max(1, totalPages)}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={onPageChange}
          onItemsPerPageChange={onItemsPerPageChange}
          allowAllOption
          isAllSelected={isAllSelected}
        />
      }
    />
  );
}
