"use client";

import React, { useMemo } from "react";
import {
  LuKeyRound,
  LuEye,
  LuPencil,
  LuTrash2,
  LuQrCode,
  LuPrinter,
} from "react-icons/lu";
import {
  DataTable,
  DataTableColumn,
  Pagination,
  SortClickOptions,
} from "@/components";
import {
  CollaboratorRowItem,
  CollaboratorSortField,
  SortDirection,
} from "@/hooks/useCollaborators";
import { formatCpf, formatDateTime } from "@/utils/format";

export interface CollaboratorsTableProps {
  collaborators: CollaboratorRowItem[];
  isLoading: boolean;
  submitting?: boolean;
  selectedIds: string[];
  onSelectAll: (checked: boolean) => void;
  onSelectOne: (id: string, checked: boolean) => void;
  sortField: CollaboratorSortField;
  sortDirection: SortDirection;
  onSort: (field: CollaboratorSortField) => void;
  onOpenQr?: (collab: CollaboratorRowItem) => void;
  onPrintLabel?: (collab: CollaboratorRowItem) => void;
  onViewDetails: (collab: CollaboratorRowItem) => void;
  onOpenEditModal: (collab: CollaboratorRowItem) => void;
  onDeleteCollaborator: (collab: CollaboratorRowItem) => void;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (page: number) => void;
  onItemsPerPageChange: (itemsPerPage: number) => void;
  emptyMessage?: string;
}

export function CollaboratorsTable({
  collaborators,
  isLoading,
  submitting = false,
  selectedIds,
  onSelectAll,
  onSelectOne,
  sortField,
  sortDirection,
  onSort,
  onOpenQr,
  onPrintLabel,
  onViewDetails,
  onOpenEditModal,
  onDeleteCollaborator,
  currentPage,
  totalPages,
  totalItems,
  itemsPerPage,
  onPageChange,
  onItemsPerPageChange,
  emptyMessage = "Nenhum colaborador encontrado. Ajuste os filtros ou clique em Novo Colaborador.",
}: CollaboratorsTableProps) {
  const columns = useMemo<DataTableColumn<CollaboratorRowItem>[]>(
    () => [
      {
        header: "Matrícula",
        accessorKey: "registrationNumber",
        sortable: true,
        width: "w-32 whitespace-nowrap",
        disableAutoTooltip: true,
        cell: (collab) => (
          <span className="px-2.5 py-1 rounded-md bg-subtle border border-borderSubtle text-primary font-mono text-xs font-semibold whitespace-nowrap">
            {collab.registrationNumber}
          </span>
        ),
      },
      {
        header: "Colaborador",
        accessorKey: "name",
        sortable: true,
        cell: (collab) => (
          <div className="max-w-[240px] min-w-0">
            <p className="font-semibold text-primary truncate">{collab.name}</p>
            {collab.email && (
              <p className="text-xs text-secondary truncate">{collab.email}</p>
            )}
          </div>
        ),
      },
      {
        header: "Setor / Cargo",
        accessorKey: "departmentName",
        sortable: true,
        cell: (collab) => (
          <div className="max-w-[200px] min-w-0">
            <p className="text-primary font-medium truncate">
              {collab.departmentName || "—"}
            </p>
            {collab.jobTitle && (
              <p className="text-xs text-secondary truncate">
                {collab.jobTitle}
              </p>
            )}
          </div>
        ),
      },
      {
        header: "Perfil",
        accessorKey: "userType",
        sortable: true,
        width: "w-32 whitespace-nowrap",
        disableAutoTooltip: true,
        cell: (collab) =>
          collab.userType === "system_user" ? (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-badge-bg text-badge-text border border-brand/30 whitespace-nowrap">
              {collab.role === "admin" ? "Admin" : "Operador"}
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-subtle text-secondary border border-borderSubtle whitespace-nowrap">
              Solicitante
            </span>
          ),
      },
      {
        header: "CPF / Contato",
        accessorKey: "documentNumber",
        width: "w-44 whitespace-nowrap",
        disableAutoTooltip: true,
        cell: (collab) => {
          const formattedCpf = formatCpf(collab.documentNumber);
          return (
            <div className="whitespace-nowrap">
              {formattedCpf && (
                <p className="font-mono text-xs text-primary">{formattedCpf}</p>
              )}
              <p className="text-xs text-secondary">
                {collab.phone || (!formattedCpf ? "—" : "")}
              </p>
            </div>
          );
        },
      },
      {
        header: "Status / Chaves",
        accessorKey: "activeKeys",
        sortKey: "activeKeysCount",
        sortable: true,
        width: "w-44 whitespace-nowrap",
        disableAutoTooltip: true,
        cell: (collab) =>
          collab.activeKeys.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {collab.activeKeys.map((k) => (
                <span
                  key={k.identifierCode}
                  title={
                    k.roomName
                      ? `${k.identifierCode} — ${k.roomName}${
                          k.checkoutTime
                            ? ` (${formatDateTime(k.checkoutTime)})`
                            : ""
                        }`
                      : k.identifierCode
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap"
                >
                  <LuKeyRound className="w-3 h-3" />
                  {k.identifierCode}
                </span>
              ))}
            </div>
          ) : (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap">
              Disponível
            </span>
          ),
      },
    ],
    []
  );

  const handleTableSort = (field: string, _options?: SortClickOptions) => {
    onSort(field as CollaboratorSortField);
  };

  return (
    <DataTable<CollaboratorRowItem>
      columns={columns}
      data={collaborators}
      keyExtractor={(item) => item.id}
      isLoading={isLoading}
      selectedIds={selectedIds}
      onSelectAll={onSelectAll}
      onSelectOne={onSelectOne}
      sortField={sortField}
      sortDirection={sortDirection}
      onSort={handleTableSort}
      tableFixed={false}
      emptyMessage={emptyMessage}
      renderActions={(collab) => (
        <>
          {onOpenQr && (
            <button
              type="button"
              onClick={() => onOpenQr(collab)}
              title="Ver QR Code do colaborador"
              className="p-1.5 text-secondary hover:text-brand hover:bg-badge-bg rounded-lg transition-colors cursor-pointer"
            >
              <LuQrCode className="w-4 h-4" />
            </button>
          )}

          {onPrintLabel && (
            <button
              type="button"
              onClick={() => onPrintLabel(collab)}
              title="Imprimir etiqueta do colaborador"
              className="p-1.5 text-secondary hover:text-brand hover:bg-badge-bg rounded-lg transition-colors cursor-pointer"
            >
              <LuPrinter className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => onViewDetails(collab)}
            title="Detalhes do colaborador"
            className="p-1.5 text-secondary hover:text-brand hover:bg-badge-bg rounded-lg transition-colors cursor-pointer"
          >
            <LuEye className="w-4 h-4" />
          </button>

          {collab.publicId && (
            <>
              <button
                type="button"
                onClick={() => onOpenEditModal(collab)}
                title="Editar colaborador"
                className="p-1.5 text-secondary hover:text-primary hover:bg-subtle rounded-lg transition-colors cursor-pointer"
              >
                <LuPencil className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => onDeleteCollaborator(collab)}
                title="Excluir colaborador"
                className="p-1.5 text-secondary hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 disabled:opacity-40 rounded-lg transition-colors cursor-pointer"
              >
                <LuTrash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </>
      )}
      footer={
        <Pagination
          currentPage={currentPage}
          totalPages={Math.max(1, totalPages)}
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          onPageChange={onPageChange}
          onItemsPerPageChange={onItemsPerPageChange}
          allowAllOption={false}
        />
      }
    />
  );
}