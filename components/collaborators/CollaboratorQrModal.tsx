"use client";

import React, { useMemo } from "react";
import { LuLoaderCircle, LuPrinter, LuQrCode, LuX } from "react-icons/lu";
import { CollaboratorRowItem } from "@/hooks/useCollaborators";
import { SelectedUserItem } from "@/types/user";
import { formatCpf } from "@/utils/format";

export type CollaboratorQrModalTarget =
  | CollaboratorRowItem
  | SelectedUserItem
  | null;

export interface CollaboratorQrModalProps {
  collaborator: CollaboratorQrModalTarget;
  loading?: boolean;
  onClose: () => void;
}

function isCollaboratorRowItem(
  item: NonNullable<CollaboratorQrModalTarget>
): item is CollaboratorRowItem {
  return "registrationNumber" in item;
}

function normalizeQrImageSrc(raw?: string | null): string | null {
  const value = (raw || "").trim();
  if (!value) return null;
  if (
    value.startsWith("data:image/") ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("/")
  ) {
    return value;
  }
  return `data:image/png;base64,${value}`;
}

function extractQrRaw(
  item: NonNullable<CollaboratorQrModalTarget>
): string | null {
  if (!isCollaboratorRowItem(item) && item.qr_code) {
    return item.qr_code;
  }
  return null;
}

function extractCollaboratorFields(
  item: NonNullable<CollaboratorQrModalTarget>
) {
  if (isCollaboratorRowItem(item)) {
    return {
      registrationNumber: item.registrationNumber,
      documentNumber: item.documentNumber ?? "",
      departmentName: item.departmentName,
      jobTitle: item.jobTitle,
    };
  }

  return {
    registrationNumber: item.registration_number,
    documentNumber:
      item.document_number ?? item.requester?.document_number ?? "",
    departmentName: item.department_name ?? item.requester?.department_name,
    jobTitle:
      item.job_name ??
      item.job_title ??
      item.requester?.job_name ??
      item.requester?.job_title,
  };
}

export function CollaboratorQrModal({
  collaborator,
  loading = false,
  onClose,
}: CollaboratorQrModalProps) {
  const qrSrc = useMemo(() => {
    if (!collaborator) return null;
    return normalizeQrImageSrc(extractQrRaw(collaborator));
  }, [collaborator]);

  if (!collaborator) return null;

  const { registrationNumber, documentNumber, departmentName, jobTitle } =
    extractCollaboratorFields(collaborator);

  const formattedCpf = formatCpf(documentNumber);
  const cleanReg = String(registrationNumber ?? "").trim();
  const hasRegistration = Boolean(cleanReg) && cleanReg !== "—";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-surface border border-borderSubtle rounded-2xl shadow-xl overflow-hidden text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LuQrCode className="w-4 h-4 text-brand" />
            <h3 className="text-sm font-bold text-primary">
              QR Code do Colaborador
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Fechar"
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle transition cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        {/* Cartão de Identificação */}
        <div className="p-6 flex flex-col items-center text-center space-y-4">
          {loading && !qrSrc ? (
            <div className="w-48 h-48 rounded-2xl bg-subtle border border-borderSubtle flex flex-col items-center justify-center gap-2 text-xs text-secondary">
              <LuLoaderCircle className="w-6 h-6 animate-spin text-brand" />
              <span>Gerando QR Code...</span>
            </div>
          ) : qrSrc ? (
            <div className="p-3.5 bg-white rounded-2xl border border-slate-200 shadow-xs">
              <img
                src={qrSrc}
                alt={`QR Code de ${collaborator.name}`}
                className="w-48 h-48 object-contain block"
              />
            </div>
          ) : (
            <div className="p-6 rounded-xl bg-subtle border border-borderSubtle text-xs text-secondary">
              Nenhum QR Code retornado pela API para este colaborador.
            </div>
          )}

          <div className="space-y-1 w-full">
            <p className="text-sm font-bold text-primary leading-snug">
              {collaborator.name}
            </p>
            {(departmentName || jobTitle) && (
              <p className="text-xs text-secondary">
                {[departmentName, jobTitle].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>

          {(hasRegistration || formattedCpf) && (
            <div className="w-full p-3 rounded-xl bg-subtle border border-borderSubtle flex items-center justify-between text-xs gap-2">
              {hasRegistration && (
                <span className="text-secondary">Mat. {cleanReg}</span>
              )}
              {formattedCpf && (
                <span className="font-mono font-bold text-badge-text ml-auto">
                  CPF: {formattedCpf}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Rodapé */}
        <div className="px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex items-center justify-end gap-2">
          {qrSrc && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-brand text-white hover:opacity-95 transition cursor-pointer"
            >
              <LuPrinter className="w-3.5 h-3.5" />
              Imprimir
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-borderSubtle text-secondary hover:text-primary transition cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}