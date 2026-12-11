"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LuClock, LuSearch, LuX } from "react-icons/lu";
import { Input, Pagination, ALL_ITEMS_PER_PAGE_VALUE } from "@/components";
import { KeyMovementItem } from "@/types/keyMovement";

export type HistoryStatusFilter = "ALL" | "OPEN" | "RETURNED";

export interface MovementHistoryCardProps {
  movements: KeyMovementItem[];
}

const HISTORY_TABS: { id: HistoryStatusFilter; label: string }[] = [
  { id: "ALL", label: "Todas" },
  { id: "OPEN", label: "Em aberto" },
  { id: "RETURNED", label: "Devolvidas" },
];

function formatMovementDateTime(value?: string | null): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value;
  return parsed.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function MovementHistoryCard({ movements }: MovementHistoryCardProps) {
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<HistoryStatusFilter>("ALL");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);

  const filteredMovements = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();

    return movements.filter((mov) => {
      const isReturned = Boolean(mov.checkin_time);
      if (statusFilter === "OPEN" && isReturned) return false;
      if (statusFilter === "RETURNED" && !isReturned) return false;

      if (!query) return true;

      const haystack = [
        mov.key?.identifier_code,
        mov.key?.room_name,
        mov.key?.block_name,
        mov.key?.floor_name,
        mov.requester_user?.name,
        mov.requester_user?.registration_number,
        mov.return_user?.name,
        mov.return_user?.registration_number,
        mov.operator_user?.name,
        mov.notes,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [movements, searchTerm, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, itemsPerPage]);

  const totalItems = filteredMovements.length;
  const showAll = itemsPerPage === ALL_ITEMS_PER_PAGE_VALUE || itemsPerPage <= 0;
  const effectivePageSize = showAll ? Math.max(1, totalItems) : itemsPerPage;
  const totalPages = Math.max(1, Math.ceil(totalItems / effectivePageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedMovements = useMemo(() => {
    if (showAll) return filteredMovements;
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return filteredMovements.slice(start, start + itemsPerPage);
  }, [filteredMovements, showAll, safeCurrentPage, itemsPerPage]);

  return (
    <section className="w-full bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <LuClock className="w-4 h-4 text-brand" />
          <h3 className="text-base font-bold text-primary">
            Histórico de Movimentações
          </h3>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-subtle text-secondary border border-borderSubtle">
            {totalItems}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Busca rápida no histórico */}
          <div className="relative flex-1 sm:w-80">
            <LuSearch className="w-3.5 h-3.5 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <Input
              type="text"
              hasIcon
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por chave, sala, solicitante, matrícula ou obs..."
              className="pr-8"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                title="Limpar busca"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-secondary hover:text-primary cursor-pointer"
              >
                <LuX className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtro por status */}
          <div className="flex items-center gap-1 bg-subtle p-1 rounded-xl border border-borderSubtle text-xs">
            {HISTORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer ${
                  statusFilter === tab.id
                    ? "bg-brand text-white"
                    : "text-secondary hover:text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {paginatedMovements.length === 0 ? (
        <div className="py-8 text-center text-xs text-secondary bg-subtle/50 rounded-xl border border-borderSubtle">
          Nenhuma movimentação encontrada para os filtros informados.
        </div>
      ) : (
        <div className="space-y-2">
          {paginatedMovements.map((mov) => {
            const isReturned = Boolean(mov.checkin_time);
            const movColor =
              mov.status_color || (isReturned ? "#059669" : "#F59E0B");

            return (
              <div
                key={mov.public_id}
                className="p-3 rounded-xl bg-subtle border border-borderSubtle flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="font-bold text-primary truncate">
                    <span className="font-mono text-brand">
                      {mov.key?.identifier_code}
                    </span>{" "}
                    — {mov.key?.room_name}
                  </p>
                  <p className="text-secondary truncate">
                    Solicitante: {mov.requester_user?.name} (Mat.{" "}
                    {mov.requester_user?.registration_number})
                    {mov.return_user?.name &&
                    mov.return_user.name !== mov.requester_user?.name
                      ? ` · Devolvido por: ${mov.return_user.name}`
                      : ""}
                    {mov.notes ? ` · Obs.: ${mov.notes}` : ""}
                  </p>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                  <div className="text-left sm:text-right text-[11px] text-secondary">
                    <p>Retirada: {formatMovementDateTime(mov.checkout_time)}</p>
                    {mov.checkin_time && (
                      <p>Devolução: {formatMovementDateTime(mov.checkin_time)}</p>
                    )}
                  </div>

                  <span
                    style={{
                      backgroundColor: `${movColor}26`,
                      color: movColor,
                    }}
                    className="px-2.5 py-1 rounded-full font-semibold shrink-0"
                  >
                    {mov.status_name || (isReturned ? "Devolvida" : "Em aberto")}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalItems > 0 && (
        <div className="pt-2 border-t border-borderSubtle">
          <Pagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            totalItems={totalItems}
            itemsPerPage={itemsPerPage}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={setItemsPerPage}
          />
        </div>
      )}
    </section>
  );
}