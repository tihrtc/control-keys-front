"use client";

import React, { useState, useCallback } from "react";
import { DialogMode, DialogVariant } from "@/components/ui/DialogModal";

export interface OpenDialogOptions {
  mode?: DialogMode;
  variant?: DialogVariant;
  title?: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  closeOnBackdrop?: boolean;
  onConfirm?: () => Promise<void> | void;
}

export function useDialogModal() {
  const [options, setOptions] = useState<OpenDialogOptions | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const openDialog = useCallback((nextOptions: OpenDialogOptions) => {
    setErrorMessage(null);
    setOptions(nextOptions);
  }, []);

  const closeDialog = useCallback(() => {
    if (isLoading) return;
    setOptions(null);
    setErrorMessage(null);
  }, [isLoading]);

  const handleConfirm = useCallback(async () => {
    if (!options) return;

    if (!options.onConfirm) {
      setOptions(null);
      return;
    }

    try {
      setIsLoading(true);
      setErrorMessage(null);
      await options.onConfirm();
      setOptions(null);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Ocorreu um erro inesperado."
      );
    } finally {
      setIsLoading(false);
    }
  }, [options]);

  // Atalhos semânticos
  const confirm = useCallback(
    (opts: Omit<OpenDialogOptions, "mode">) =>
      openDialog({ mode: "confirm", variant: "confirm", ...opts }),
    [openDialog]
  );

  const confirmDanger = useCallback(
    (opts: Omit<OpenDialogOptions, "mode" | "variant">) =>
      openDialog({ mode: "confirm", variant: "danger", ...opts }),
    [openDialog]
  );

  const alert = useCallback(
    (opts: Omit<OpenDialogOptions, "mode">) =>
      openDialog({ mode: "alert", variant: "info", ...opts }),
    [openDialog]
  );

  const alertWarning = useCallback(
    (opts: Omit<OpenDialogOptions, "mode" | "variant">) =>
      openDialog({ mode: "alert", variant: "warning", ...opts }),
    [openDialog]
  );

  const alertSuccess = useCallback(
    (opts: Omit<OpenDialogOptions, "mode" | "variant">) =>
      openDialog({ mode: "alert", variant: "success", ...opts }),
    [openDialog]
  );

  const alertError = useCallback(
    (opts: Omit<OpenDialogOptions, "mode" | "variant">) =>
      openDialog({ mode: "alert", variant: "error", ...opts }),
    [openDialog]
  );

  return {
    dialogProps: {
      isOpen: Boolean(options),
      mode: options?.mode,
      variant: options?.variant,
      title: options?.title,
      description: options?.description,
      confirmLabel: options?.confirmLabel,
      cancelLabel: options?.cancelLabel,
      closeOnBackdrop: options?.closeOnBackdrop,
      isLoading,
      errorMessage,
      onClose: closeDialog,
      onConfirm: handleConfirm,
    },
    openDialog,
    closeDialog,
    confirm,
    confirmDanger,
    alert,
    alertWarning,
    alertSuccess,
    alertError,
  };
}