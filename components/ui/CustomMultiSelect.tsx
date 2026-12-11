"use client";

import React, { useState, useRef, useEffect } from "react";
import { LuChevronDown, LuX, LuCheck } from "react-icons/lu";

export interface MultiSelectOption {
  value: string;
  label: string;
}

interface CustomMultiSelectProps {
  label?: string;
  options: MultiSelectOption[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

export function CustomMultiSelect({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = "Selecione os serviços...",
}: CustomMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Fecha o dropdown ao clicar fora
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

  const handleToggleOption = (val: string) => {
    if (selectedValues.includes(val)) {
      onChange(selectedValues.filter((v) => v !== val));
    } else {
      onChange([...selectedValues, val]);
    }
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange([]);
  };

  const selectedOptions = options.filter((opt) =>
    selectedValues.includes(opt.value)
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-app-text-secondary mb-1">
          {label}
        </label>
      )}

      {/* Trigger Button com Altura Rigidamente Fixa (h-10.5 / h-10) */}
      <div
        onClick={() => setIsOpen((prev) => !prev)}
        className="h-10.5 w-full px-3 bg-app-surface border border-app-border rounded-lg text-app-text-primary flex items-center justify-between cursor-pointer focus-within:ring-2 focus-within:ring-cyan-600 transition-colors gap-2 overflow-hidden"
      >
        {/* Container das Tags com rolagem horizontal e sem flex-wrap */}
        <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-1 flex-1 min-w-0">
          {selectedOptions.length === 0 ? (
            <span className="text-sm text-app-text-secondary truncate">
              {placeholder}
            </span>
          ) : (
            selectedOptions.map((opt) => (
              <span
                key={opt.value}
                className="inline-flex items-center gap-1 text-xs bg-brand-blue/15 text-brand-blue-dark border border-brand-blue/30 font-medium px-2 py-1 rounded-md shrink-0"
              >
                <span className="truncate max-w-37.5">{opt.label}</span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleToggleOption(opt.value);
                  }}
                  className="hover:text-rose-500 transition-colors p-0.5"
                >
                  <LuX className="w-3 h-3" />
                </button>
              </span>
            ))
          )}
        </div>

        {/* Botões de Ação Fixos no Canto Direito */}
        <div className="flex items-center gap-1 shrink-0 text-app-text-secondary pl-1 border-l border-app-border/40">
          {selectedValues.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="p-1 hover:text-rose-500 rounded transition-colors"
              title="Limpar seleção"
            >
              <LuX className="w-4 h-4" />
            </button>
          )}
          <LuChevronDown
            className={`w-4 h-4 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </div>
      </div>

      {/* Menu suspenso de opções */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-1.5 bg-app-card border border-app-border rounded-xl shadow-2xl max-h-60 overflow-y-auto py-1 custom-scrollbar">
          {options.length === 0 ? (
            <div className="px-3 py-2.5 text-xs text-app-text-secondary text-center">
              Nenhum serviço disponível
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = selectedValues.includes(opt.value);
              return (
                <div
                  key={opt.value}
                  onClick={() => handleToggleOption(opt.value)}
                  className={`flex items-center justify-between px-3.5 py-2.5 text-sm cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-brand-blue/10 text-brand-blue font-medium"
                      : "text-app-text-primary hover:bg-app-surface"
                  }`}
                >
                  <span>{opt.label}</span>
                  <div
                    className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                      isSelected
                        ? "bg-brand-blue border-brand-blue text-white"
                        : "border-app-border bg-app-surface"
                    }`}
                  >
                    {isSelected && <LuCheck className="w-3 h-3 stroke-3" />}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}