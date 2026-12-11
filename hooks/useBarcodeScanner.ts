"use client";

import { useEffect, useRef } from "react";

interface UseBarcodeScannerOptions {
  onScan: (code: string) => void;
  enabled?: boolean;
  minLength?: number;
  maxIntervalMs?: number;
}

export function useBarcodeScanner({
  onScan,
  enabled = true,
  minLength = 2,
  maxIntervalMs = 80,
}: UseBarcodeScannerOptions) {
  const bufferRef = useRef<string>("");
  const lastKeyTimeRef = useRef<number>(0);

  useEffect(() => {
    if (!enabled) return;

    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;

      // Ignora se o operador estiver digitando manualmente em algum campo (busca, observações, etc.)
      if (
        tagName === "INPUT" ||
        tagName === "TEXTAREA" ||
        target?.isContentEditable
      ) {
        return;
      }

      const now = Date.now();

      // Se demorou mais que maxIntervalMs entre uma tecla e outra, limpa o buffer anterior
      if (now - lastKeyTimeRef.current > maxIntervalMs) {
        bufferRef.current = "";
      }
      lastKeyTimeRef.current = now;

      if (event.key === "Enter") {
        if (bufferRef.current.length >= minLength) {
          event.preventDefault();
          const scannedCode = bufferRef.current;
          bufferRef.current = "";
          onScan(scannedCode);
        } else {
          bufferRef.current = "";
        }
        return;
      }

      // Acumula apenas caracteres imprimíveis (ignora Shift, Control, Alt, Tab, etc.)
      if (event.key.length === 1 && !event.ctrlKey && !event.altKey && !event.metaKey) {
        bufferRef.current += event.key;
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [onScan, enabled, minLength, maxIntervalMs]);
}