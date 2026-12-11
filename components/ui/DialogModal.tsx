"use client";

import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import {
  LuTriangleAlert,
  LuCircleAlert,
  LuCircleCheck,
  LuInfo,
  LuCircleX,
  LuShieldQuestion,
  LuX,
} from "react-icons/lu";

export type DialogMode = "confirm" | "alert";

export type DialogVariant =
  | "confirm" // Confirmação padrão (marca/índigo)
  | "danger"  // Exclusão ou ação destrutiva (vermelho)
  | "warning" // Alerta ou atenção (âmbar)
  | "success" // Sucesso / conclusão (esmeralda)
  | "info"    // Informativo (azul claro)
  | "error";  // Erro / falha crítica (vermelho)

export interface DialogModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void | Promise<void>;
  mode?: DialogMode;
  variant?: DialogVariant;
  title?: string;
  description?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
  errorMessage?: string | null;
  closeOnBackdrop?: boolean;
}

const VARIANT_CONFIG: Record<
  DialogVariant,
  {
    icon: React.ReactNode;
    iconBg: string;
    primaryBtn: string;
    defaultTitle: string;
  }
> = {
  confirm: {
    icon: <LuShieldQuestion className="w-5 h-5 text-brand" />,
    iconBg: "bg-badge-bg border-brand/25",
    primaryBtn:
      "bg-hef-gradient hover:opacity-95 focus:ring-brand/40 text-white shadow-xs",
    defaultTitle: "Confirmar ação",
  },
  danger: {
    icon: <LuTriangleAlert className="w-5 h-5 text-rose-500" />,
    iconBg: "bg-rose-500/10 border-rose-500/25",
    primaryBtn:
      "bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/40 text-white shadow-xs",
    defaultTitle: "Atenção: ação irreversível",
  },
  warning: {
    icon: <LuCircleAlert className="w-5 h-5 text-amber-500" />,
    iconBg: "bg-amber-500/10 border-amber-500/25",
    primaryBtn:
      "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500/40 text-white shadow-xs",
    defaultTitle: "Alerta",
  },
  success: {
    icon: <LuCircleCheck className="w-5 h-5 text-emerald-500" />,
    iconBg: "bg-emerald-500/10 border-emerald-500/25",
    primaryBtn:
      "bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/40 text-white shadow-xs",
    defaultTitle: "Operação concluída",
  },
  info: {
    icon: <LuInfo className="w-5 h-5 text-sky-500" />,
    iconBg: "bg-sky-500/10 border-sky-500/25",
    primaryBtn:
      "bg-sky-600 hover:bg-sky-700 focus:ring-sky-500/40 text-white shadow-xs",
    defaultTitle: "Informação",
  },
  error: {
    icon: <LuCircleX className="w-5 h-5 text-rose-500" />,
    iconBg: "bg-rose-500/10 border-rose-500/25",
    primaryBtn:
      "bg-rose-600 hover:bg-rose-700 focus:ring-rose-500/40 text-white shadow-xs",
    defaultTitle: "Erro na operação",
  },
};

export function DialogModal({
  isOpen,
  onClose,
  onConfirm,
  mode = "confirm",
  variant = "confirm",
  title,
  description = "Deseja realmente prosseguir com esta operação?",
  confirmLabel,
  cancelLabel = "Cancelar",
  isLoading = false,
  errorMessage = null,
  closeOnBackdrop = true,
}: DialogModalProps): React.JSX.Element | null {
  const [isMounted, setIsMounted] = useState(false);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const primaryBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    if (mode === "confirm" && (variant === "danger" || variant === "warning")) {
      cancelBtnRef.current?.focus();
    } else {
      primaryBtnRef.current?.focus();
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isLoading) {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = "";
    };
  }, [isOpen, isLoading, mode, variant, onClose]);

  if (!isMounted || !isOpen) return null;

  const config = VARIANT_CONFIG[variant];
  const resolvedTitle = title ?? config.defaultTitle;
  const resolvedConfirmLabel =
    confirmLabel ?? (mode === "alert" ? "Entendi" : "Confirmar");

  const handlePrimaryClick = async () => {
    if (onConfirm) {
      await onConfirm();
    } else {
      onClose();
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role={mode === "alert" ? "alertdialog" : "dialog"}
      aria-modal="true"
      aria-labelledby="dialog-modal-title"
      onClick={() => {
        if (closeOnBackdrop && !isLoading) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-surface border border-borderSubtle shadow-2xl p-6 text-primary transition-colors"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className={`flex items-center justify-center w-10 h-10 rounded-xl border shrink-0 ${config.iconBg}`}
            >
              {config.icon}
            </div>
            <h3
              id="dialog-modal-title"
              className="text-base font-bold text-primary"
            >
              {resolvedTitle}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            aria-label="Fechar modal"
            className="text-secondary hover:text-primary hover:bg-subtle transition-colors rounded-lg p-1.5 cursor-pointer disabled:opacity-50"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        {/* Mensagem */}
        <div className="mt-3.5 text-sm text-secondary leading-relaxed">
          {description}
        </div>

        {/* Erro inline (mantém a modal aberta caso a API falhe) */}
        {errorMessage && (
          <div className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-2">
            <LuTriangleAlert className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Ações */}
        <div className="mt-6 flex items-center justify-end gap-2.5">
          {mode === "confirm" && (
            <button
              ref={cancelBtnRef}
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-subtle hover:bg-badge-bg text-secondary hover:text-primary border border-borderSubtle transition-colors cursor-pointer disabled:opacity-50"
            >
              {cancelLabel}
            </button>
          )}

          <button
            ref={primaryBtnRef}
            type="button"
            onClick={handlePrimaryClick}
            disabled={isLoading}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all focus:outline-none focus:ring-2 cursor-pointer disabled:opacity-50 flex items-center gap-2 ${config.primaryBtn}`}
          >
            {isLoading && (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            )}
            {isLoading ? "Processando..." : resolvedConfirmLabel}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}