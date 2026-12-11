"use client";

import React, { useState, useRef, useEffect } from "react";
import { HiOutlineClock, HiOutlineX } from "react-icons/hi";

interface CustomTimePickerProps {
  value: string; // Formato "HH:MM" ou ""
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

export function CustomTimePicker({
  value,
  onChange,
  placeholder = "HH:MM",
  disabled = false,
  className = "",
}: CustomTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState(value || "");
  const containerRef = useRef<HTMLDivElement>(null);

  // Sincroniza o estado interno quando o valor externo muda (ex: Limpar Filtros)
  useEffect(() => {
    setInputValue(value || "");
  }, [value]);

  // Fecha o popover ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedHour = value?.split(":")[0] || "";
  const selectedMinute = value?.split(":")[1] || "";

  // Máscara e validação durante a digitação
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, "").slice(0, 4);

    if (raw.length === 0) {
      setInputValue("");
      onChange?.("");
      return;
    }

    let formatted = raw;
    if (raw.length >= 3) {
      const h = Math.min(23, parseInt(raw.slice(0, 2), 10));
      const m = Math.min(59, parseInt(raw.slice(2, 4), 10));
      const hStr = String(h).padStart(2, "0");
      const mStr = raw.length === 4 ? String(m).padStart(2, "0") : raw.slice(2);
      formatted = `${hStr}:${mStr}`;
    } else if (raw.length === 2) {
      const h = Math.min(23, parseInt(raw, 10));
      formatted = String(h).padStart(2, "0");
    }

    setInputValue(formatted);

    // Dispara o filtro apenas quando a hora completa (HH:MM) estiver válida
    if (raw.length === 4) {
      onChange?.(formatted);
    }
  };

  // Completa os minutos com ":00" se o usuário digitar apenas a hora e sair do campo
  const handleBlur = () => {
    if (!inputValue) {
      onChange?.("");
      return;
    }
    const digits = inputValue.replace(/\D/g, "");
    if (digits.length === 1 || digits.length === 2) {
      const h = Math.min(23, parseInt(digits, 10));
      const completed = `${String(h).padStart(2, "0")}:00`;
      setInputValue(completed);
      onChange?.(completed);
    } else if (digits.length === 3) {
      const h = Math.min(23, parseInt(digits.slice(0, 2), 10));
      const m = Math.min(59, parseInt(digits.slice(2, 3) + "0", 10));
      const completed = `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
      setInputValue(completed);
      onChange?.(completed);
    }
  };

  const handleSelectHour = (h: string) => {
    const min = selectedMinute || "00";
    const next = `${h}:${min}`;
    setInputValue(next);
    onChange?.(next);
  };

  const handleSelectMinute = (m: string) => {
    const hr = selectedHour || "00";
    const next = `${hr}:${m}`;
    setInputValue(next);
    onChange?.(next);
    setIsOpen(false);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    setInputValue("");
    onChange?.("");
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div
        className={`flex items-center justify-between w-full h-full px-3 rounded-xl bg-app-surface border transition-colors ${
          isOpen
            ? "border-[#5263AC] ring-2 ring-[#5263AC]/15"
            : "border-app-border hover:border-app-text-secondary/40"
        } ${disabled ? "opacity-50 pointer-events-none" : ""}`}
      >
        {/* Ícone de Relógio à Esquerda */}
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          disabled={disabled}
          tabIndex={-1}
          className="text-app-text-secondary hover:text-[#5263AC] transition-colors cursor-pointer mr-2 shrink-0"
        >
          <HiOutlineClock className="w-4 h-4" />
        </button>

        {/* Campo de Texto */}
        <input
          type="text"
          inputMode="numeric"
          value={inputValue}
          onChange={handleInputChange}
          onBlur={handleBlur}
          onFocus={() => setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          maxLength={5}
          className="w-full min-w-0 bg-transparent text-sm text-app-text-primary placeholder:text-app-text-secondary/60 focus:outline-none"
        />

        {/* Botão de Limpar à Direita */}
        {inputValue && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            title="Limpar horário"
            className="p-0.5 ml-1 shrink-0 rounded-md text-app-text-secondary hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
          >
            <HiOutlineX className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown de Seleção Rápida (Horas e Minutos) */}
      {isOpen && !disabled && (
        <div className="absolute left-0 mt-1.5 z-50 w-48 bg-app-card border border-app-border rounded-xl shadow-lg p-2 flex gap-2">
          {/* Coluna de Horas */}
          <div className="flex-1 flex flex-col">
            <span className="text-[10px] font-bold uppercase tracking-wider text-app-text-secondary text-center pb-1 border-b border-app-border mb-1">
              Hora
            </span>
            <div className="max-h-44 overflow-y-auto space-y-0.5 pr-0.5">
              {HOURS.map((h) => {
                const active = selectedHour === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => handleSelectHour(h)}
                    className={`w-full py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#5263AC] text-white font-bold"
                        : "text-app-text-primary hover:bg-app-surface"
                    }`}
                  >
                    {h}h
                  </button>
                );
              })}
            </div>
          </div>

          {/* Coluna de Minutos */}
          <div className="flex-1 flex flex-col border-l border-app-border pl-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-app-text-secondary text-center pb-1 border-b border-app-border mb-1">
              Min
            </span>
            <div className="max-h-44 overflow-y-auto space-y-0.5 pr-0.5">
              {MINUTES.map((m) => {
                const active = selectedMinute === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSelectMinute(m)}
                    className={`w-full py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-[#5263AC] text-white font-bold"
                        : "text-app-text-primary hover:bg-app-surface"
                    }`}
                  >
                    {m}m
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}