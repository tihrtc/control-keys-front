"use client";

import React from "react";
import { LuLoaderCircle, LuQrCode, LuX } from "react-icons/lu";
import {
  ActiveKeyBadge,
  CollaboratorRowItem,
} from "@/hooks/useCollaborators";
import { SelectedUserItem } from "@/types/user";
import {
  formatCpf,
  formatDateTime,
  formatRelativeDateTime,
} from "@/utils/format";

export type CollaboratorDetailsModalTarget =
  | CollaboratorRowItem
  | SelectedUserItem
  | null;

interface CollaboratorDetailsModalProps {
  collaborator: CollaboratorDetailsModalTarget;
  fallbackCollaborator?: CollaboratorRowItem | null;
  loading?: boolean;
  onClose: () => void;
  onOpenQr: (collaborator: CollaboratorRowItem) => void;
}

function isCollaboratorRowItem(
  item: NonNullable<CollaboratorDetailsModalTarget>
): item is CollaboratorRowItem {
  return "registrationNumber" in item;
}

export function CollaboratorDetailsModal({
  collaborator,
  fallbackCollaborator = null,
  loading = false,
  onClose,
  onOpenQr,
}: CollaboratorDetailsModalProps) {
  if (!collaborator && !fallbackCollaborator) return null;

  const primaryItem = collaborator ?? fallbackCollaborator!;
  const isRow = isCollaboratorRowItem(primaryItem);

  const name = primaryItem.name || "Colaborador";
  const rawRegistration = isRow
    ? primaryItem.registrationNumber
    : primaryItem.registration_number;
  const registrationNumber =
    String(rawRegistration ?? "").trim() || "—";

  const documentNumber = isRow
    ? primaryItem.documentNumber
    : primaryItem.document_number ??
      primaryItem.requester?.document_number ??
      fallbackCollaborator?.documentNumber ??
      null;

  const departmentName = isRow
    ? primaryItem.departmentName
    : primaryItem.department_name ??
      primaryItem.requester?.department_name ??
      fallbackCollaborator?.departmentName ??
      null;

  const jobTitle = isRow
    ? primaryItem.jobTitle
    : primaryItem.job_name ??
      primaryItem.job_title ??
      primaryItem.requester?.job_name ??
      primaryItem.requester?.job_title ??
      fallbackCollaborator?.jobTitle ??
      null;

  const phone = isRow
    ? primaryItem.phone
    : primaryItem.phone ??
      primaryItem.requester?.phone ??
      fallbackCollaborator?.phone ??
      null;

  const email = isRow
    ? primaryItem.email
    : primaryItem.email ??
      primaryItem.system_user?.email ??
      fallbackCollaborator?.email ??
      null;

  const statusName = isRow
    ? primaryItem.statusName
    : primaryItem.status_name ?? fallbackCollaborator?.statusName ?? null;

  const activeKeys: ActiveKeyBadge[] = isRow
    ? primaryItem.activeKeys
    : fallbackCollaborator?.activeKeys ?? [];

  const resolvedPublicId = isRow
    ? primaryItem.publicId
    : primaryItem.public_id;

  const qrTargetRow: CollaboratorRowItem = fallbackCollaborator ?? {
    id: resolvedPublicId || name,
    publicId: resolvedPublicId,
    registrationNumber,
    name,
    userType: isRow
      ? primaryItem.userType
      : primaryItem.user_type || "requester",
    statusName,
    departmentName,
    jobTitle,
    documentNumber,
    phone,
    email,
    activeKeys,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-borderSubtle rounded-2xl shadow-xl overflow-hidden text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-primary">
              Detalhes do Colaborador
            </h3>
            {loading && (
              <LuLoaderCircle className="w-3.5 h-3.5 animate-spin text-brand" />
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-secondary">Nome Completo</span>
              <p className="font-bold text-primary mt-0.5">{name}</p>
            </div>
            <div>
              <span className="text-secondary">Matrícula</span>
              <p className="font-mono font-bold text-primary mt-0.5">
                {registrationNumber}
              </p>
            </div>
            <div>
              <span className="text-secondary">CPF</span>
              <p className="font-mono text-primary mt-0.5">
                {formatCpf(documentNumber ?? "") || "—"}
              </p>
            </div>
            <div>
              <span className="text-secondary">Setor / Cargo</span>
              <p className="text-primary mt-0.5">
                {[departmentName, jobTitle].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
            {(phone || email || statusName) && (
              <>
                <div>
                  <span className="text-secondary">Contato</span>
                  <p className="text-primary mt-0.5">
                    {[phone, email].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-secondary">Situação Cadastral</span>
                  <p className="text-primary mt-0.5">{statusName || "—"}</p>
                </div>
              </>
            )}
          </div>

          <div className="pt-3 border-t border-borderSubtle space-y-2">
            <p className="font-bold text-secondary uppercase tracking-wider text-[11px]">
              Chaves em Posse ({activeKeys.length})
            </p>

            {activeKeys.length === 0 ? (
              <p className="text-secondary">
                Nenhuma chave retirada no momento.
              </p>
            ) : (
              <div className="space-y-1.5">
                {activeKeys.map((k) => (
                  <div
                    key={k.identifierCode}
                    className="p-2.5 rounded-xl bg-subtle border border-borderSubtle flex items-center justify-between"
                  >
                    <div>
                      <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {k.identifierCode}
                      </span>
                      {k.roomName && (
                        <span className="text-primary"> — {k.roomName}</span>
                      )}
                    </div>
                    {k.checkoutTime && (
                      <span className="text-[11px] text-secondary">
                        {formatRelativeDateTime(k.checkoutTime)} (
                        {formatDateTime(k.checkoutTime)})
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenQr(qrTargetRow);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-badge-bg text-badge-text border border-brand/30 hover:opacity-90 cursor-pointer"
          >
            <LuQrCode className="w-3.5 h-3.5" />
            Ver QR Code
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-surface border border-borderSubtle text-secondary hover:text-primary cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}