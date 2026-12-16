"use client";

import React, { useEffect, useMemo, useState } from "react";
import { LuX } from "react-icons/lu";
import { CustomSelect, Input } from "@/components";
import { KeyFormErrors, SelectedKeyItem } from "@/types/key";
import { SelectOption } from "@/types/shared";

export type { KeyFormErrors };

export interface KeyFormData {
  identifier_code: string;
  key_number: string;
  room_name: string;
  block_public_id: string;
  floor_public_id: string;
  department_public_id: string;
  subdepartment_public_id: string;
  status_public_id: string;
  has_copy: boolean;
  notes: string;
}

interface KeyFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingKey?: SelectedKeyItem | null;
  formData: KeyFormData;
  formErrors?: KeyFormErrors;
  blockOptions: SelectOption[];
  floorOptions: SelectOption[];
  departmentOptions?: SelectOption[];
  subdepartmentOptions?: SelectOption[];
  statusOptions: SelectOption[];
  loadingFloors?: boolean;
  loadingDepartments?: boolean;
  loadingSubdepartments?: boolean;
  submitting?: boolean;
  loadingDetail?: boolean;
  error?: string | null;
  disableFloor?: boolean;
  hasFloors?: boolean;
  onFieldChange: <K extends keyof KeyFormData>(
    field: K,
    value: KeyFormData[K]
  ) => void;
  onCreateSubmit: (e: React.FormEvent) => void | Promise<void>;
  onUpdateSubmit: (e: React.FormEvent) => void | Promise<void>;
}

export function KeyFormModal({
  isOpen,
  onClose,
  editingKey = null,
  formData,
  formErrors = {},
  blockOptions,
  floorOptions,
  departmentOptions = [],
  subdepartmentOptions = [],
  statusOptions,
  loadingFloors = false,
  loadingDepartments = false,
  loadingSubdepartments = false,
  submitting = false,
  loadingDetail = false,
  error = null,
  onFieldChange,
  onCreateSubmit,
  onUpdateSubmit,
}: KeyFormModalProps) {
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLocalError(null);
    }
  }, [isOpen, editingKey]);

  const validStatusOptions = useMemo(() => {
    return (statusOptions || []).filter((opt) => {
      const label = (opt.label || "").trim().toLowerCase();
      const value = String(opt.value || "").trim().toUpperCase();
      return label !== "deletado" && label !== "delete" && value !== "DELETE";
    });
  }, [statusOptions]);

  const currentDepartmentId = formData.department_public_id || "";
  const currentSubdepartmentId = formData.subdepartment_public_id || "";

  // Garante que o valor atual em edição exista nas opções mesmo que a lista ainda esteja carregando
  const effectiveDepartmentOptions = useMemo<SelectOption[]>(() => {
    const list = Array.isArray(departmentOptions) ? [...departmentOptions] : [];
    if (
      currentDepartmentId &&
      !list.some((opt) => String(opt.value) === currentDepartmentId)
    ) {
      const fallbackLabel =
        (editingKey as (SelectedKeyItem & { department_name?: string }) | null)
          ?.department_name || currentDepartmentId;
      list.unshift({ value: currentDepartmentId, label: fallbackLabel });
    }
    return list;
  }, [departmentOptions, currentDepartmentId, editingKey]);

  const effectiveSubdepartmentOptions = useMemo<SelectOption[]>(() => {
    const list = Array.isArray(subdepartmentOptions)
      ? [...subdepartmentOptions]
      : [];
    if (
      currentSubdepartmentId &&
      !list.some((opt) => String(opt.value) === currentSubdepartmentId)
    ) {
      const fallbackLabel =
        (
          editingKey as
            | (SelectedKeyItem & { subdepartment_name?: string })
            | null
        )?.subdepartment_name || currentSubdepartmentId;
      list.unshift({ value: currentSubdepartmentId, label: fallbackLabel });
    }
    return list;
  }, [subdepartmentOptions, currentSubdepartmentId, editingKey]);

  if (!isOpen) return null;

  const isEditing = Boolean(editingKey);
  const isBusy = submitting || loadingDetail;
  const activeError = localError || error;
  const hasBlockSelected = Boolean(formData.block_public_id);
  const isFloorDisabled =
    !hasBlockSelected || loadingFloors || floorOptions.length === 0;

  const hasDepartmentSelected = Boolean(currentDepartmentId);
  const isSubdepartmentDisabled =
    (!hasDepartmentSelected && !currentSubdepartmentId) ||
    loadingSubdepartments ||
    effectiveSubdepartmentOptions.length === 0;

  const floorPlaceholder = !hasBlockSelected
    ? "Selecione um bloco primeiro..."
    : loadingFloors
      ? "Carregando andares..."
      : floorOptions.length === 0
        ? "Bloco sem andares"
        : "Selecione o andar...";

  const subdepartmentPlaceholder = !hasDepartmentSelected
    ? "Selecione um setor primeiro..."
    : loadingSubdepartments
      ? "Carregando subsetores..."
      : effectiveSubdepartmentOptions.length === 0
        ? "Setor sem subsetores"
        : "Opcional — selecione o subsetor...";

  const handleBlockChange = (val: string) => {
    const nextBlockId = val || "";
    onFieldChange("block_public_id", nextBlockId);
    if (nextBlockId !== formData.block_public_id) {
      onFieldChange("floor_public_id", "");
    }
  };

  const handleDepartmentChange = (val: string) => {
    const nextDepartmentId = val || "";
    onFieldChange("department_public_id", nextDepartmentId);
    if (nextDepartmentId !== currentDepartmentId) {
      onFieldChange("subdepartment_public_id", "");
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (!formData.room_name.trim()) {
      setLocalError("Informe a sala ou referência da chave.");
      return;
    }

    if (isEditing) {
      await onUpdateSubmit(e);
    } else {
      await onCreateSubmit(e);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-surface border border-borderSubtle rounded-2xl shadow-xl overflow-hidden text-primary"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <h3 className="text-sm font-bold text-primary">
            {isEditing
              ? `Editar Chave${editingKey?.identifier_code
                ? ` (${editingKey.identifier_code})`
                : ""
              }`
              : "Nova Chave"}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="p-5 space-y-4 text-xs">
          {activeError && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-600 dark:text-rose-400 font-medium">
              {activeError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Código Identificador
              </label>
              <Input
                type="text"
                value={formData.identifier_code}
                readOnly
                className="font-mono text-secondary bg-subtle/70"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Nº no Claviculário
              </label>
              <Input
                type="text"
                value={formData.key_number}
                onChange={(e) => onFieldChange("key_number", e.target.value)}
                placeholder="Ex: 14"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
              Sala / Referência *
            </label>
            <Input
              type="text"
              value={formData.room_name}
              onChange={(e) => onFieldChange("room_name", e.target.value)}
              placeholder="Ex: Consultório 1"
              autoFocus={!isEditing}
            />
            {formErrors.room_name && (
              <p className="text-[11px] text-rose-500 mt-1">
                {formErrors.room_name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Bloco
              </label>
              <CustomSelect
                searchable
                options={blockOptions}
                value={formData.block_public_id || ""}
                placeholder="Selecione o bloco..."
                onChange={handleBlockChange}
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Andar
              </label>
              <CustomSelect
                searchable
                disabled={isFloorDisabled}
                options={floorOptions}
                value={formData.floor_public_id || ""}
                placeholder={floorPlaceholder}
                onChange={(val: string) =>
                  onFieldChange("floor_public_id", val || "")
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Setor
              </label>
              <CustomSelect
                searchable
                disabled={loadingDepartments}
                options={effectiveDepartmentOptions}
                value={currentDepartmentId}
                placeholder={
                  loadingDepartments
                    ? "Carregando setores..."
                    : "Selecione o setor..."
                }
                onChange={handleDepartmentChange}
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Subsetor
              </label>
              <CustomSelect
                searchable
                disabled={isSubdepartmentDisabled}
                options={effectiveSubdepartmentOptions}
                value={currentSubdepartmentId}
                placeholder={subdepartmentPlaceholder}
                onChange={(val: string) =>
                  onFieldChange("subdepartment_public_id", val || "")
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
                Status
              </label>
              <CustomSelect
                options={validStatusOptions}
                value={formData.status_public_id || ""}
                placeholder="Selecione o status..."
                onChange={(val: string) =>
                  onFieldChange("status_public_id", val || "")
                }
              />
            </div>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.has_copy)}
                  onChange={(e) => onFieldChange("has_copy", e.target.checked)}
                  className="rounded border-borderSubtle text-brand focus:ring-brand"
                />
                <span>Possui cópia reserva</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block font-semibold uppercase tracking-wider text-secondary mb-1">
              Observações
            </label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => onFieldChange("notes", e.target.value)}
              placeholder="Observações adicionais..."
              className="w-full p-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
            />
          </div>

          <div className="pt-3 border-t border-borderSubtle flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-semibold bg-subtle text-secondary hover:text-primary border border-borderSubtle cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="px-4 py-2 rounded-xl font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 disabled:opacity-50 cursor-pointer"
            >
              {submitting
                ? "Salvando..."
                : isEditing
                  ? "Salvar Alterações"
                  : "Cadastrar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}