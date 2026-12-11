"use client";

import { SelectOption } from "@/types/shared";
import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import { createPortal } from "react-dom";
import {
  LuChevronDown,
  LuSearch,
  LuCheck,
  LuX,
  LuLoaderCircle,
} from "react-icons/lu";

interface CustomSelectBaseProps {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  emptyMessage?: string;
  searchPlaceholder?: string;
  noResultsMessage?: string;
  loadingMessage?: string;
  className?: string;
  disabled?: boolean;
  loading?: boolean;
  searchable?: boolean;
  onSearchChange?: (search: string) => void;
}

export interface CustomSelectSingleProps extends CustomSelectBaseProps {
  multiple?: false;
  value: string | null | undefined;
  onChange: (value: string) => void;
}

export interface CustomSelectMultipleProps extends CustomSelectBaseProps {
  multiple: true;
  value: string[] | null | undefined;
  onChange: (value: string[]) => void;
}

export type CustomSelectProps =
  | CustomSelectSingleProps
  | CustomSelectMultipleProps;

interface DropdownCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function CustomSelect(props: CustomSelectSingleProps): React.JSX.Element;
export function CustomSelect(props: CustomSelectMultipleProps): React.JSX.Element;
export function CustomSelect(props: CustomSelectProps): React.JSX.Element {
  const {
    label,
    options,
    placeholder = "Selecione...",
    emptyMessage = "Sem opções disponíveis",
    searchPlaceholder = "Pesquisar...",
    noResultsMessage = "Nenhum resultado encontrado",
    loadingMessage = "Carregando opções...",
    className = "",
    disabled = false,
    loading = false,
    searchable = false,
    onSearchChange,
  } = props;

  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [coords, setCoords] = useState<DropdownCoords | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLDivElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasOptions = Boolean(options && options.length > 0);
  const isDisabled = disabled || (!searchable && !loading && !hasOptions);

  const updateSearch = useCallback(
    (nextValue: string) => {
      setSearchTerm(nextValue);
      onSearchChange?.(nextValue);
    },
    [onSearchChange]
  );

  const selectedValues = useMemo<string[]>(() => {
    if (props.multiple) {
      return Array.isArray(props.value) ? props.value : [];
    }
    return props.value ? [props.value] : [];
  }, [props.multiple, props.value]);

  const selectedOptions = useMemo(
    () => options.filter((opt) => selectedValues.includes(opt.value)),
    [options, selectedValues]
  );

  const filteredOptions = useMemo(() => {
    if (!searchable || !searchTerm.trim()) return options;
    const lowerSearch = searchTerm.toLowerCase().trim();
    return options.filter((opt) =>
      opt.label.toLowerCase().includes(lowerSearch)
    );
  }, [options, searchable, searchTerm]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const estimatedHeight = searchable ? 290 : 240;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward =
      spaceBelow < estimatedHeight && rect.top > estimatedHeight;

    setCoords({
      top: openUpward ? rect.top - 4 : rect.bottom + 4,
      left: rect.left,
      width: rect.width,
      openUpward,
    });
  }, [searchable]);

  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const clickedInsideTrigger = containerRef.current?.contains(target);
      const clickedInsideDropdown = dropdownRef.current?.contains(target);

      if (!clickedInsideTrigger && !clickedInsideDropdown) {
        setIsOpen(false);
        updateSearch("");
      }
    };

    const handleViewportChange = () => {
      updatePosition();
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [isOpen, updatePosition, updateSearch]);

  useEffect(() => {
    if (isOpen && searchable) {
      const timer = setTimeout(() => {
        searchInputRef.current?.focus();
      }, 20);
      return () => clearTimeout(timer);
    }
  }, [isOpen, searchable]);

  const handleToggle = () => {
    if (isDisabled) return;
    setIsOpen((prev) => {
      const next = !prev;
      if (next) {
        updatePosition();
      } else {
        updateSearch("");
      }
      return next;
    });
  };

  const handleSelect = (optionValue: string) => {
    if (isDisabled) return;

    if (props.multiple) {
      if (optionValue === "") {
        props.onChange([]);
        return;
      }

      const exists = selectedValues.includes(optionValue);
      const nextValues = exists
        ? selectedValues.filter((v) => v !== optionValue)
        : [...selectedValues.filter((v) => v !== ""), optionValue];

      props.onChange(nextValues);
    } else {
      props.onChange(optionValue);
      setIsOpen(false);
      updateSearch("");
    }
  };

  const handleRemoveBadge = (e: React.MouseEvent, optionValue: string) => {
    e.stopPropagation();
    if (!props.multiple || isDisabled) return;
    props.onChange(selectedValues.filter((v) => v !== optionValue));
  };

  const handleClearAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!props.multiple || isDisabled) return;
    props.onChange([]);
  };

  const validSelectedMultiple = useMemo(
    () =>
      props.multiple
        ? selectedOptions.filter((opt) => opt.value !== "")
        : [],
    [props.multiple, selectedOptions]
  );

  const renderTriggerContent = () => {
    if (loading && !hasOptions) {
      return <span className="truncate text-secondary">{loadingMessage}</span>;
    }

    if (!hasOptions && !searchable) {
      return <span className="truncate text-secondary">{emptyMessage}</span>;
    }

    if (props.multiple) {
      if (validSelectedMultiple.length === 0) {
        return (
          <span className="truncate text-secondary">
            {hasOptions || searchable ? placeholder : emptyMessage}
          </span>
        );
      }

      return (
        <div className="flex items-center gap-1.5 overflow-x-auto whitespace-nowrap scrollbar-none py-0.5 flex-1 min-w-0">
          {validSelectedMultiple.map((opt) => {
            const shortLabel = opt.label.includes("—")
              ? opt.label.split("—")[0].trim()
              : opt.label;

            return (
              <span
                key={opt.value}
                title={opt.label}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-badge-bg text-badge-text border border-brand/30 shrink-0 max-w-44"
              >
                <span className="truncate">{shortLabel}</span>
                <button
                  type="button"
                  onClick={(e) => handleRemoveBadge(e, opt.value)}
                  className="hover:text-rose-500 transition-colors cursor-pointer shrink-0 p-0.5"
                >
                  <LuX className="w-3 h-3" />
                </button>
              </span>
            );
          })}
        </div>
      );
    }

    const singleSelected = options.find(
      (opt) => opt.value === (props.value ?? "")
    );
    return (
      <span className={`truncate ${!singleSelected ? "text-secondary" : ""}`}>
        {singleSelected
          ? singleSelected.label
          : hasOptions || searchable
          ? placeholder
          : emptyMessage}
      </span>
    );
  };

  const dropdownMenu =
    isOpen && !isDisabled && coords ? (
      <div
        ref={dropdownRef}
        style={{
          position: "fixed",
          top: coords.top,
          left: coords.left,
          width: coords.width,
          transform: coords.openUpward ? "translateY(-100%)" : undefined,
        }}
        className="z-9999 bg-surface border border-borderSubtle rounded-xl shadow-2xl overflow-hidden text-sm text-primary"
      >
        {searchable && (
          <div className="p-2 border-b border-borderSubtle bg-subtle">
            <div className="relative">
              <LuSearch className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-secondary" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => updateSearch(e.target.value)}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder={searchPlaceholder}
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-surface border border-borderSubtle rounded-lg text-primary placeholder:text-secondary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => updateSearch("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-secondary hover:text-primary cursor-pointer"
                >
                  <LuX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        <ul className="max-h-60 overflow-auto py-1">
          {loading ? (
            <li className="px-3.5 py-3 text-xs text-secondary flex items-center justify-center gap-2">
              <LuLoaderCircle className="w-3.5 h-3.5 animate-spin text-brand" />
              <span>{loadingMessage}</span>
            </li>
          ) : filteredOptions.length === 0 ? (
            <li className="px-3.5 py-2.5 text-xs text-secondary text-center">
              {!hasOptions ? emptyMessage : noResultsMessage}
            </li>
          ) : (
            filteredOptions.map((option) => {
              const isSelected = props.multiple
                ? option.value === ""
                  ? selectedValues.length === 0
                  : selectedValues.includes(option.value)
                : option.value === (props.value ?? "");

              return (
                <li
                  key={option.value || "option-default"}
                  onClick={() => handleSelect(option.value)}
                  className={`flex items-center justify-between gap-2 px-3.5 py-2.5 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-badge-bg text-badge-text font-semibold"
                      : "hover:bg-subtle text-primary"
                  }`}
                >
                  <span className="truncate">{option.label}</span>

                  {props.multiple ? (
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 transition-colors ${
                        isSelected
                          ? "bg-brand border-brand text-white"
                          : "border-borderSubtle bg-surface"
                      }`}
                    >
                      {isSelected && <LuCheck className="w-3 h-3 stroke-3" />}
                    </span>
                  ) : (
                    isSelected && (
                      <LuCheck className="w-4 h-4 shrink-0 text-badge-text" />
                    )
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>
    ) : null;

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {label && (
        <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-1.5">
          {label}
        </label>
      )}

      <div
        ref={triggerRef}
        role="button"
        tabIndex={isDisabled ? -1 : 0}
        onClick={handleToggle}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleToggle();
          }
        }}
        className={`w-full h-10.5 flex items-center justify-between gap-2 px-3.5 text-sm bg-subtle border text-primary rounded-xl transition-all focus:outline-none overflow-hidden ${
          isDisabled
            ? "opacity-50 cursor-not-allowed border-borderSubtle text-secondary"
            : isOpen
            ? "border-brand ring-2 ring-brand/25"
            : "border-borderSubtle hover:border-brand/50 cursor-pointer"
        }`}
      >
        <div className="flex-1 flex items-center overflow-hidden text-left min-w-0">
          {renderTriggerContent()}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-secondary">
          {props.multiple && validSelectedMultiple.length > 0 && !isDisabled && (
            <button
              type="button"
              onClick={handleClearAll}
              title="Limpar seleção"
              className="p-1 hover:text-rose-500 rounded transition-colors cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          )}

          {loading ? (
            <LuLoaderCircle className="w-4 h-4 shrink-0 text-brand animate-spin" />
          ) : (
            <LuChevronDown
              className={`w-4 h-4 shrink-0 text-secondary transition-transform duration-200 ${
                isOpen ? "rotate-180 text-brand" : ""
              }`}
            />
          )}
        </div>
      </div>

      {typeof document !== "undefined" &&
        dropdownMenu &&
        createPortal(dropdownMenu, document.body)}
    </div>
  );
}