"use client";

import React, { useMemo, useState } from "react";
import {
  FaAngleRight,
  FaAngleDoubleRight,
  FaAngleLeft,
  FaAngleDoubleLeft,
  FaSearch,
  FaCheck,
} from "react-icons/fa";

export interface TransferListItem {
  public_id: string;
  title: string;
  subtitle?: string | null;
  badge?: string | null;
}

interface TransferListProps {
  items: TransferListItem[];
  selectedIds: string[];
  onChange: (nextSelectedIds: string[]) => void;
  leftTitle?: string;
  rightTitle?: string;
  leftEmptyMessage?: string;
  rightEmptyMessage?: string;
  searchPlaceholder?: string;
  accentColor?: "indigo" | "purple" | "emerald";
}

type DragPayload = {
  source: "left" | "right";
  publicId: string;
};

export function TransferList({
  items,
  selectedIds,
  onChange,
  leftTitle = "Disponíveis",
  rightTitle = "Associados ao Grupo",
  leftEmptyMessage = "Nenhum item disponível.",
  rightEmptyMessage = "Nenhum item associado.",
  searchPlaceholder = "Filtrar...",
  accentColor = "indigo",
}: TransferListProps) {
  const [leftSearch, setLeftSearch] = useState("");
  const [rightSearch, setRightSearch] = useState("");
  const [checkedLeft, setCheckedLeft] = useState<string[]>([]);
  const [checkedRight, setCheckedRight] = useState<string[]>([]);

  // Estados de Drag & Drop entre listas
  const [draggedItem, setDraggedItem] = useState<DragPayload | null>(null);
  const [dragOverSide, setDragOverSide] = useState<"left" | "right" | null>(null);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const availableItems = useMemo(
    () => items.filter((item) => !selectedSet.has(item.public_id)),
    [items, selectedSet]
  );

  const associatedItems = useMemo(
    () => items.filter((item) => selectedSet.has(item.public_id)),
    [items, selectedSet]
  );

  const filteredLeft = useMemo(() => {
    const query = leftSearch.trim().toLowerCase();
    if (!query) return availableItems;
    return availableItems.filter(
      (i) =>
        i.title.toLowerCase().includes(query) ||
        i.subtitle?.toLowerCase().includes(query) ||
        i.badge?.toLowerCase().includes(query)
    );
  }, [availableItems, leftSearch]);

  const filteredRight = useMemo(() => {
    const query = rightSearch.trim().toLowerCase();
    if (!query) return associatedItems;
    return associatedItems.filter(
      (i) =>
        i.title.toLowerCase().includes(query) ||
        i.subtitle?.toLowerCase().includes(query) ||
        i.badge?.toLowerCase().includes(query)
    );
  }, [associatedItems, rightSearch]);

  const accentClasses = {
    indigo: {
      badge: "bg-[#5263AC]/15 text-[#5263AC] border-[#5263AC]/25",
      checkedBox: "bg-[#5263AC] border-[#5263AC] text-white",
      rowChecked: "bg-[#5263AC]/10 border-[#5263AC]/40",
      actionBtn: "hover:bg-[#5263AC] hover:text-white hover:border-[#5263AC]",
      dropRing: "border-[#5263AC] ring-2 ring-[#5263AC]/30 bg-[#5263AC]/5",
    },
    purple: {
      badge: "bg-purple-500/15 text-purple-400 border-purple-500/25",
      checkedBox: "bg-purple-500 border-purple-500 text-white",
      rowChecked: "bg-purple-500/10 border-purple-500/40",
      actionBtn: "hover:bg-purple-500 hover:text-white hover:border-purple-500",
      dropRing: "border-purple-500 ring-2 ring-purple-500/30 bg-purple-500/5",
    },
    emerald: {
      badge: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
      checkedBox: "bg-emerald-500 border-emerald-500 text-white",
      rowChecked: "bg-emerald-500/10 border-emerald-500/40",
      actionBtn: "hover:bg-emerald-500 hover:text-white hover:border-emerald-500",
      dropRing: "border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-500/5",
    },
  }[accentColor];

  const toggleLeftCheck = (id: string) => {
    setCheckedLeft((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleRightCheck = (id: string) => {
    setCheckedRight((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleAllLeft = () => {
    const visibleIds = filteredLeft.map((i) => i.public_id);
    const allChecked =
      visibleIds.length > 0 && visibleIds.every((id) => checkedLeft.includes(id));

    if (allChecked) {
      setCheckedLeft((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedLeft((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const toggleAllRight = () => {
    const visibleIds = filteredRight.map((i) => i.public_id);
    const allChecked =
      visibleIds.length > 0 && visibleIds.every((id) => checkedRight.includes(id));

    if (allChecked) {
      setCheckedRight((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setCheckedRight((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  // Ações de transferência
  const moveCheckedRight = () => {
    if (checkedLeft.length === 0) return;
    onChange(Array.from(new Set([...selectedIds, ...checkedLeft])));
    setCheckedLeft([]);
  };

  const moveAllRight = () => {
    const idsToMove = filteredLeft.map((i) => i.public_id);
    if (idsToMove.length === 0) return;
    onChange(Array.from(new Set([...selectedIds, ...idsToMove])));
    setCheckedLeft([]);
  };

  const moveCheckedLeft = () => {
    if (checkedRight.length === 0) return;
    const removeSet = new Set(checkedRight);
    onChange(selectedIds.filter((id) => !removeSet.has(id)));
    setCheckedRight([]);
  };

  const moveAllLeft = () => {
    const idsToRemove = new Set(filteredRight.map((i) => i.public_id));
    if (idsToRemove.size === 0) return;
    onChange(selectedIds.filter((id) => !idsToRemove.has(id)));
    setCheckedRight([]);
  };

  // Transferência direta via duplo clique
  const handleDoubleClickItem = (side: "left" | "right", publicId: string) => {
    if (side === "left") {
      if (!selectedIds.includes(publicId)) {
        onChange([...selectedIds, publicId]);
      }
      setCheckedLeft((prev) => prev.filter((id) => id !== publicId));
    } else {
      onChange(selectedIds.filter((id) => id !== publicId));
      setCheckedRight((prev) => prev.filter((id) => id !== publicId));
    }
  };

  // =========================================================================
  // MANIPULADORES DE DRAG & DROP ENTRE LISTAS
  // =========================================================================

  const clearDragState = () => {
    setDraggedItem(null);
    setDragOverSide(null);
  };

  const handleDragStart = (
    e: React.DragEvent<HTMLDivElement>,
    source: "left" | "right",
    publicId: string
  ) => {
    const payload: DragPayload = { source, publicId };
    setDraggedItem(payload);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/json", JSON.stringify(payload));
  };

  const parsePayload = (e: React.DragEvent): DragPayload | null => {
    if (draggedItem) return draggedItem;
    try {
      const raw = e.dataTransfer.getData("application/json");
      return raw ? (JSON.parse(raw) as DragPayload) : null;
    } catch {
      return null;
    }
  };

  const handleDropOnLeft = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const payload = parsePayload(e);
    if (payload && payload.source === "right") {
      onChange(selectedIds.filter((id) => id !== payload.publicId));
      setCheckedRight((prev) => prev.filter((id) => id !== payload.publicId));
    }
    clearDragState();
  };

  const handleDropOnRight = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    const payload = parsePayload(e);
    if (payload && payload.source === "left") {
      if (!selectedIds.includes(payload.publicId)) {
        onChange([...selectedIds, payload.publicId]);
      }
      setCheckedLeft((prev) => prev.filter((id) => id !== payload.publicId));
    }
    clearDragState();
  };

  const renderColumn = (
    side: "left" | "right",
    title: string,
    list: TransferListItem[],
    totalCount: number,
    checkedIds: string[],
    onToggleItem: (id: string) => void,
    onToggleAll: () => void,
    searchValue: string,
    onSearchChange: (val: string) => void,
    emptyMessage: string
  ) => {
    const allVisibleChecked =
      list.length > 0 && list.every((i) => checkedIds.includes(i.public_id));

    const isDropTargetActive =
      dragOverSide === side &&
      draggedItem !== null &&
      draggedItem.source !== side;

    return (
      <div
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          if (draggedItem && draggedItem.source !== side && dragOverSide !== side) {
            setDragOverSide(side);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setDragOverSide(null);
          }
        }}
        onDrop={side === "left" ? handleDropOnLeft : handleDropOnRight}
        className={`flex flex-col bg-app-surface border rounded-2xl overflow-hidden h-85 transition-all ${
          isDropTargetActive
            ? side === "left"
              ? "border-rose-500 ring-2 ring-rose-500/30 bg-rose-500/5"
              : accentClasses.dropRing
            : "border-app-border"
        }`}
      >
        {/* Header da Coluna */}
        <div className="px-3.5 py-2.5 border-b border-app-border flex items-center justify-between bg-app-card/50">
          <button
            type="button"
            onClick={onToggleAll}
            disabled={list.length === 0}
            className="flex items-center gap-2 text-xs font-bold text-app-text-primary disabled:opacity-40 cursor-pointer"
          >
            <span
              className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                allVisibleChecked
                  ? accentClasses.checkedBox
                  : "border-app-border bg-app-surface"
              }`}
            >
              {allVisibleChecked && <FaCheck className="w-2.5 h-2.5" />}
            </span>
            <span>{title}</span>
          </button>

          <span className="text-[11px] font-mono font-semibold text-app-text-secondary">
            {checkedIds.length > 0 ? `${checkedIds.length}/` : ""}
            {totalCount}
          </span>
        </div>

        {/* Busca */}
        <div className="p-2 border-b border-app-border">
          <div className="relative">
            <FaSearch className="w-3 h-3 text-app-text-secondary absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-app-card border border-app-border text-xs text-app-text-primary placeholder:text-app-text-secondary focus:outline-none focus:border-[#5263AC]"
            />
          </div>
        </div>

        {/* Lista de Itens (sem checkbox lateral) */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
          {list.length === 0 ? (
            <div className="h-full flex items-center justify-center text-center px-4 text-xs text-app-text-secondary">
              {draggedItem && draggedItem.source !== side
                ? side === "left"
                  ? "Solte aqui para remover da lista."
                  : "Solte aqui para associar ao grupo."
                : emptyMessage}
            </div>
          ) : (
            list.map((item) => {
              const isChecked = checkedIds.includes(item.public_id);
              const isDragging =
                draggedItem?.source === side &&
                draggedItem.publicId === item.public_id;

              return (
                <div
                  key={item.public_id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, side, item.public_id)}
                  onDragEnd={clearDragState}
                  onClick={() => onToggleItem(item.public_id)}
                  onDoubleClick={() => handleDoubleClickItem(side, item.public_id)}
                  title="Duplo clique para mover de lista"
                  className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl border transition-all cursor-grab active:cursor-grabbing select-none ${
                    isDragging
                      ? "opacity-50 border-dashed border-app-border"
                      : isChecked
                        ? accentClasses.rowChecked
                        : "bg-app-card border-app-border/70 hover:border-app-border"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-app-text-primary truncate">
                      {item.title}
                    </p>
                    {item.subtitle && (
                      <p className="text-[10px] font-mono text-app-text-secondary truncate">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  {item.badge && (
                    <span
                      className={`shrink-0 font-mono text-[10px] font-bold px-2 py-0.5 rounded border ${accentClasses.badge}`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-center">
      {/* Coluna Esquerda: Disponíveis */}
      {renderColumn(
        "left",
        leftTitle,
        filteredLeft,
        availableItems.length,
        checkedLeft,
        toggleLeftCheck,
        toggleAllLeft,
        leftSearch,
        setLeftSearch,
        leftEmptyMessage
      )}

      {/* Botões Centrais de Transferência */}
      <div className="flex md:flex-col items-center justify-center gap-2 py-1">
        <button
          type="button"
          onClick={moveAllRight}
          disabled={filteredLeft.length === 0}
          title="Mover todos para associados"
          className={`p-2.5 rounded-xl bg-app-surface border border-app-border text-app-text-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${accentClasses.actionBtn}`}
        >
          <FaAngleDoubleRight className="w-3.5 h-3.5 rotate-90 md:rotate-0" />
        </button>

        <button
          type="button"
          onClick={moveCheckedRight}
          disabled={checkedLeft.length === 0}
          title="Mover selecionados para associados"
          className={`p-2.5 rounded-xl bg-app-surface border border-app-border text-app-text-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${accentClasses.actionBtn}`}
        >
          <FaAngleRight className="w-3.5 h-3.5 rotate-90 md:rotate-0" />
        </button>

        <button
          type="button"
          onClick={moveCheckedLeft}
          disabled={checkedRight.length === 0}
          title="Remover selecionados"
          className={`p-2.5 rounded-xl bg-app-surface border border-app-border text-app-text-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${accentClasses.actionBtn}`}
        >
          <FaAngleLeft className="w-3.5 h-3.5 rotate-90 md:rotate-0" />
        </button>

        <button
          type="button"
          onClick={moveAllLeft}
          disabled={filteredRight.length === 0}
          title="Remover todos"
          className={`p-2.5 rounded-xl bg-app-surface border border-app-border text-app-text-secondary transition-colors disabled:opacity-30 disabled:pointer-events-none cursor-pointer ${accentClasses.actionBtn}`}
        >
          <FaAngleDoubleLeft className="w-3.5 h-3.5 rotate-90 md:rotate-0" />
        </button>
      </div>

      {/* Coluna Direita: Associados */}
      {renderColumn(
        "right",
        rightTitle,
        filteredRight,
        associatedItems.length,
        checkedRight,
        toggleRightCheck,
        toggleAllRight,
        rightSearch,
        setRightSearch,
        rightEmptyMessage
      )}
    </div>
  );
}