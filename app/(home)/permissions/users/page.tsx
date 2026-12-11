"use client";

import React, { useMemo, useState, useEffect, useCallback } from "react";
import {
  LuSearch,
  LuX,
  LuRotateCcw,
  LuUserCheck,
  LuLoader,
  LuChevronLeft,
  LuChevronRight,
} from "react-icons/lu";
import { CustomSelect, UserAccessModal } from "@/components";
import { PermissionGate } from "@/components/common/PermissionGate";
import { AccessEffect } from "@/components/permissions/UserAccessModal";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchScreenCatalogRequest } from "@/store/slices/screenSlice";
import { screenService } from "@/services/screenService";

export default function PermissionUsersPage() {
  const dispatch = useAppDispatch();
  const { screenCatalog } = useAppSelector((state) => state.screens);

  const {
    permissionsGrouped,
    roles,

    userAccesses,
    usersPage,
    usersTotalItems,
    usersTotalPages,
    loadingUserAccesses,
    loadingUserAccessDetail,

    submitting,
    error,

    roleOptions,
    roleFilterOptions,

    userFilters,
    hasActiveUserFilters,
    setUsersCurrentPage,
    handleUserFilterChange,
    handleUserSearchChange,
    handleResetUserFilters,

    userAccessModalOpen,
    editingUserAccess,
    userAccessFormData,
    previewEffectivePermissions,
    handleOpenEditUserAccessModal,
    handleCloseUserAccessModal,
    handleUserRoleChange,
    handleSetUserPermissionEffect,
    handleSubmitUserAccessForm,
  } = usePermission();

  // Estados locais de telas herdadas e exceções (ALLOW / DENY) por operador
  const [roleScreenCodes, setRoleScreenCodes] = useState<Set<string>>(
    new Set()
  );
  const [allowScreens, setAllowScreens] = useState<string[]>([]);
  const [denyScreens, setDenyScreens] = useState<string[]>([]);
  const [loadingUserScreens, setLoadingUserScreens] = useState(false);
  const [savingUserScreens, setSavingUserScreens] = useState(false);

  // Carrega o catálogo de telas ao abrir o modal
  useEffect(() => {
    if (userAccessModalOpen && screenCatalog.length === 0) {
      dispatch(fetchScreenCatalogRequest());
    }
  }, [userAccessModalOpen, screenCatalog.length, dispatch]);

  // Carrega telas herdadas e exceções (ALLOW/DENY) do operador selecionado
  useEffect(() => {
    if (!userAccessModalOpen || !editingUserAccess?.user_public_id) {
      setRoleScreenCodes(new Set());
      setAllowScreens([]);
      setDenyScreens([]);
      return;
    }

    let cancelled = false;
    setLoadingUserScreens(true);

    screenService
      .getUserScreens(editingUserAccess.user_public_id)
      .then((data) => {
        if (!cancelled && data) {
          setRoleScreenCodes(new Set(data.role_screen_codes ?? []));
          setAllowScreens(data.allow_screens ?? []);
          setDenyScreens(data.deny_screens ?? []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRoleScreenCodes(new Set());
          setAllowScreens([]);
          setDenyScreens([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingUserScreens(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [userAccessModalOpen, editingUserAccess?.user_public_id]);

  // Atualiza as telas herdadas quando o perfil base do usuário for alterado no modal
  useEffect(() => {
    if (!userAccessModalOpen) return;
    const roleId = userAccessFormData.role_public_id;
    if (!roleId) {
      setRoleScreenCodes(new Set());
      return;
    }

    let cancelled = false;
    screenService
      .getRoleScreens(roleId)
      .then((codes) => {
        if (!cancelled) {
          setRoleScreenCodes(new Set(codes ?? []));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [userAccessModalOpen, userAccessFormData.role_public_id]);

  const handleSetScreenEffect = useCallback(
    (code: string, effect: AccessEffect) => {
      setAllowScreens((prev) => prev.filter((c) => c !== code));
      setDenyScreens((prev) => prev.filter((c) => c !== code));

      if (effect === "ALLOW") {
        setAllowScreens((prev) => [...prev, code]);
      } else if (effect === "DENY") {
        setDenyScreens((prev) => [...prev, code]);
      }
    },
    []
  );

  const previewEffectiveScreensCount = useMemo(() => {
    const effective = new Set(roleScreenCodes);
    allowScreens.forEach((c) => effective.add(c));
    denyScreens.forEach((c) => effective.delete(c));
    return effective.size;
  }, [roleScreenCodes, allowScreens, denyScreens]);

  const handleSaveUserAccessAndScreens = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      // 1. Salva perfil base e exceções de permissões
      await handleSubmitUserAccessForm(e);

      // 2. Salva exceções de telas (ALLOW / DENY) do operador
      if (editingUserAccess?.user_public_id) {
        try {
          setSavingUserScreens(true);
          await screenService.updateUserScreens(
            editingUserAccess.user_public_id,
            allowScreens,
            denyScreens
          );
        } finally {
          setSavingUserScreens(false);
        }
      }
    },
    [
      handleSubmitUserAccessForm,
      editingUserAccess?.user_public_id,
      allowScreens,
      denyScreens,
    ]
  );

  const selectedUserBaseCodes = useMemo(() => {
    const roleObj = roles.find(
      (r) => r.public_id === userAccessFormData.role_public_id
    );
    return new Set<string>(
      roleObj
        ? roleObj.permission_codes
        : editingUserAccess?.role_permission_codes ?? []
    );
  }, [roles, userAccessFormData.role_public_id, editingUserAccess]);

  const resolvedUserRoleOptions = useMemo(() => {
    const base = [
      { value: "", label: "Sem perfil base (apenas exceções)" },
      ...roleOptions,
    ];
    if (
      editingUserAccess?.role_public_id &&
      !base.some((opt) => opt.value === editingUserAccess.role_public_id)
    ) {
      base.push({
        value: editingUserAccess.role_public_id,
        label: editingUserAccess.role_name || "Perfil atual",
        code: editingUserAccess.role_code ?? undefined,
      });
    }
    return base;
  }, [roleOptions, editingUserAccess]);

  return (
    <>
      <div className="space-y-5">
        {/* Barra de Filtros */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-4 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative">
              <LuSearch className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userFilters.search}
                onChange={(e) => handleUserSearchChange(e.target.value)}
                placeholder="Buscar usuário por nome, matrícula ou e-mail..."
                className="w-full h-10 pl-9.5 pr-8 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
              />
              {userFilters.search && (
                <button
                  type="button"
                  onClick={() => handleUserSearchChange("")}
                  title="Limpar busca"
                  className="text-secondary hover:text-primary absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer"
                >
                  <LuX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={roleFilterOptions}
                value={userFilters.role_public_id || "ALL"}
                placeholder="Todos os Perfis"
                onChange={(val: string) =>
                  handleUserFilterChange("role_public_id", val)
                }
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={[
                  { value: "ALL", label: "Todas as Exceções" },
                  { value: "true", label: "Com Exceções" },
                  { value: "false", label: "Sem Exceções" },
                ]}
                value={userFilters.has_overrides}
                placeholder="Exceções"
                onChange={(val: string) =>
                  handleUserFilterChange(
                    "has_overrides",
                    (val as "ALL" | "true" | "false") || "ALL"
                  )
                }
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              {hasActiveUserFilters && (
                <button
                  type="button"
                  onClick={handleResetUserFilters}
                  title="Limpar filtros"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle hover:bg-rose-500/10 text-secondary hover:text-rose-500 border border-borderSubtle transition cursor-pointer"
                >
                  <LuRotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Tabela de Operadores */}
        <div className="bg-surface border border-borderSubtle rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-borderSubtle bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  <th className="py-3.5 px-4">Operador</th>
                  <th className="py-3.5 px-4">Perfil Base</th>
                  <th className="py-3.5 px-4">Exceções Individuais</th>
                  <th className="py-3.5 px-4">Total Efetivo</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle text-xs">
                {loadingUserAccesses ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 px-4 text-center text-secondary"
                    >
                      <div className="inline-flex items-center gap-2">
                        <LuLoader className="w-4 h-4 animate-spin" />
                        <span>Carregando acessos dos operadores...</span>
                      </div>
                    </td>
                  </tr>
                ) : userAccesses.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="py-10 px-4 text-center text-secondary"
                    >
                      Nenhum operador encontrado com os filtros informados.
                    </td>
                  </tr>
                ) : (
                  userAccesses.map((user) => (
                    <tr
                      key={user.user_public_id}
                      className="hover:bg-subtle/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-primary">{user.name}</p>
                        <p className="text-[11px] text-secondary mt-0.5">
                          {user.email}
                          {user.registration_number
                            ? ` · Mat. ${user.registration_number}`
                            : ""}
                        </p>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-badge-bg text-badge-text">
                          {user.role_name ?? "Sem perfil"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1.5">
                          {user.allow_permissions.length === 0 &&
                          user.deny_permissions.length === 0 ? (
                            <span className="text-secondary text-[11px]">
                              Apenas permissões do perfil
                            </span>
                          ) : (
                            <>
                              {user.allow_permissions.map((code) => (
                                <span
                                  key={code}
                                  className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-mono text-[10px]"
                                >
                                  +{code}
                                </span>
                              ))}
                              {user.deny_permissions.map((code) => (
                                <span
                                  key={code}
                                  className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-600 dark:text-rose-400 font-mono text-[10px]"
                                >
                                  -{code}
                                </span>
                              ))}
                            </>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-semibold text-primary">
                        {user.effective_permissions_count} permissões
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <PermissionGate permission="permissions.manage">
                          <button
                            type="button"
                            onClick={() => handleOpenEditUserAccessModal(user)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-subtle hover:bg-badge-bg text-secondary hover:text-badge-text border border-borderSubtle font-semibold transition cursor-pointer"
                          >
                            <LuUserCheck className="w-3.5 h-3.5" />
                            Configurar acesso
                          </button>
                        </PermissionGate>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {usersTotalPages > 1 && (
            <div className="px-4 py-3 border-t border-borderSubtle bg-subtle/40 flex items-center justify-between text-xs text-secondary">
              <span>
                Página <strong className="text-primary">{usersPage}</strong> de{" "}
                <strong className="text-primary">{usersTotalPages}</strong> (
                {usersTotalItems} operadores)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={usersPage <= 1}
                  onClick={() => setUsersCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-surface border border-borderSubtle disabled:opacity-40 hover:text-primary cursor-pointer"
                >
                  <LuChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={usersPage >= usersTotalPages}
                  onClick={() =>
                    setUsersCurrentPage((p) => Math.min(usersTotalPages, p + 1))
                  }
                  className="p-1.5 rounded-lg bg-surface border border-borderSubtle disabled:opacity-40 hover:text-primary cursor-pointer"
                >
                  <LuChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal Modularizado de Perfil, Telas e Exceções Individuais */}
      <UserAccessModal
        open={userAccessModalOpen}
        editingUserAccess={editingUserAccess}
        formData={userAccessFormData}
        roleOptions={resolvedUserRoleOptions}
        permissionsGrouped={permissionsGrouped}
        selectedUserBaseCodes={selectedUserBaseCodes}
        effectivePermissionsCount={previewEffectivePermissions.length}
        screenCatalog={screenCatalog}
        roleScreenCodes={roleScreenCodes}
        allowScreens={allowScreens}
        denyScreens={denyScreens}
        effectiveScreensCount={previewEffectiveScreensCount}
        loadingUserScreens={loadingUserScreens}
        loadingUserAccessDetail={loadingUserAccessDetail}
        submitting={submitting || savingUserScreens}
        error={error}
        onClose={handleCloseUserAccessModal}
        onSubmit={handleSaveUserAccessAndScreens}
        onRoleChange={handleUserRoleChange}
        onSetPermissionEffect={handleSetUserPermissionEffect}
        onSetScreenEffect={handleSetScreenEffect}
      />
    </>
  );
}