"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  LuKeyRound,
  LuArrowUpRight,
  LuArrowDownLeft,
  LuCheck,
  LuUser,
  LuShieldCheck,
  LuFileText,
  LuRefreshCw,
} from "react-icons/lu";
import { CustomSelect } from "@/components";
import { useAccessControl } from "@/hooks/useAccessControl";
import { OperationMode } from "@/hooks/useKeyMovements";
import { BoardKeyItem, KeyMovementFormErrors } from "@/types/keyMovement";
import { CommonKeyOption } from "@/types/common";
import { UserItem } from "@/types/user";
import { SelectOption } from "@/types/shared";
import { isIncompleteCpf } from "@/utils/format";

export interface MovementFormCardProps {
  operationMode: OperationMode;
  loading: boolean;
  lookupLoading: boolean;
  submitting: boolean;
  keySelectOptions: SelectOption[];
  selectedKeyCodes: string[];
  userSelectOptions: SelectOption[];
  activeUserPublicId: string;
  activeNotes: string;
  formErrors: KeyMovementFormErrors;
  feedbackMessage: string | null;
  boardKeys: BoardKeyItem[];
  commonKeys: CommonKeyOption[];
  users: UserItem[];
  currentOperator: UserItem | null;
  onRefresh: () => void;
  onSwitchMode: (mode: OperationMode) => void;
  onKeySelectChange: (codes: string[]) => void;
  onUserSelectChange: (publicId: string) => void;
  onUserSearchChange: (term: string) => void;
  onNotesChange: (notes: string) => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
}

export function MovementFormCard({
  operationMode,
  loading,
  lookupLoading,
  submitting,
  keySelectOptions,
  selectedKeyCodes,
  userSelectOptions,
  activeUserPublicId,
  activeNotes,
  formErrors,
  feedbackMessage,
  boardKeys,
  commonKeys,
  users,
  currentOperator,
  onRefresh,
  onSwitchMode,
  onKeySelectChange,
  onUserSelectChange,
  onUserSearchChange,
  onNotesChange,
  onSubmit,
}: MovementFormCardProps) {
  const [userSearchTerm, setUserSearchTerm] = useState("");
  const { hasPermission, isAdmin, isAuthenticated } = useAccessControl();

  const requiredPermission =
    operationMode === "CHECKOUT" ? "movements.checkout" : "movements.checkin";
  const canConfirmMovement = hasPermission(requiredPermission);
  const isSubmitDisabled = submitting || !canConfirmMovement;

  useEffect(() => {
    console.log("[MovementFormCard] Permissão do botão:", {
      operationMode,
      requiredPermission,
      isAuthenticated,
      isAdmin,
      canConfirmMovement,
      submitting,
      isSubmitDisabled,
    });
  }, [
    operationMode,
    requiredPermission,
    isAuthenticated,
    isAdmin,
    canConfirmMovement,
    submitting,
    isSubmitDisabled,
  ]);

  const handleUserSearch = useCallback(
    (term: string) => {
      setUserSearchTerm(term);
      onUserSearchChange(term);
    },
    [onUserSearchChange]
  );

  const selectedKeysDetails = useMemo(() => {
    return selectedKeyCodes.map((code) => {
      const foundBoard = boardKeys.find(
        (k) => k.identifier_code.toLowerCase() === code.toLowerCase()
      );
      if (foundBoard) {
        const loc = [foundBoard.block_name, foundBoard.floor_name]
          .filter(Boolean)
          .join(" · ");
        return {
          code: foundBoard.identifier_code,
          room: foundBoard.room_name,
          location: loc,
        };
      }

      const foundCommon = commonKeys.find(
        (k) => k.code.toLowerCase() === code.toLowerCase()
      );
      if (foundCommon) {
        const loc = [foundCommon.bloco, foundCommon.andar]
          .filter(Boolean)
          .join(" · ");
        return {
          code: foundCommon.code,
          room: foundCommon.nome,
          location: loc,
        };
      }

      return { code, room: "", location: "" };
    });
  }, [selectedKeyCodes, boardKeys, commonKeys]);

  const selectedCollaborator = useMemo(
    () => users.find((u) => u.public_id === activeUserPublicId) ?? null,
    [users, activeUserPublicId]
  );

  const hasValidationError = Boolean(
    formErrors.key_public_id ||
      formErrors.requester_user_public_id ||
      formErrors.return_user_public_id
  );

  const isErrorFeedback =
    Boolean(feedbackMessage) &&
    (hasValidationError ||
      /erro|falha|não foi possível|não encontrad|inválid|obrigatóri|selecione|indisponível|aberto/i.test(
        feedbackMessage ?? ""
      ));

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    e.stopPropagation();
    console.log("[MovementFormCard] Submit disparado:", {
      requiredPermission,
      canConfirmMovement,
      isSubmitDisabled,
    });
    if (!canConfirmMovement) {
      console.warn("[MovementFormCard] Bloqueado por falta de permissão:", requiredPermission);
      return;
    }
    onSubmit(e);
  };

  return (
    <section className="lg:col-span-5 bg-surface border border-borderSubtle rounded-2xl overflow-hidden shadow-sm">
      <div className="bg-hef-gradient dark:bg-hef-gradient-dark p-5 text-white flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
            Portaria / Claviculário
          </p>
          <h2 className="text-lg font-bold mt-0.5">Nova Movimentação</h2>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          title="Atualizar dados"
          className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition cursor-pointer disabled:opacity-50"
        >
          <LuRefreshCw
            className={`w-4 h-4 ${loading ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      <form onSubmit={handleFormSubmit} noValidate className="p-5 space-y-4">
        {/* Abas Retirada / Devolução */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-subtle border border-borderSubtle">
          <button
            type="button"
            onClick={() => onSwitchMode("CHECKOUT")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              operationMode === "CHECKOUT"
                ? "bg-brand text-white shadow-xs"
                : "text-secondary hover:text-primary"
            }`}
          >
            <LuArrowUpRight className="w-4 h-4" />
            Retirada
          </button>

          <button
            type="button"
            onClick={() => onSwitchMode("CHECKIN")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-bold uppercase tracking-wider transition cursor-pointer ${
              operationMode === "CHECKIN"
                ? "bg-emerald-600 text-white shadow-xs"
                : "text-secondary hover:text-primary"
            }`}
          >
            <LuArrowDownLeft className="w-4 h-4" />
            Devolução
          </button>
        </div>

        {/* Multiselect de Chaves */}
        <div>
          <CustomSelect
            multiple
            searchable
            disabled={submitting}
            label="CHAVE / SALA *"
            options={keySelectOptions}
            value={selectedKeyCodes}
            onChange={onKeySelectChange}
            placeholder={
              operationMode === "CHECKOUT"
                ? "Selecione uma ou mais chaves disponíveis..."
                : "Selecione uma ou mais chaves em uso..."
            }
            emptyMessage={
              operationMode === "CHECKOUT"
                ? "Nenhuma chave disponível no momento"
                : "Nenhuma chave em uso no momento"
            }
            searchPlaceholder="Pesquisar código, sala ou bloco..."
            noResultsMessage="Nenhuma chave encontrada"
          />
          {formErrors.key_public_id && (
            <p className="text-xs text-rose-500 mt-1">
              {formErrors.key_public_id}
            </p>
          )}
        </div>

        {/* Seletor de Colaborador */}
        <div>
          <CustomSelect
            searchable
            loading={lookupLoading}
            disabled={submitting}
            label={
              operationMode === "CHECKOUT"
                ? "SOLICITANTE (MATRÍCULA / NOME) *"
                : "QUEM ESTÁ DEVOLVENDO *"
            }
            options={userSelectOptions}
            value={activeUserPublicId}
            onChange={onUserSelectChange}
            onSearchChange={handleUserSearch}
            placeholder="Selecione ou digite a matrícula / CPF..."
            searchPlaceholder="Pesquisar por matrícula, nome, CPF ou setor..."
            noResultsMessage={
              isIncompleteCpf(userSearchTerm)
                ? "Continue digitando (matrícula ou 11 dígitos do CPF)..."
                : "Nenhum colaborador encontrado"
            }
          />
          {(formErrors.requester_user_public_id ||
            formErrors.return_user_public_id) && (
            <p className="text-xs text-rose-500 mt-1">
              {formErrors.requester_user_public_id ||
                formErrors.return_user_public_id}
            </p>
          )}
        </div>

        {/* Observações */}
        <div>
          <label className="block text-xs font-medium text-secondary uppercase tracking-wider mb-1.5">
            Observações / Descrição
          </label>
          <textarea
            rows={2}
            disabled={submitting}
            value={activeNotes}
            onChange={(e) => onNotesChange(e.target.value)}
            placeholder="Ex: Manutenção preventiva, plantão noturno..."
            className="w-full px-3.5 py-2.5 text-sm bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 resize-none"
          />
        </div>

        {/* Feedback de Leitura / Validação */}
        {feedbackMessage && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
              isErrorFeedback
                ? "bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400"
                : "bg-emerald-500/15 border-emerald-500/30 text-emerald-700 dark:text-emerald-300"
            }`}
          >
            {feedbackMessage}
          </div>
        )}

        {/* Resumo para Confirmação */}
        {(selectedKeysDetails.length > 0 || selectedCollaborator) && (
          <div className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2 text-xs">
            <p className="font-bold uppercase tracking-wider text-secondary text-[11px]">
              Resumo para Confirmação
            </p>

            <div className="flex items-center justify-between gap-2">
              <span className="text-secondary">Operação:</span>
              <span
                className={`font-bold ${
                  operationMode === "CHECKOUT"
                    ? "text-brand"
                    : "text-emerald-600 dark:text-emerald-400"
                }`}
              >
                {operationMode === "CHECKOUT"
                  ? `Retirada (${selectedKeysDetails.length} ${
                      selectedKeysDetails.length === 1 ? "chave" : "chaves"
                    })`
                  : `Devolução (${selectedKeysDetails.length} ${
                      selectedKeysDetails.length === 1 ? "chave" : "chaves"
                    })`}
              </span>
            </div>

            {selectedKeysDetails.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-borderSubtle/70">
                <span className="text-secondary flex items-center gap-1">
                  <LuKeyRound className="w-3.5 h-3.5" />
                  Chaves selecionadas:
                </span>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {selectedKeysDetails.map((item) => (
                    <span
                      key={item.code}
                      title={item.location || undefined}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-badge-bg text-badge-text border border-brand/30 font-mono font-semibold"
                    >
                      {item.code}
                      {item.room && (
                        <span className="font-sans font-normal text-[11px]">
                          — {item.room}
                        </span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {selectedCollaborator && (
              <div className="flex items-start justify-between gap-2 pt-1 border-t border-borderSubtle/70">
                <span className="text-secondary flex items-center gap-1 shrink-0">
                  <LuUser className="w-3.5 h-3.5" />
                  Colaborador:
                </span>
                <span className="font-semibold text-primary text-right">
                  {selectedCollaborator.name} (Mat.{" "}
                  {selectedCollaborator.registration_number})
                </span>
              </div>
            )}

            {currentOperator && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-secondary flex items-center gap-1">
                  <LuShieldCheck className="w-3.5 h-3.5" />
                  Operador:
                </span>
                <span className="font-medium text-primary">
                  {currentOperator.name}
                </span>
              </div>
            )}

            {activeNotes.trim() && (
              <div className="flex items-start justify-between gap-2">
                <span className="text-secondary flex items-center gap-1 shrink-0">
                  <LuFileText className="w-3.5 h-3.5" />
                  Observações:
                </span>
                <span className="text-primary text-right">
                  {activeNotes.trim()}
                </span>
              </div>
            )}
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitDisabled}
          title={
            !canConfirmMovement
              ? operationMode === "CHECKOUT"
                ? "Sem permissão para registrar retirada"
                : "Sem permissão para registrar devolução"
              : undefined
          }
          className={`w-full py-3 px-4 rounded-xl text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm transition ${
            !canConfirmMovement
              ? "bg-slate-400 dark:bg-slate-700 cursor-not-allowed opacity-60"
              : operationMode === "CHECKOUT"
              ? "bg-hef-gradient hover:opacity-95 cursor-pointer disabled:opacity-60"
              : "bg-emerald-600 hover:bg-emerald-700 cursor-pointer disabled:opacity-60"
          }`}
        >
          <LuCheck className="w-4 h-4" />
          {submitting
            ? "Processando..."
            : operationMode === "CHECKOUT"
            ? `Confirmar Retirada${
                selectedKeyCodes.length > 1
                  ? ` (${selectedKeyCodes.length} chaves)`
                  : ""
              }`
            : `Confirmar Devolução${
                selectedKeyCodes.length > 1
                  ? ` (${selectedKeyCodes.length} chaves)`
                  : ""
              }`}
        </button>
      </form>
    </section>
  );
}