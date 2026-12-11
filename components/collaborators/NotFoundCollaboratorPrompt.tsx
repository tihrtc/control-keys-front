"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LuUserPlus, LuTriangleAlert, LuX } from "react-icons/lu";
import {
  CollaboratorFormInitialValues,
  CollaboratorFormModal,
} from "@/components";
import { UserItem } from "@/types/user";
import { onlyDigits } from "@/utils/format";

interface NotFoundCollaboratorPromptProps {
  searchedTerm: string | null;
  onDismiss: () => void;
  onCollaboratorCreated: (user: UserItem) => void;
}

export function NotFoundCollaboratorPrompt({
  searchedTerm,
  onDismiss,
  onCollaboratorCreated,
}: NotFoundCollaboratorPromptProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    if (searchedTerm && typeof document !== "undefined") {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    }
  }, [searchedTerm]);

  const initialValues = useMemo<CollaboratorFormInitialValues>(() => {
    if (!searchedTerm) return {};
    const digits = onlyDigits(searchedTerm);
    return {
      registration_number: digits.length === 11 ? "" : searchedTerm.trim(),
      document_number: digits.length === 11 ? digits : "",
    };
  }, [searchedTerm]);

  if (!searchedTerm) return null;

  const handleCloseAll = () => {
    setShowCreateForm(false);
    onDismiss();
  };

  if (showCreateForm) {
    return (
      <CollaboratorFormModal
        isOpen={true}
        onClose={handleCloseAll}
        initialValues={initialValues}
        submitLabel="Cadastrar Colaborador"
        zIndexClass="z-100"
        onSuccess={(created) => {
          setShowCreateForm(false);
          onCollaboratorCreated(created);
        }}
      />
    );
  }

  return (
    <div
      className="fixed inset-0 z-100 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      onClick={handleCloseAll}
    >
      <div
        className="w-full max-w-md bg-surface border border-borderSubtle rounded-2xl shadow-2xl overflow-hidden text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <div className="flex items-center gap-2 text-amber-500">
            <LuTriangleAlert className="w-4 h-4" />
            <h3 className="text-sm font-bold text-primary">
              Colaborador não encontrado
            </h3>
          </div>
          <button
            type="button"
            onClick={handleCloseAll}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3 text-xs">
          <p className="text-secondary leading-relaxed">
            O identificador{" "}
            <span className="font-mono font-bold text-primary">
              {searchedTerm}
            </span>{" "}
            não foi localizado no banco local nem no gateway SSO.
          </p>
          <p className="text-primary font-medium">
            Deseja cadastrar este colaborador agora para continuar a
            movimentação?
          </p>
        </div>

        <div className="px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleCloseAll}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-surface border border-borderSubtle text-secondary hover:text-primary cursor-pointer"
          >
            Não, cancelar
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white hover:opacity-95 cursor-pointer"
          >
            <LuUserPlus className="w-3.5 h-3.5" />
            Sim, cadastrar colaborador
          </button>
        </div>
      </div>
    </div>
  );
}