"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import {
  LuCalendar,
  LuX,
  LuChevronLeft,
  LuChevronRight,
  LuChevronDown,
} from "react-icons/lu";

interface CustomDatePickerProps {
  label?: string;
  value: string; // YYYY-MM-DD
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
}

const WEEK_DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

const MONTHS = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

function parseISODate(dateStr: string): Date | null {
  if (!dateStr) return null;
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3) return null;
  const [year, month, day] = parts;
  if (!year || !month || !day) return null;
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

function formatDisplayDate(dateStr: string): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  if (!year || !month || !day) return dateStr;
  return `${day}/${month}/${year}`;
}

function formatISODate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function CustomDatePicker({
  label,
  value,
  onChange,
  placeholder = "Selecione uma data...",
  disabled = false,
  className = "",
}: CustomDatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const [isMounted, setIsMounted] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [showMonthSelector, setShowMonthSelector] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState<{
    top: number;
    left: number;
  }>({ top: 0, left: 0 });

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    const parsed = parseISODate(value);
    if (parsed) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), 1);
    }
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const selectedDate = parseISODate(value);
  const today = new Date();

  const updatePopoverPosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popoverWidth = 320;
    const popoverHeight = 365;
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    let left = rect.left;
    if (left + popoverWidth > viewportWidth - 16) {
      left = Math.max(16, viewportWidth - popoverWidth - 16);
    }

    let top = rect.bottom + 8;
    if (top + popoverHeight > viewportHeight - 16 && rect.top > popoverHeight) {
      top = rect.top - popoverHeight - 8;
    }

    setPopoverPosition({ top, left });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePopoverPosition();

    const handleReposition = () => updatePopoverPosition();
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);

    return () => {
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [isOpen, updatePopoverPosition]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInsideContainer =
        containerRef.current && containerRef.current.contains(target);
      const clickedInsidePopover =
        popoverRef.current && popoverRef.current.contains(target);

      if (!clickedInsideContainer && !clickedInsidePopover) {
        setIsOpen(false);
        setShowMonthSelector(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
        setShowMonthSelector(false);
      }
    };

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  const handleOpen = () => {
    if (disabled) return;

    if (selectedDate) {
      setCurrentMonth(
        new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
      );
    }

    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        updatePopoverPosition();
      } else {
        setShowMonthSelector(false);
      }
      return next;
    });
  };

  const handleSelectDate = (date: Date) => {
    onChange(formatISODate(date));
    setIsOpen(false);
    setShowMonthSelector(false);
  };

  const handleClear = (event: React.MouseEvent) => {
    event.stopPropagation();
    onChange("");
  };

  const changeMonth = (offset: number) => {
    setCurrentMonth(
      (prev) => new Date(prev.getFullYear(), prev.getMonth() + offset, 1)
    );
  };

  const goToToday = () => {
    const now = new Date();
    setCurrentMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    handleSelectDate(now);
  };

  const getCalendarDays = (): (Date | null)[] => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: (Date | null)[] = [];

    for (let i = 0; i < firstDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const calendarDays = getCalendarDays();

  const popoverContent =
    isOpen && !disabled ? (
      <div
        ref={popoverRef}
        style={{
          top: `${popoverPosition.top}px`,
          left: `${popoverPosition.left}px`,
        }}
        className="
          fixed z-9999
          w-[320px] max-w-[calc(100vw-32px)]
          bg-surface text-primary
          border border-borderSubtle
          rounded-xl shadow-2xl
          p-4
        "
      >
        {/* Cabeçalho do mês e navegação */}
        <div className="flex items-center justify-between mb-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowMonthSelector((prev) => !prev)}
              className="
                flex items-center gap-1.5
                text-sm font-semibold
                text-primary hover:text-brand
                transition-colors cursor-pointer
              "
            >
              <span>
                {MONTHS[currentMonth.getMonth()]} {currentMonth.getFullYear()}
              </span>
              <LuChevronDown
                className={`w-4 h-4 transition-transform ${
                  showMonthSelector ? "rotate-180" : ""
                }`}
              />
            </button>

            {showMonthSelector && (
              <div
                className="
                  absolute top-8 left-0 z-50
                  w-44 max-h-56 overflow-y-auto
                  bg-surface border border-borderSubtle
                  rounded-xl shadow-xl p-1
                "
              >
                {MONTHS.map((month, index) => (
                  <button
                    key={month}
                    type="button"
                    onClick={() => {
                      setCurrentMonth(
                        new Date(currentMonth.getFullYear(), index, 1)
                      );
                      setShowMonthSelector(false);
                    }}
                    className={`
                      w-full text-left px-3 py-2
                      rounded-lg text-sm transition-colors cursor-pointer
                      ${
                        currentMonth.getMonth() === index
                          ? "bg-brand text-white font-semibold"
                          : "text-primary hover:bg-badge-bg hover:text-badge-text"
                      }
                    `}
                  >
                    {month}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="
                p-2 rounded-lg
                text-secondary hover:bg-badge-bg hover:text-badge-text
                transition-colors cursor-pointer
              "
              aria-label="Mês anterior"
            >
              <LuChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="
                p-2 rounded-lg
                text-secondary hover:bg-badge-bg hover:text-badge-text
                transition-colors cursor-pointer
              "
              aria-label="Próximo mês"
            >
              <LuChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dias da semana */}
        <div className="grid grid-cols-7 gap-1 mb-2">
          {WEEK_DAYS.map((day) => (
            <div
              key={day}
              className="
                h-8 flex items-center justify-center
                text-[11px] font-semibold
                text-secondary
                uppercase tracking-wide
              "
            >
              {day}
            </div>
          ))}
        </div>

        {/* Grade de dias */}
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map((date, index) => {
            if (!date) {
              return <div key={`empty-${index}`} className="h-9 w-full" />;
            }

            const isSelected = selectedDate && isSameDay(date, selectedDate);
            const isToday = isSameDay(date, today);

            return (
              <button
                key={formatISODate(date)}
                type="button"
                onClick={() => handleSelectDate(date)}
                className={`
                  h-9 w-full
                  flex items-center justify-center
                  rounded-lg text-sm font-medium cursor-pointer
                  transition-all duration-150
                  ${
                    isSelected
                      ? "bg-brand text-white font-bold shadow-sm"
                      : isToday
                        ? "border border-brand text-brand font-bold hover:bg-badge-bg"
                        : "text-primary hover:bg-badge-bg hover:text-badge-text"
                  }
                `}
                aria-label={formatDisplayDate(formatISODate(date))}
                aria-pressed={!!isSelected}
              >
                {date.getDate()}
              </button>
            );
          })}
        </div>

        {/* Rodapé */}
        <div
          className="
            flex items-center justify-between
            mt-4 pt-3 border-t border-borderSubtle
          "
        >
          <button
            type="button"
            onClick={() => {
              onChange("");
              setIsOpen(false);
            }}
            className="
              text-xs font-medium
              text-secondary hover:text-rose-500
              transition-colors cursor-pointer
            "
          >
            Limpar
          </button>

          <button
            type="button"
            onClick={goToToday}
            className="
              px-3 py-1.5 rounded-lg
              text-xs font-semibold
              bg-badge-bg text-badge-text
              hover:bg-brand hover:text-white
              transition-colors cursor-pointer
            "
          >
            Hoje
          </button>
        </div>
      </div>
    ) : null;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      {label && (
        <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1.5">
          {label}
        </label>
      )}

      <div
        ref={triggerRef}
        onClick={handleOpen}
        className={`
          relative w-full h-10 flex items-center justify-between
          px-3.5 text-sm bg-subtle border rounded-xl box-border
          transition-all duration-200
          ${
            disabled
              ? "opacity-50 cursor-not-allowed border-borderSubtle"
              : isOpen
                ? "bg-surface border-brand ring-2 ring-brand/20 cursor-pointer"
                : "border-borderSubtle hover:bg-surface hover:border-brand/50 cursor-pointer"
          }
        `}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1 h-full">
          <LuCalendar className="w-4 h-4 text-secondary shrink-0" />

          <span
            className={`truncate text-sm leading-none ${
              value ? "text-primary font-medium" : "text-secondary/75"
            }`}
          >
            {value ? formatDisplayDate(value) : placeholder}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0 h-full">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 rounded-md text-secondary hover:text-rose-500 hover:bg-rose-500/10 transition-colors flex items-center justify-center shrink-0 cursor-pointer"
              title="Limpar data"
              aria-label="Limpar data"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          )}

          <LuChevronDown
            className={`w-4 h-4 text-secondary transition-transform duration-200 shrink-0 ${
              isOpen ? "rotate-180 text-brand" : ""
            }`}
          />
        </div>
      </div>

      {isMounted &&
        typeof document !== "undefined" &&
        popoverContent &&
        createPortal(popoverContent, document.body)}
    </div>
  );
}