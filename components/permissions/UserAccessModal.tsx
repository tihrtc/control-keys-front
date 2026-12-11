"use client";

import React, { useState, useMemo } from "react";
import {
  LuX,
  LuCheck,
  LuLoader,
  LuShield,
  LuLayoutGrid,
  LuUserCheck,
} from "react-icons/lu";
import { CustomSelect } from "@/components";
import {
  PermissionModuleGroup,
  SelectedUserAccessItem,
  SystemUserAccessFormData,
} from "@/types/permission";
import { ScreenModuleGroup } from "@/types/screen";

export type AccessEffect = "INHERIT" | "ALLOW" | "DENY";

export interface UserAccessModalProps {
  open: boolean;
  editingUserAccess: SelectedUserAccessItem | null;
  formData: SystemUserAccessFormData;
  roleOptions: { value: string; label: string; code?: string }[];
  permissionsGrouped: PermissionModuleGroup[];
  selectedUserBaseCodes: Set<string>;
  effectivePermissionsCount: number;

  // Telas (tb_screens / tb_system_user_screens)
  screenCatalog: ScreenModuleGroup[];
  roleScreenCodes: Set<string>;
  allowScreens: string[];
  denyScreens: string[];
  effectiveScreensCount: number;
  loadingUserScreens?: boolean;

  loadingUserAccessDetail: boolean;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  onRoleChange: (rolePublicId: string) => void;
  onSetPermissionEffect: (code: string, effect: AccessEffect) => void;
  onSetScreenEffect: (code: string, effect: AccessEffect) => void;
}

export function UserAccessModal({
  open,
  editingUserAccess,
  formData,
  roleOptions,
  permissionsGrouped,
  selectedUserBaseCodes,
  effectivePermissionsCount,
  screenCatalog,
  roleScreenCodes,
  allowScreens,
  denyScreens,
  effectiveScreensCount,
  loadingUserScreens = false,
  loadingUserAccessDetail,
  submitting,
  error,
  onClose,
  onSubmit,
  onRoleChange,
  onSetPermissionEffect,
  onSetScreenEffect,
}: UserAccessModalProps) {
  const [activeTab, setActiveTab] = useState<"screens" | "permissions">(
    "screens"
  );

  const allowPermSet = useMemo(
    () => new Set(formData.allow_permissions ?? []),
    [formData.allow_permissions]
  );
  const denyPermSet = useMemo(
    () => new Set(formData.deny_permissions ?? []),
    [formData.deny_permissions]
  );

  const allowScreenSet = useMemo(() => new Set(allowScreens), [allowScreens]);
  const denyScreenSet = useMemo(() => new Set(denyScreens), [denyScreens]);

  if (!open || !editingUserAccess) return null;

  const getPermEffect = (code: string): AccessEffect => {
    if (allowPermSet.has(code)) return "ALLOW";
    if (denyPermSet.has(code)) return "DENY";
    return "INHERIT";
  };

  const getScreenEffect = (code: string): AccessEffect => {
    if (allowScreenSet.has(code)) return "ALLOW";
    if (denyScreenSet.has(code)) return "DENY";
    return "INHERIT";
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <form
        onSubmit={onSubmit}
        className="bg-surface border border-borderSubtle rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-xl overflow-hidden text-primary"
      >
        {/* Cabeçalho */}
        <div className="px-5 py-4 border-b border-borderSubtle flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-badge-bg text-badge-text">
              <LuUserCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-primary">
                Configurar Acesso: {editingUserAccess.name}
              </h3>
              <p className="text-xs text-secondary mt-0.5">
                {editingUserAccess.email}
                {editingUserAccess.registration_number
                  ? ` · Mat. ${editingUserAccess.registration_number}`
                  : ""}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
          >
            <LuX className="w-4 h-4" />
          </button>
        </div>

        {/* Corpo */}
        <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-5">
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
              {error}
            </div>
          )}

          {(loadingUserAccessDetail || loadingUserScreens) && (
            <div className="flex items-center gap-2 text-xs text-secondary">
              <LuLoader className="w-3.5 h-3.5 animate-spin" />
              <span>Carregando perfil, telas e exceções do operador...</span>
            </div>
          )}

          {/* Perfil Base */}
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1.5">
              Perfil Base de Acesso
            </label>
            <CustomSelect
              options={roleOptions}
              value={formData.role_public_id || ""}
              placeholder="Selecione um perfil base..."
              onChange={(val) => onRoleChange(val)}
            />
          </div>

          {/* Abas Telas / Permissões */}
          <div className="flex items-center justify-between border-b border-borderSubtle pb-2.5">
            <div className="inline-flex p-1 rounded-xl bg-subtle border border-borderSubtle text-xs">
              <button
                type="button"
                onClick={() => setActiveTab("screens")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  activeTab === "screens"
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <LuLayoutGrid className="w-3.5 h-3.5" />
                <span>Telas e Menus ({effectiveScreensCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("permissions")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition cursor-pointer ${
                  activeTab === "permissions"
                    ? "bg-surface text-primary shadow-xs"
                    : "text-secondary hover:text-primary"
                }`}
              >
                <LuShield className="w-3.5 h-3.5" />
                <span>Permissões ({effectivePermissionsCount})</span>
              </button>
            </div>

            <div className="hidden sm:flex items-center gap-2 text-[11px] text-secondary">
              <span className="px-2 py-0.5 rounded bg-subtle border border-borderSubtle">
                Herdar
              </span>
              <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                + Permitir
              </span>
              <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400">
                − Bloquear
              </span>
            </div>
          </div>

          {/* Aba 1: Exceções Individuais de Telas */}
          {activeTab === "screens" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {screenCatalog.map((group) => (
                <div
                  key={group.module}
                  className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2.5"
                >
                  <div className="border-b border-borderSubtle pb-2">
                    <span className="text-xs font-bold text-primary">
                      {group.module_label}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.screens.map((scr) => {
                      const effect = getScreenEffect(scr.code);
                      const inherited = roleScreenCodes.has(scr.code);

                      return (
                        <div
                          key={scr.public_id}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-primary truncate">
                                {scr.name}
                              </span>
                              {inherited && (
                                <span className="px-1.5 py-0.2 rounded bg-badge-bg text-badge-text text-[10px] font-semibold">
                                  Perfil
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-mono text-secondary truncate">
                              {scr.route}
                            </p>
                          </div>

                          <div className="inline-flex rounded-lg border border-borderSubtle bg-surface p-0.5 text-[10px] font-semibold shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onSetScreenEffect(scr.code, "INHERIT")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "INHERIT"
                                  ? "bg-subtle text-primary font-bold"
                                  : "text-secondary hover:text-primary"
                              }`}
                            >
                              Herdar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSetScreenEffect(scr.code, "ALLOW")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "ALLOW"
                                  ? "bg-emerald-600 text-white"
                                  : "text-secondary hover:text-emerald-600"
                              }`}
                            >
                              Permitir
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSetScreenEffect(scr.code, "DENY")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "DENY"
                                  ? "bg-rose-600 text-white"
                                  : "text-secondary hover:text-rose-600"
                              }`}
                            >
                              Bloquear
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Aba 2: Exceções Individuais de Permissões */}
          {activeTab === "permissions" && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {permissionsGrouped.map((group) => (
                <div
                  key={group.module}
                  className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2.5"
                >
                  <div className="border-b border-borderSubtle pb-2">
                    <span className="text-xs font-bold text-primary">
                      {group.module_label}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.permissions.map((perm) => {
                      const effect = getPermEffect(perm.code);
                      const inherited = selectedUserBaseCodes.has(perm.code);

                      return (
                        <div
                          key={perm.public_id}
                          className="flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-primary truncate">
                                {perm.name}
                              </span>
                              {inherited && (
                                <span className="px-1.5 py-0.2 rounded bg-badge-bg text-badge-text text-[10px] font-semibold">
                                  Perfil
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] font-mono text-secondary truncate">
                              {perm.code}
                            </p>
                          </div>

                          <div className="inline-flex rounded-lg border border-borderSubtle bg-surface p-0.5 text-[10px] font-semibold shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                onSetPermissionEffect(perm.code, "INHERIT")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "INHERIT"
                                  ? "bg-subtle text-primary font-bold"
                                  : "text-secondary hover:text-primary"
                              }`}
                            >
                              Herdar
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSetPermissionEffect(perm.code, "ALLOW")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "ALLOW"
                                  ? "bg-emerald-600 text-white"
                                  : "text-secondary hover:text-emerald-600"
                              }`}
                            >
                              Permitir
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSetPermissionEffect(perm.code, "DENY")
                              }
                              className={`px-2 py-1 rounded-md transition cursor-pointer ${
                                effect === "DENY"
                                  ? "bg-rose-600 text-white"
                                  : "text-secondary hover:text-rose-600"
                              }`}
                            >
                              Bloquear
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Rodapé */}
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
            Salvar Acessos
          </button>
        </div>
      </form>
    </div>
  );
}