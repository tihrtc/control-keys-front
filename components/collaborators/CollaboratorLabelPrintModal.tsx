"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  LuPrinter,
  LuX,
  LuTag,
  LuQrCode,
  LuRefreshCw,
  LuWifi,
  LuMonitor,
} from "react-icons/lu";
import { usePrinters } from "@/hooks/usePrinters";
import { CollaboratorRowItem } from "@/hooks/useCollaborators";
import { UserItem } from "@/types/user";
import { formatCpf, onlyDigits } from "@/utils/format";

export type LabelSize = "50x30" | "60x40" | "80x50";

export type LabelCollaboratorTarget = UserItem | CollaboratorRowItem;

interface CollaboratorLabelPrintModalProps {
  isOpen: boolean;
  collaborator: LabelCollaboratorTarget | null;
  qrCodeBase64?: string | null;
  loading?: boolean;
  onClose: () => void;
}

const STORAGE_IP_KEY = "control_keys_zebra_ip";
const STORAGE_MODE_KEY = "control_keys_print_mode";

type PrintMode = "ip" | "browser";

const LABEL_DIMENSIONS: Record<
  LabelSize,
  { width: string; height: string; qrSize: string }
> = {
  "50x30": {
    width: "50mm",
    height: "30mm",
    qrSize: "21mm",
  },
  "60x40": {
    width: "60mm",
    height: "40mm",
    qrSize: "27mm",
  },
  "80x50": {
    width: "80mm",
    height: "50mm",
    qrSize: "34mm",
  },
};

function normalizeBase64Image(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("data:image/")) {
    return trimmed;
  }
  return `data:image/png;base64,${trimmed}`;
}

export function CollaboratorLabelPrintModal({
  isOpen,
  collaborator,
  qrCodeBase64,
  loading = false,
  onClose,
}: CollaboratorLabelPrintModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [labelSize, setLabelSize] = useState<LabelSize>("50x30");
  const [printMode, setPrintMode] = useState<PrintMode>("ip");
  const [printerIp, setPrinterIp] = useState<string>("");
  const [localError, setLocalError] = useState<string | null>(null);

  const {
    printing,
    printError,
    successMessage,
    printCollaboratorLabel,
    clearFeedback,
  } = usePrinters({ autoLoadSystemPrinters: false });

  const wasOpenRef = useRef<boolean>(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Carrega o último IP e modo salvos no cache local ao abrir o modal
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setLocalError(null);
      clearFeedback();

      if (typeof window !== "undefined") {
        const savedIp = window.localStorage.getItem(STORAGE_IP_KEY) ?? "";
        const savedMode =
          (window.localStorage.getItem(STORAGE_MODE_KEY) as PrintMode) || "ip";
        setPrinterIp(savedIp);
        setPrintMode(savedMode === "browser" ? "browser" : "ip");
      }
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, clearFeedback]);

  const handleIpChange = (value: string) => {
    setPrinterIp(value);
    setLocalError(null);
    clearFeedback();
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_IP_KEY, value.trim());
    }
  };

  const handleModeChange = (mode: PrintMode) => {
    setPrintMode(mode);
    setLocalError(null);
    clearFeedback();
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_MODE_KEY, mode);
    }
  };

  if (!isMounted || !isOpen || !collaborator) return null;

  const rawUser = collaborator as unknown as Record<string, unknown>;
  const requesterObj = rawUser.requester as Record<string, unknown> | undefined;

  const collaboratorPublicId = String(
    (rawUser.public_id as string | undefined) ??
      (rawUser.publicId as string | undefined) ??
      ""
  ).trim();

  const rawCpf = onlyDigits(
    (rawUser.document_number as string | undefined) ??
      (rawUser.documentNumber as string | undefined) ??
      (requesterObj?.document_number as string | undefined) ??
      ""
  );

  const rawRegistration = String(
    (rawUser.registration_number as string | undefined) ??
      (rawUser.registrationNumber as string | undefined) ??
      ""
  ).trim();
  const registration = rawRegistration === "—" ? "" : rawRegistration;

  const rawDepartment = String(
    (rawUser.department_name as string | undefined) ??
      (rawUser.departmentName as string | undefined) ??
      (requesterObj?.department_name as string | undefined) ??
      ""
  ).trim();
  const department = rawDepartment === "—" ? "" : rawDepartment;

  const resolvedQrSrc = normalizeBase64Image(
    qrCodeBase64 ??
      (rawUser.qrcode_base64 as string | undefined) ??
      (rawUser.qr_code_base64 as string | undefined) ??
      (rawUser.qrCodeBase64 as string | undefined) ??
      (rawUser.qr_code as string | undefined) ??
      (rawUser.qrcode as string | undefined)
  );

  const dim = LABEL_DIMENSIONS[labelSize];
  const activeError = localError ?? printError;

  const handlePrint = () => {
    if (!resolvedQrSrc || loading || printing) return;
    setLocalError(null);
    clearFeedback();

    if (printMode === "browser") {
      window.print();
      return;
    }

    const cleanIp = printerIp.trim();
    const ipv4Regex = /^(?:\d{1,3}\.){3}\d{1,3}$/;
    if (!cleanIp || !ipv4Regex.test(cleanIp)) {
      setLocalError(
        "Informe o endereço IP válido da Zebra (ex: 192.168.3.50)."
      );
      return;
    }

    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_IP_KEY, cleanIp);
    }

    printCollaboratorLabel({
      printer_name: cleanIp,
      label_size: labelSize,
      copies: 1,
      collaborator_public_id: collaboratorPublicId || null,
      collaborator_name: collaborator.name,
      registration_number: registration || null,
      cpf: rawCpf.length === 11 ? formatCpf(rawCpf) : null,
      department_name: department || null,
    });
  };

  return createPortal(
    <>
      <style>{`
        @media print {
          @page {
            size: ${dim.width} ${dim.height};
            margin: 0;
          }

          body * {
            visibility: hidden !important;
          }

          #thermal-collaborator-label,
          #thermal-collaborator-label * {
            visibility: visible !important;
          }

          #thermal-collaborator-label {
            position: fixed !important;
            left: 0 !important;
            top: 0 !important;
            width: ${dim.width} !important;
            height: ${dim.height} !important;
            margin: 0 !important;
            padding: 2mm 3mm !important;
            background: #ffffff !important;
            color: #000000 !important;
            box-shadow: none !important;
            border: none !important;
            border-radius: 0 !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            justify-content: space-between !important;
            gap: 2mm !important;
            overflow: hidden !important;
            z-index: 999999 !important;
          }
        }
      `}</style>

      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      >
        <div
          className="w-full max-w-md rounded-2xl bg-surface border border-borderSubtle shadow-2xl p-6 text-primary"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Cabeçalho */}
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-borderSubtle">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-badge-bg border border-brand/25 flex items-center justify-center text-brand">
                <LuTag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-bold text-primary">
                  Imprimir Etiqueta do Colaborador
                </h3>
                <p className="text-xs text-secondary">
                  Informe o IP da Zebra na rede ou imprima pelo navegador
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle transition cursor-pointer"
              aria-label="Fechar"
            >
              <LuX className="w-4 h-4" />
            </button>
          </div>

          {/* Modo de Impressão + Campo Direto de IP */}
          <div className="mt-4 space-y-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1.5">
                Destino da Impressão *
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleModeChange("ip")}
                  disabled={printing}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    printMode === "ip"
                      ? "bg-brand text-white border-brand shadow-xs"
                      : "bg-subtle text-secondary border-borderSubtle hover:text-primary"
                  }`}
                >
                  <LuWifi className="w-3.5 h-3.5" />
                  Zebra via IP (Rede)
                </button>

                <button
                  type="button"
                  onClick={() => handleModeChange("browser")}
                  disabled={printing}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    printMode === "browser"
                      ? "bg-brand text-white border-brand shadow-xs"
                      : "bg-subtle text-secondary border-borderSubtle hover:text-primary"
                  }`}
                >
                  <LuMonitor className="w-3.5 h-3.5" />
                  Navegador (USB/SO)
                </button>
              </div>
            </div>

            {printMode === "ip" && (
              <div>
                <label
                  htmlFor="zebra-ip-input"
                  className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1.5"
                >
                  Endereço IP da Impressora Zebra *
                </label>
                <input
                  id="zebra-ip-input"
                  type="text"
                  inputMode="decimal"
                  value={printerIp}
                  onChange={(e) => handleIpChange(e.target.value)}
                  disabled={printing}
                  placeholder="Ex: 192.168.3.50"
                  className="w-full h-10 px-3.5 rounded-xl bg-subtle border border-borderSubtle text-sm font-medium text-primary placeholder:text-secondary focus:outline-none focus:border-brand transition"
                />
                <p className="mt-1 text-[11px] text-secondary">
                  O IP digitado fica salvo automaticamente no cache deste
                  navegador.
                </p>
              </div>
            )}
          </div>

          {/* Seletor de tamanho da etiqueta */}
          <div className="mt-4">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1.5">
              Tamanho da Etiqueta Térmica
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(LABEL_DIMENSIONS) as LabelSize[]).map((sizeKey) => (
                <button
                  key={sizeKey}
                  type="button"
                  onClick={() => setLabelSize(sizeKey)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    labelSize === sizeKey
                      ? "bg-brand text-white border-brand shadow-xs"
                      : "bg-subtle text-secondary border-borderSubtle hover:text-primary"
                  }`}
                >
                  {sizeKey.replace("x", " × ")} mm
                </button>
              ))}
            </div>
          </div>

          {/* Pré-visualização da Etiqueta */}
          <div className="mt-5 p-6 rounded-xl bg-subtle border border-dashed border-borderSubtle flex items-center justify-center">
            <div
              id="thermal-collaborator-label"
              style={{
                width: dim.width,
                height: dim.height,
              }}
              className="bg-white text-black border border-slate-300 rounded-md px-2.5 py-2 shadow-sm flex flex-row items-center justify-between gap-2 select-none overflow-hidden"
            >
              <div
                style={{ width: dim.qrSize, height: dim.qrSize }}
                className="shrink-0 flex items-center justify-center bg-white"
              >
                {loading ? (
                  <div className="w-full h-full border border-dashed border-neutral-300 flex items-center justify-center">
                    <LuRefreshCw className="w-4 h-4 text-neutral-500 animate-spin" />
                  </div>
                ) : resolvedQrSrc ? (
                  <img
                    src={resolvedQrSrc}
                    alt={`QR Code de ${collaborator.name}`}
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="w-full h-full border border-dashed border-neutral-400 flex flex-col items-center justify-center text-[7px] text-neutral-500 text-center p-0.5">
                    <LuQrCode className="w-4 h-4 mb-0.5" />
                    Sem QR
                  </div>
                )}
              </div>

              <div className="flex-1 min-w-0 text-left leading-snug space-y-0.5">
                <p className="text-[10px] font-extrabold uppercase tracking-tight line-clamp-2 text-black">
                  {collaborator.name}
                </p>

                {registration && (
                  <p className="text-[8.5px] font-bold text-black truncate">
                    Mat: {registration}
                  </p>
                )}

                {rawCpf.length === 11 && (
                  <p className="text-[8px] font-medium text-neutral-800 truncate">
                    CPF: {formatCpf(rawCpf)}
                  </p>
                )}

                {department && (
                  <p className="text-[7.5px] uppercase text-neutral-600 truncate">
                    {department}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Feedback de sucesso ou erro de impressão */}
          {successMessage && !activeError && (
            <div className="mt-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-3.5 py-2 text-xs text-emerald-600 dark:text-emerald-400">
              {successMessage}
            </div>
          )}

          {activeError && (
            <div className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2 text-xs text-rose-600 dark:text-rose-400">
              {activeError}
            </div>
          )}

          {/* Ações */}
          <div className="mt-6 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={printing}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-subtle hover:bg-badge-bg text-secondary hover:text-primary border border-borderSubtle transition cursor-pointer disabled:opacity-50"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={handlePrint}
              disabled={!resolvedQrSrc || loading || printing}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient hover:opacity-95 text-white shadow-xs flex items-center gap-2 transition cursor-pointer disabled:opacity-50"
            >
              <LuPrinter className="w-4 h-4" />
              {loading
                ? "Carregando QR..."
                : printing
                ? "Enviando..."
                : "Imprimir Etiqueta"}
            </button>
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}