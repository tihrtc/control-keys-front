"use client";

import { SelectOption } from "@/types/shared";
import React, { useState, useRef, useEffect } from "react";
import { LuChevronDown, LuX, LuCheck } from "react-icons/lu";

export interface CustomListSelectProps {
  label?: string;
  options: SelectOption[];
  selectedValues: (string | number)[];
  onChange: (values: string[]) => void;
  placeholder?: string;
}

// 🟢 Exportação Nomeada
export function CustomListSelect({
  label,
  options,
  selectedValues,
  onChange,
  placeholder = "Selecione um item...",
}: CustomListSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Filtra e normaliza os valores selecionados
  const validOptions = options.filter(
    (opt): opt is SelectOption & { value: string | number } =>
      opt.value !== null && opt.value !== undefined && opt.value !== ""
  );

  const normalizedSelectedValues = (selectedValues || []).map(
    (v: string | number) => String(v)
  );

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

  const handleToggleOption = (val: string | number) => {
    const stringVal = String(val);
    if (normalizedSelectedValues.includes(stringVal)) {
      onChange(normalizedSelectedValues.filter((v: string) => v !== stringVal));
    } else {
      onChange([...normalizedSelectedValues, stringVal]);
    }
  };

  const handleRemoveItem = (val: string | number) => {
    const stringVal = String(val);
    onChange(normalizedSelectedValues.filter((v: string) => v !== stringVal));
  };

  const selectedOptions = validOptions.filter((opt) =>
    normalizedSelectedValues.includes(String(opt.value))
  );

  return (
    <div className="w-full space-y-2" ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-app-text-secondary">
          {label}
        </label>
      )}

      <div className="relative">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`w-full flex items-center justify-between px-3.5 py-2 text-sm bg-app-surface border text-app-text-primary rounded-lg transition-all focus:outline-none ${
            isOpen
              ? "border-cyan-500 ring-2 ring-cyan-500/20"
              : "border-app-border hover:border-app-text-secondary/50"
          }`}
        >
          {/* 🟢 Exibe os itens selecionados ou o placeholder */}
          <span className="truncate text-left pr-2">
            {selectedOptions.length > 0 ? (
              <span className="text-app-text-primary font-medium">
                {selectedOptions.map((opt) => opt.label).join(", ")}
              </span>
            ) : (
              <span className="text-app-text-secondary">{placeholder}</span>
            )}
          </span>
          <LuChevronDown
            className={`w-4 h-4 text-app-text-secondary shrink-0 transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen && (
          <div className="absolute z-50 w-full mt-1 max-h-52 overflow-auto bg-app-card border border-app-border rounded-lg shadow-xl py-1">
            {validOptions.length === 0 ? (
              <div className="px-3 py-2 text-xs text-app-text-secondary">
                Nenhuma opção disponível
              </div>
            ) : (
              validOptions.map((option) => {
                const isSelected = normalizedSelectedValues.includes(
                  String(option.value)
                );
                return (
                  <div
                    key={String(option.value)}
                    onClick={() => handleToggleOption(option.value)}
                    className="flex items-center justify-between px-3 py-2 text-sm text-app-text-primary hover:bg-app-surface cursor-pointer select-none"
                  >
                    <span>{option.label}</span>
                    {isSelected && <LuCheck className="w-4 h-4 text-cyan-500" />}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Tags dos itens selecionados */}
      {selectedOptions.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {selectedOptions.map((opt) => (
            <span
              key={String(opt.value)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs bg-app-surface border border-app-border rounded-md text-app-text-primary"
            >
              {opt.label}
              <button
                type="button"
                onClick={() => handleRemoveItem(opt.value)}
                className="hover:text-rose-500 transition-colors cursor-pointer"
              >
                <LuX className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export default CustomListSelect;