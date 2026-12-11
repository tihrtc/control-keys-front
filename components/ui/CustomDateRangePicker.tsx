"use client";

import React, { useState, useRef, useEffect } from "react";
import { LuCalendar, LuChevronDown, LuX } from "react-icons/lu";
import { CustomDatePicker } from "@/components/ui/CustomDatePicker";

interface DateRangeValue {
  startDate: string; // Formato YYYY-MM-DD
  endDate: string;   // Formato YYYY-MM-DD
}

interface CustomDateRangePickerProps {
  label?: string;
  value: DateRangeValue;
  onChange: (range: DateRangeValue) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

export function CustomDateRangePicker({
  label,
  value,
  onChange,
  placeholder = "Selecione o período...",
  disabled = false,
  className = "",
}: CustomDateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [tempRange, setTempRange] = useState<DateRangeValue>(value);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sincroniza estado interno caso o valor do pai mude
  useEffect(() => {
    setTempRange(value);
  }, [value]);

  // Fecha o popover ao clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Formata datas ISO (YYYY-MM-DD) para exibição BR (DD/MM/YYYY)
  const formatDateBR = (isoDate: string): string => {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-");
    if (!y || !m || !d) return isoDate;
    return `${d}/${m}/${y}`;
  };

  // Formata a string exibida no botão principal
  const getDisplayText = (): string => {
    if (value.startDate && value.endDate) {
      return `${formatDateBR(value.startDate)} até ${formatDateBR(value.endDate)}`;
    }
    if (value.startDate) {
      return `A partir de ${formatDateBR(value.startDate)}`;
    }
    if (value.endDate) {
      return `Até ${formatDateBR(value.endDate)}`;
    }
    return placeholder;
  };

  const handleApply = () => {
    onChange(tempRange);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    const emptyRange = { startDate: "", endDate: "" };
    setTempRange(emptyRange);
    onChange(emptyRange);
    setIsOpen(false);
  };

  // Atalhos Rápidos de Seleção
  const applyPreset = (daysAgo: number) => {
    const today = new Date();
    const end = today.toISOString().split("T")[0];

    const startObj = new Date();
    startObj.setDate(today.getDate() - daysAgo);
    const start = startObj.toISOString().split("T")[0];

    const newRange = { startDate: start, endDate: end };
    setTempRange(newRange);
    onChange(newRange);
    setIsOpen(false);
  };

  const applyThisMonth = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");

    const start = `${year}-${month}-01`;
    const end = today.toISOString().split("T")[0];

    const newRange = { startDate: start, endDate: end };
    setTempRange(newRange);
    onChange(newRange);
    setIsOpen(false);
  };

  const hasValue = Boolean(value.startDate || value.endDate);

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-app-text-secondary mb-1">
          {label}
        </label>
      )}

      {/* Botão Trigger / Input Visual */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between px-3 py-2 text-sm bg-app-surface border text-app-text-primary rounded-lg transition-all focus:outline-none cursor-pointer ${
          disabled
            ? "opacity-50 cursor-not-allowed border-app-border"
            : isOpen
            ? "border-brand-blue ring-1 ring-brand-blue"
            : "border-app-border hover:border-brand-blue/50"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <LuCalendar className="w-4 h-4 text-app-text-secondary shrink-0" />
          <span
            className={`truncate ${
              hasValue ? "font-medium text-app-text-primary" : "text-app-text-secondary/70"
            }`}
          >
            {getDisplayText()}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {hasValue && !disabled && (
            <div
              onClick={handleClear}
              className="p-1 rounded-md text-app-text-secondary hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
              title="Limpar intervalo"
            >
              <LuX className="w-3.5 h-3.5" />
            </div>
          )}
          <LuChevronDown
            className={`w-4 h-4 text-app-text-secondary transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {/* Popover / Dropdown de Seleção de Intervalo */}
      {isOpen && (
        <div className="absolute left-0 mt-1 z-50 w-full sm:w-80 p-4 bg-app-card border border-app-border rounded-xl shadow-xl animate-in fade-in slide-in-from-top-2 duration-150">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-app-text-secondary mb-3">
            Intervalo de Datas
          </h4>

          {/* Atalhos Rápidos */}
          <div className="flex flex-wrap gap-1.5 mb-3 pb-3 border-b border-app-border">
            <button
              type="button"
              onClick={() => applyPreset(0)}
              className="px-2.5 py-1 text-xs rounded-md bg-app-surface border border-app-border text-app-text-secondary hover:text-app-text-primary hover:border-brand-blue/40 transition-colors cursor-pointer"
            >
              Hoje
            </button>
            <button
              type="button"
              onClick={() => applyPreset(7)}
              className="px-2.5 py-1 text-xs rounded-md bg-app-surface border border-app-border text-app-text-secondary hover:text-app-text-primary hover:border-brand-blue/40 transition-colors cursor-pointer"
            >
              Últimos 7 dias
            </button>
            <button
              type="button"
              onClick={() => applyPreset(30)}
              className="px-2.5 py-1 text-xs rounded-md bg-app-surface border border-app-border text-app-text-secondary hover:text-app-text-primary hover:border-brand-blue/40 transition-colors cursor-pointer"
            >
              Últimos 30 dias
            </button>
            <button
              type="button"
              onClick={applyThisMonth}
              className="px-2.5 py-1 text-xs rounded-md bg-app-surface border border-app-border text-app-text-secondary hover:text-app-text-primary hover:border-brand-blue/40 transition-colors cursor-pointer"
            >
              Este mês
            </button>
          </div>

          {/* Reutilização do CustomDatePicker nos campos de data */}
          <div className="space-y-3">
            <CustomDatePicker
              label="Data Inicial"
              value={tempRange.startDate}
              onChange={(val) =>
                setTempRange((prev) => ({ ...prev, startDate: val }))
              }
              placeholder="dd/mm/aaaa"
            />

            <CustomDatePicker
              label="Data Final"
              value={tempRange.endDate}
              onChange={(val) =>
                setTempRange((prev) => ({ ...prev, endDate: val }))
              }
              placeholder="dd/mm/aaaa"
            />

            {/* Ações */}
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-3 py-1.5 text-xs text-app-text-secondary hover:text-app-text-primary transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApply}
                className="px-3.5 py-1.5 text-xs font-medium bg-brand-blue text-white rounded-lg hover:bg-brand-blue/90 transition-opacity cursor-pointer"
              >
                Aplicar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}