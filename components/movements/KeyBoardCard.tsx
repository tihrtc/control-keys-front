"use client";

import React from "react";
import { LuSearch } from "react-icons/lu";
import { Input } from "@/components";
import { KeyStatusFilter, isAnyKeyCheckedOut } from "@/hooks/useKeyMovements";
import { BoardKeyItem } from "@/types/keyMovement";
import { KeyItem } from "@/types/key";

export interface KeyBoardCardProps {
  availableCount: number;
  checkedOutCount: number;
  filteredKeys: (BoardKeyItem | KeyItem)[];
  selectedKeyCodes: string[];
  searchQuery: string;
  statusFilter: KeyStatusFilter;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (status: KeyStatusFilter) => void;
  onSelectKeyCard: (keyItem: BoardKeyItem | KeyItem) => void;
}

const STATUS_TABS: { id: KeyStatusFilter; label: string }[] = [
  { id: "ALL", label: "Todas" },
  { id: "available", label: "Disponíveis" },
  { id: "checked_out", label: "Em Uso" },
];

export function KeyBoardCard({
  availableCount,
  checkedOutCount,
  filteredKeys,
  selectedKeyCodes,
  searchQuery,
  statusFilter,
  onSearchChange,
  onStatusFilterChange,
  onSelectKeyCard,
}: KeyBoardCardProps) {
  return (
    <section className="lg:col-span-7 lg:h-[710px] flex flex-col bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 shrink-0">
        <div>
          <h3 className="text-base font-bold text-primary">Quadro de Chaves</h3>
          <p className="text-xs text-secondary">
            {availableCount} disponíveis · {checkedOutCount} em uso (clique para
            adicionar/remover da seleção)
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-subtle p-1 rounded-xl border border-borderSubtle text-xs">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onStatusFilterChange(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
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

      <div className="relative shrink-0">
        <LuSearch className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <Input
          type="text"
          hasIcon
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Filtrar quadro por código, sala, bloco ou solicitante..."
        />
      </div>

      <div className="relative flex-1 min-h-[380px]">
        <div className="lg:absolute lg:inset-0 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 auto-rows-max gap-2.5 overflow-y-auto pr-1">
          {filteredKeys.slice(0, 90).map((keyItem) => {
            const isOut = isAnyKeyCheckedOut(keyItem);
            const isSelected = selectedKeyCodes.includes(
              keyItem.identifier_code
            );
            const statusColor =
              (keyItem as { status_color?: string | null }).status_color ||
              (isOut ? "#F59E0B" : "#10B981");

            return (
              <button
                key={keyItem.public_id}
                type="button"
                onClick={() => onSelectKeyCard(keyItem)}
                style={
                  !isSelected && isOut
                    ? {
                        backgroundColor: `${statusColor}14`,
                        borderColor: `${statusColor}4D`,
                      }
                    : undefined
                }
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  isSelected
                    ? "bg-badge-bg border-brand ring-2 ring-brand/25"
                    : isOut
                    ? "hover:border-amber-500"
                    : "bg-subtle border-borderSubtle hover:border-brand/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-primary">
                    {keyItem.identifier_code}
                  </span>
                  <span
                    style={{
                      backgroundColor: `${statusColor}26`,
                      color: statusColor,
                    }}
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  >
                    {keyItem.status_name || (isOut ? "Em uso" : "Livre")}
                  </span>
                </div>
                <p className="text-xs font-medium text-primary truncate mt-1">
                  {keyItem.room_name}
                </p>
                {isOut && keyItem.active_movement?.requester_name && (
                  <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300 truncate mt-1">
                    Com: {keyItem.active_movement.requester_name}
                    {keyItem.active_movement.requester_registration_number
                      ? ` (${keyItem.active_movement.requester_registration_number})`
                      : ""}
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}