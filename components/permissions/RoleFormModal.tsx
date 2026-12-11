"use client";

import React from "react";
import { LuX, LuLoader, LuCheck } from "react-icons/lu";
import { CustomSelect } from "@/components";
import {
  PermissionItem,
  PermissionModuleGroup,
  RoleFormData,
  RoleFormErrors,
  SelectedRoleItem,
} from "@/types/permission";

export interface RoleFormSelectOption {
  value: string;
  label: string;
  code?: string | null;
  color?: string | null;
}

export interface RoleFormModalProps {
  open: boolean;
  editingRole: SelectedRoleItem | null;
  formData: RoleFormData;
  formErrors: RoleFormErrors;
  statusOptions: RoleFormSelectOption[];
  permissionsCatalog: PermissionItem[];
  permissionsGrouped: PermissionModuleGroup[];
  loadingCatalog: boolean;
  loadingRoleDetail: boolean;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onFieldChange: <K extends keyof RoleFormData>(
    field: K,
    value: RoleFormData[K]
  ) => void;
  onTogglePermission: (code: string) => void;
  onToggleModulePermissions: (codes: string[], checked: boolean) => void;
}

export function RoleFormModal({
  open,
  editingRole,
  formData,
  formErrors,
  statusOptions,
  permissionsCatalog,
  permissionsGrouped,
  loadingCatalog,
  loadingRoleDetail,
  submitting,
  error,
  onClose,
  onSubmit,
  onFieldChange,
  onTogglePermission,
  onToggleModulePermissions,
}: RoleFormModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-surface border border-borderSubtle rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden text-primary"
      >
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-primary">
              {editingRole
                ? `Editar Perfil: ${editingRole.name}`
                : "Novo Perfil de Acesso"}
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Defina o perfil e selecione as permissões por módulo
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {loadingRoleDetail && (
            <div className="flex items-center gap-2 text-xs text-secondary">
              <LuLoader className="w-3.5 h-3.5 animate-spin" />
              <span>Sincronizando permissões do perfil...</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
            <div className="sm:col-span-5">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                Nome do Perfil *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => onFieldChange("name", e.target.value)}
                placeholder="Ex: Supervisor de Portaria"
                className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
              {formErrors.name && (
                <p className="text-[11px] text-rose-500 mt-1">
                  {formErrors.name}
                </p>
              )}
            </div>

            <div className="sm:col-span-4">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                Código *
              </label>
              <input
                type="text"
                disabled={Boolean(editingRole?.is_system)}
                value={formData.code}
                onChange={(e) => onFieldChange("code", e.target.value)}
                placeholder="SUPERVISOR"
                className="w-full h-10 px-3 text-xs font-mono bg-subtle border border-borderSubtle rounded-xl text-primary disabled:opacity-60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
              {formErrors.code && (
                <p className="text-[11px] text-rose-500 mt-1">
                  {formErrors.code}
                </p>
              )}
            </div>

            <div className="sm:col-span-3">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                Status
              </label>
              <CustomSelect
                options={statusOptions}
                value={formData.status_id}
                disabled={Boolean(editingRole?.is_system)}
                onChange={(val) => onFieldChange("status_id", val)}
              />
            </div>

            <div className="sm:col-span-12">
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                Descrição
              </label>
              <input
                type="text"
                value={formData.description}
                onChange={(e) => onFieldChange("description", e.target.value)}
                placeholder="Descreva as responsabilidades deste perfil..."
                className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-primary">
                Permissões ({formData.permission_codes.length} selecionadas)
              </span>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() =>
                    onFieldChange(
                      "permission_codes",
                      permissionsCatalog.map((p) => p.code)
                    )
                  }
                  className="text-badge-text font-semibold hover:underline cursor-pointer"
                >
                  Marcar todas
                </button>
                <span className="text-secondary">·</span>
                <button
                  type="button"
                  onClick={() => onFieldChange("permission_codes", [])}
                  className="text-secondary hover:text-primary font-semibold hover:underline cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            </div>

            {loadingCatalog ? (
              <div className="py-6 text-center text-xs text-secondary">
                Carregando catálogo de permissões...
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {permissionsGrouped.map((group) => {
                  const moduleCodes = group.permissions.map((p) => p.code);
                  const allChecked =
                    moduleCodes.length > 0 &&
                    moduleCodes.every((code) =>
                      formData.permission_codes.includes(code)
                    );

                  return (
                    <div
                      key={group.module}
                      className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2.5"
                    >
                      <div className="flex items-center justify-between border-b border-borderSubtle pb-2">
                        <span className="text-xs font-bold text-primary">
                          {group.module_label}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleModulePermissions(moduleCodes, !allChecked)
                          }
                          className="text-[11px] font-semibold text-badge-text hover:underline cursor-pointer"
                        >
                          {allChecked ? "Desmarcar" : "Marcar módulo"}
                        </button>
                      </div>

                      <div className="space-y-2">
                        {group.permissions.map((perm) => {
                          const checked = formData.permission_codes.includes(
                            perm.code
                          );
                          return (
                            <label
                              key={perm.public_id}
                              className="flex items-start gap-2.5 cursor-pointer select-none"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onTogglePermission(perm.code)}
                                className="mt-0.5 rounded border-borderSubtle text-brand focus:ring-brand cursor-pointer"
                              />
                              <div className="leading-tight">
                                <p className="text-xs font-medium text-primary">
                                  {perm.name}
                                </p>
                                <p className="text-[10px] font-mono text-secondary mt-0.5">
                                  {perm.code}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-borderSubtle bg-subtle/50 flex justify-end gap-2 text-xs">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="px-3.5 py-2 font-semibold text-secondary hover:text-primary bg-surface border border-borderSubtle rounded-xl transition cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 bg-hef-gradient hover:opacity-95 text-white font-bold px-4 py-2 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <LuLoader className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LuCheck className="w-3.5 h-3.5" />
            )}
            Salvar Perfil
          </button>
        </div>
      </form>
    </div>
  );
}