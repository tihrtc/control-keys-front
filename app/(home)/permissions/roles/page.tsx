"use client";

import React, { useMemo, useState, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  LuSearch,
  LuFilter,
  LuLock,
  LuTrash2,
  LuX,
  LuRotateCcw,
  LuPencil,
  LuCheck,
  LuLoader,
  LuChevronLeft,
  LuChevronRight,
  LuShield,
  LuLayoutGrid,
} from "react-icons/lu";
import { CustomCheckbox, CustomSelect, DialogModal } from "@/components";
import { PermissionGate } from "@/components/common/PermissionGate";
import { useDialogModal } from "@/hooks/useDialogModal";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch, useAppSelector } from "@/store";
import { fetchScreenCatalogRequest } from "@/store/slices/screenSlice";
import { screenService } from "@/services/screenService";
import { permissionService } from "@/services/permissionService";
import { RoleTableItem } from "@/types/permission";

export default function PermissionRolesPage() {
  const router = useRouter();
  const dialog = useDialogModal();
  const dispatch = useAppDispatch();

  const { screenCatalog, loadingCatalog: loadingScreenCatalog } = useAppSelector(
    (state) => state.screens
  );

  const {
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog,

    roles,
    rolesPage,
    rolesTotalItems,
    rolesTotalPages,
    loadingRoles,
    loadingRoleDetail,

    stats,
    submitting,
    error,

    statusOptions,
    statusFilterOptions,
    moduleFilterOptions,

    roleFilters,
    hasActiveRoleFilters,
    setRolesCurrentPage,
    handleRoleFilterChange,
    handleRoleSearchChange,
    handleResetRoleFilters,

    roleModalOpen,
    editingRole,
    roleFormData,
    roleFormErrors,
    handleCloseRoleModal,
    handleRoleFormFieldChange,
    handleToggleRolePermission,
    handleToggleRoleModulePermissions,
    handleSubmitRoleForm,
    handleDeleteRole,
  } = usePermission();

  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [selectedRoleIds, setSelectedRoleIds] = useState<string[]>([]);

  // Estado local para telas vinculadas ao perfil (tb_role_screens)
  const [selectedScreenCodes, setSelectedScreenCodes] = useState<string[]>([]);
  const [loadingRoleScreens, setLoadingRoleScreens] = useState(false);
  const [savingRoleScreens, setSavingRoleScreens] = useState(false);

  // Carrega o catálogo de telas agrupadas ao abrir o modal
  useEffect(() => {
    if (roleModalOpen && screenCatalog.length === 0) {
      dispatch(fetchScreenCatalogRequest());
    }
  }, [roleModalOpen, screenCatalog.length, dispatch]);

  // Carrega as telas do perfil quando estiver editando um perfil existente
  useEffect(() => {
    if (!roleModalOpen) {
      setSelectedScreenCodes([]);
      return;
    }

    if (!editingRole?.public_id) {
      setSelectedScreenCodes([]);
      return;
    }

    let cancelled = false;
    setLoadingRoleScreens(true);

    screenService
      .getRoleScreens(editingRole.public_id)
      .then((codes) => {
        if (!cancelled) {
          setSelectedScreenCodes(Array.isArray(codes) ? codes : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSelectedScreenCodes([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingRoleScreens(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [roleModalOpen, editingRole?.public_id]);

  const allScreenCodes = useMemo(
    () =>
      screenCatalog.flatMap((group) => group.screens.map((scr) => scr.code)),
    [screenCatalog]
  );

  const handleNavigateToRoleDetail = useCallback(
    (rolePublicId: string) => {
      router.push(`/permissions/roles/${rolePublicId}`);
    },
    [router]
  );

  const handleToggleRoleScreen = useCallback((code: string) => {
    setSelectedScreenCodes((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    );
  }, []);

  const handleToggleRoleModuleScreens = useCallback(
    (moduleCodes: string[], selectAll: boolean) => {
      setSelectedScreenCodes((prev) => {
        if (selectAll) {
          return Array.from(new Set([...prev, ...moduleCodes]));
        }
        return prev.filter((c) => !moduleCodes.includes(c));
      });
    },
    []
  );

  const handleSaveRoleAndScreens = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();

      // 1. Executa o fluxo padrão de salvar o perfil e suas permissões
      await handleSubmitRoleForm(e);

      // 2. Se estiver editando um perfil existente, sincroniza também as telas vinculadas via screen_public_ids
      if (editingRole?.public_id) {
        try {
          setSavingRoleScreens(true);
          const screenByCode = new Map(
            screenCatalog.flatMap((group) =>
              group.screens.map((scr) => [scr.code, scr.public_id])
            )
          );
          const screenPublicIds = selectedScreenCodes
            .map((code) => screenByCode.get(code))
            .filter((id): id is string => Boolean(id));

          await permissionService.updateRoleScreens(editingRole.public_id, {
            screen_public_ids: screenPublicIds,
            status_code: "ACTIVE",
            replace: true,
          });
        } finally {
          setSavingRoleScreens(false);
        }
      }
    },
    [
      handleSubmitRoleForm,
      editingRole?.public_id,
      screenCatalog,
      selectedScreenCodes,
    ]
  );

  const activeAdvancedCount = useMemo(() => {
    let count = 0;
    if (roleFilters.is_system !== "ALL") count += 1;
    return count;
  }, [roleFilters.is_system]);

  const handleResetFilters = useCallback(() => {
    setSelectedRoleIds([]);
    handleResetRoleFilters();
  }, [handleResetRoleFilters]);

  const selectableRoles = useMemo(
    () => roles.filter((r) => !r.is_system),
    [roles]
  );

  const allSelectableRolesChecked =
    selectableRoles.length > 0 &&
    selectableRoles.every((r) => selectedRoleIds.includes(r.public_id));

  const someSelectableRolesChecked =
    selectableRoles.some((r) => selectedRoleIds.includes(r.public_id)) &&
    !allSelectableRolesChecked;

  const handleSelectAllRoles = useCallback(
    (checked: boolean) => {
      if (checked) {
        setSelectedRoleIds(selectableRoles.map((r) => r.public_id));
      } else {
        setSelectedRoleIds([]);
      }
    },
    [selectableRoles]
  );

  const handleSelectOneRole = useCallback(
    (publicId: string, checked: boolean) => {
      setSelectedRoleIds((prev) =>
        checked
          ? prev.includes(publicId)
            ? prev
            : [...prev, publicId]
          : prev.filter((id) => id !== publicId)
      );
    },
    []
  );

  const handleRequestDeleteRole = useCallback(
    (role: RoleTableItem) => {
      if (role.is_system) return;

      dialog.confirmDanger({
        title: "Remover perfil de acesso",
        description: (
          <>
            Deseja realmente remover o perfil{" "}
            <strong className="text-primary font-semibold">{role.name}</strong>?
            Esta ação não poderá ser desfeita.
          </>
        ),
        confirmLabel: "Sim, remover",
        cancelLabel: "Cancelar",
        onConfirm: () => {
          handleDeleteRole(role.public_id);
          setSelectedRoleIds((prev) =>
            prev.filter((id) => id !== role.public_id)
          );
        },
      });
    },
    [dialog, handleDeleteRole]
  );

  const handleDeleteSelectedRoles = useCallback(() => {
    if (selectedRoleIds.length === 0) return;
    const count = selectedRoleIds.length;

    dialog.confirmDanger({
      title:
        count === 1
          ? "Remover perfil selecionado"
          : "Remover perfis selecionados",
      description: (
        <>
          Deseja realmente remover{" "}
          <strong className="text-primary font-semibold">
            {count}{" "}
            {count === 1 ? "perfil selecionado" : "perfis selecionados"}
          </strong>
          ?
        </>
      ),
      confirmLabel: count === 1 ? "Sim, remover" : `Remover (${count})`,
      cancelLabel: "Cancelar",
      onConfirm: () => {
        selectedRoleIds.forEach((id) => handleDeleteRole(id));
        setSelectedRoleIds([]);
      },
    });
  }, [selectedRoleIds, dialog, handleDeleteRole]);

  const isBusySaving = submitting || savingRoleScreens;

  return (
    <>
      <div className="space-y-5">
        {/* Barra de Filtros */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-4 shadow-sm space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
            <div className="md:col-span-6 relative">
              <LuSearch className="w-4 h-4 text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={roleFilters.search}
                onChange={(e) => handleRoleSearchChange(e.target.value)}
                placeholder="Buscar perfil por nome, código ou descrição..."
                className="w-full h-10 pl-9.5 pr-8 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary placeholder:text-secondary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand transition-all"
              />
              {roleFilters.search && (
                <button
                  type="button"
                  onClick={() => handleRoleSearchChange("")}
                  title="Limpar busca"
                  className="text-secondary hover:text-primary absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md cursor-pointer"
                >
                  <LuX className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={moduleFilterOptions}
                value={roleFilters.module || "ALL"}
                placeholder="Todos os Módulos"
                onChange={(val: string) => handleRoleFilterChange("module", val)}
              />
            </div>

            <div className="md:col-span-2">
              <CustomSelect
                options={statusFilterOptions}
                value={roleFilters.status_public_id || "ALL"}
                placeholder="Todos os Status"
                onChange={(val: string) =>
                  handleRoleFilterChange("status_public_id", val)
                }
              />
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                  showAdvancedFilters || activeAdvancedCount > 0
                    ? "bg-badge-bg text-badge-text border-brand/30"
                    : "bg-subtle text-secondary hover:text-primary border-borderSubtle"
                }`}
              >
                <LuFilter className="w-3.5 h-3.5" />
                <span>Filtros</span>
                {activeAdvancedCount > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-brand text-white text-[10px]">
                    {activeAdvancedCount}
                  </span>
                )}
              </button>

              {hasActiveRoleFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  title="Limpar filtros"
                  className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-subtle hover:bg-rose-500/10 text-secondary hover:text-rose-500 border border-borderSubtle transition cursor-pointer"
                >
                  <LuRotateCcw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {showAdvancedFilters && (
            <div className="pt-3 border-t border-borderSubtle flex flex-wrap items-center gap-4 text-xs">
              <CustomCheckbox
                checked={roleFilters.is_system === "true"}
                onChange={(checked) =>
                  handleRoleFilterChange(
                    "is_system",
                    checked ? "true" : "ALL"
                  )
                }
                label="Exibir apenas perfis nativos do sistema"
                className="[&_span:last-child]:text-xs [&_span:last-child]:text-secondary"
              />
            </div>
          )}

          {selectedRoleIds.length > 0 && (
            <PermissionGate permission="permissions.manage">
              <div className="pt-3 border-t border-borderSubtle flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-primary">
                  {selectedRoleIds.length}{" "}
                  {selectedRoleIds.length === 1
                    ? "perfil selecionado"
                    : "perfis selecionados"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRoleIds([])}
                    className="px-3 py-1.5 rounded-lg bg-subtle text-secondary hover:text-primary border border-borderSubtle transition cursor-pointer"
                  >
                    Desmarcar
                  </button>

                  <button
                    type="button"
                    onClick={handleDeleteSelectedRoles}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold hover:bg-rose-700 transition cursor-pointer"
                  >
                    <LuTrash2 className="w-3.5 h-3.5" />
                    Excluir selecionados
                  </button>
                </div>
              </div>
            </PermissionGate>
          )}
        </div>

        {/* Tabela de Perfis */}
        <div className="bg-surface border border-borderSubtle rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-borderSubtle bg-subtle/60 text-[11px] font-semibold uppercase tracking-wider text-secondary">
                  <th className="py-3.5 px-4 w-10">
                    <PermissionGate permission="permissions.manage">
                      <CustomCheckbox
                        checked={allSelectableRolesChecked}
                        indeterminate={someSelectableRolesChecked}
                        disabled={selectableRoles.length === 0}
                        onChange={handleSelectAllRoles}
                      />
                    </PermissionGate>
                  </th>
                  <th className="py-3.5 px-4">Código</th>
                  <th className="py-3.5 px-4">Perfil</th>
                  <th className="py-3.5 px-4">Permissões</th>
                  <th className="py-3.5 px-4">Usuários</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderSubtle text-xs">
                {loadingRoles ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 px-4 text-center text-secondary"
                    >
                      <div className="inline-flex items-center gap-2">
                        <LuLoader className="w-4 h-4 animate-spin" />
                        <span>Carregando perfis de acesso...</span>
                      </div>
                    </td>
                  </tr>
                ) : roles.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 px-4 text-center text-secondary"
                    >
                      Nenhum perfil encontrado com os filtros informados.
                    </td>
                  </tr>
                ) : (
                  roles.map((role) => {
                    const isChecked = selectedRoleIds.includes(role.public_id);
                    const isActive = role.status_code !== "INACTIVE";
                    return (
                      <tr
                        key={role.public_id}
                        className="hover:bg-subtle/40 transition-colors"
                      >
                        <td className="py-3.5 px-4">
                          <PermissionGate permission="permissions.manage">
                            <CustomCheckbox
                              disabled={role.is_system}
                              checked={isChecked}
                              onChange={(checked) =>
                                handleSelectOneRole(role.public_id, checked)
                              }
                            />
                          </PermissionGate>
                        </td>

                        <td className="py-3.5 px-4 font-mono font-semibold text-primary">
                          <div className="flex items-center gap-1.5">
                            <span>{role.code}</span>
                            {role.is_system && (
                              <span
                                title="Perfil nativo do sistema"
                                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-subtle border border-borderSubtle text-[10px] font-sans text-secondary"
                              >
                                <LuLock className="w-2.5 h-2.5" />
                                Sistema
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              handleNavigateToRoleDetail(role.public_id)
                            }
                            className="text-left group cursor-pointer"
                          >
                            <p className="font-semibold text-primary group-hover:text-badge-text transition-colors">
                              {role.name}
                            </p>
                            <p className="text-[11px] text-secondary mt-0.5">
                              {role.description || "Sem descrição"}
                            </p>
                          </button>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-semibold bg-badge-bg text-badge-text">
                            {role.permissions_count} de{" "}
                            {stats.total_permissions || permissionsCatalog.length}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-secondary font-medium">
                          {role.users_count}{" "}
                          {role.users_count === 1 ? "usuário" : "usuários"}
                        </td>

                        <td className="py-3.5 px-4">
                          {isActive ? (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                              {role.status_name || "Ativo"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-500/15 text-secondary">
                              {role.status_name || "Inativo"}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            <PermissionGate permission="permissions.manage">
                              <button
                                type="button"
                                onClick={() =>
                                  handleNavigateToRoleDetail(role.public_id)
                                }
                                title="Abrir perfil, permissões e telas"
                                className="p-2 rounded-lg text-secondary hover:text-primary hover:bg-subtle border border-transparent hover:border-borderSubtle transition cursor-pointer"
                              >
                                <LuPencil className="w-3.5 h-3.5" />
                              </button>

                              {!role.is_system && (
                                <button
                                  type="button"
                                  onClick={() => handleRequestDeleteRole(role)}
                                  title="Remover perfil"
                                  className="p-2 rounded-lg text-secondary hover:text-rose-500 hover:bg-rose-500/10 transition cursor-pointer"
                                >
                                  <LuTrash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </PermissionGate>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {rolesTotalPages > 1 && (
            <div className="px-4 py-3 border-t border-borderSubtle bg-subtle/40 flex items-center justify-between text-xs text-secondary">
              <span>
                Página <strong className="text-primary">{rolesPage}</strong> de{" "}
                <strong className="text-primary">{rolesTotalPages}</strong> (
                {rolesTotalItems} perfis)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={rolesPage <= 1}
                  onClick={() => setRolesCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg bg-surface border border-borderSubtle disabled:opacity-40 hover:text-primary cursor-pointer"
                >
                  <LuChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={rolesPage >= rolesTotalPages}
                  onClick={() =>
                    setRolesCurrentPage((p) => Math.min(rolesTotalPages, p + 1))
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

      {/* Modal Criar / Editar Perfil */}
      {roleModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveRoleAndScreens}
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
                  Defina o perfil, selecione as telas visíveis e as permissões
                  por módulo
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseRoleModal}
                className="p-1.5 rounded-lg text-secondary hover:text-primary hover:bg-subtle cursor-pointer"
              >
                <LuX className="w-4 h-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 space-y-6">
              {error && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
                  {error}
                </div>
              )}

              {(loadingRoleDetail || loadingRoleScreens) && (
                <div className="flex items-center gap-2 text-xs text-secondary">
                  <LuLoader className="w-3.5 h-3.5 animate-spin" />
                  <span>Sincronizando permissões e telas do perfil...</span>
                </div>
              )}

              {/* Dados Básicos do Perfil */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                    Nome do Perfil *
                  </label>
                  <input
                    type="text"
                    required
                    value={roleFormData.name}
                    onChange={(e) =>
                      handleRoleFormFieldChange("name", e.target.value)
                    }
                    placeholder="Ex: Supervisor de Portaria"
                    className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                  {roleFormErrors.name && (
                    <p className="text-[11px] text-rose-500 mt-1">
                      {roleFormErrors.name}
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
                    value={roleFormData.code}
                    onChange={(e) =>
                      handleRoleFormFieldChange("code", e.target.value)
                    }
                    placeholder="SUPERVISOR"
                    className="w-full h-10 px-3 text-xs font-mono bg-subtle border border-borderSubtle rounded-xl text-primary disabled:opacity-60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                  {roleFormErrors.code && (
                    <p className="text-[11px] text-rose-500 mt-1">
                      {roleFormErrors.code}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                    Status
                  </label>
                  <CustomSelect
                    options={statusOptions}
                    value={roleFormData.status_id}
                    disabled={Boolean(editingRole?.is_system)}
                    onChange={(val) =>
                      handleRoleFormFieldChange("status_id", val)
                    }
                  />
                </div>

                <div className="sm:col-span-12">
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
                    Descrição
                  </label>
                  <input
                    type="text"
                    value={roleFormData.description}
                    onChange={(e) =>
                      handleRoleFormFieldChange("description", e.target.value)
                    }
                    placeholder="Descreva as responsabilidades deste perfil..."
                    className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                </div>
              </div>

              {/* Telas e Menus de Navegação (tb_role_screens) */}
              {editingRole && (
                <div className="space-y-3 pt-2 border-t border-borderSubtle">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <LuLayoutGrid className="w-4 h-4 text-badge-text" />
                      <span className="text-xs font-bold text-primary">
                        Telas e Menus ({selectedScreenCodes.length}{" "}
                        selecionadas)
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setSelectedScreenCodes(allScreenCodes)}
                        className="text-badge-text font-semibold hover:underline cursor-pointer"
                      >
                        Marcar todas
                      </button>
                      <span className="text-secondary">·</span>
                      <button
                        type="button"
                        onClick={() => setSelectedScreenCodes([])}
                        className="text-secondary hover:text-primary font-semibold hover:underline cursor-pointer"
                      >
                        Limpar
                      </button>
                    </div>
                  </div>

                  {loadingScreenCatalog ? (
                    <div className="py-4 text-center text-xs text-secondary">
                      Carregando telas do sistema...
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {screenCatalog.map((group) => {
                        const moduleCodes = group.screens.map((s) => s.code);
                        const checkedCount = moduleCodes.filter((code) =>
                          selectedScreenCodes.includes(code)
                        ).length;
                        const allChecked =
                          moduleCodes.length > 0 &&
                          checkedCount === moduleCodes.length;
                        const someChecked =
                          checkedCount > 0 && checkedCount < moduleCodes.length;

                        return (
                          <div
                            key={group.module}
                            className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2.5"
                          >
                            <div className="flex items-center justify-between border-b border-borderSubtle pb-2">
                              <CustomCheckbox
                                checked={allChecked}
                                indeterminate={someChecked}
                                onChange={(nextChecked) =>
                                  handleToggleRoleModuleScreens(
                                    moduleCodes,
                                    nextChecked
                                  )
                                }
                                label={group.module_label}
                                className="[&_span:last-child]:text-xs [&_span:last-child]:font-bold"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleRoleModuleScreens(
                                    moduleCodes,
                                    !allChecked
                                  )
                                }
                                className="text-[11px] font-semibold text-badge-text hover:underline cursor-pointer"
                              >
                                {allChecked ? "Desmarcar" : "Marcar módulo"}
                              </button>
                            </div>

                            <div className="space-y-2">
                              {group.screens.map((scr) => {
                                const checked = selectedScreenCodes.includes(
                                  scr.code
                                );
                                return (
                                  <div
                                    key={scr.public_id}
                                    className="flex items-start gap-2.5"
                                  >
                                    <CustomCheckbox
                                      checked={checked}
                                      onChange={() =>
                                        handleToggleRoleScreen(scr.code)
                                      }
                                      className="mt-0.5"
                                    />
                                    <div
                                      onClick={() =>
                                        handleToggleRoleScreen(scr.code)
                                      }
                                      className="leading-tight cursor-pointer select-none"
                                    >
                                      <p className="text-xs font-medium text-primary">
                                        {scr.name}
                                      </p>
                                      <p className="text-[10px] font-mono text-secondary mt-0.5">
                                        {scr.route}
                                      </p>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Permissões Granulares (tb_role_permissions) */}
              <div className="space-y-3 pt-2 border-t border-borderSubtle">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <LuShield className="w-4 h-4 text-badge-text" />
                    <span className="text-xs font-bold text-primary">
                      Permissões ({roleFormData.permission_codes.length}{" "}
                      selecionadas)
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        handleRoleFormFieldChange(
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
                      onClick={() =>
                        handleRoleFormFieldChange("permission_codes", [])
                      }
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
                      const checkedCount = moduleCodes.filter((code) =>
                        roleFormData.permission_codes.includes(code)
                      ).length;
                      const allChecked =
                        moduleCodes.length > 0 &&
                        checkedCount === moduleCodes.length;
                      const someChecked =
                        checkedCount > 0 && checkedCount < moduleCodes.length;

                      return (
                        <div
                          key={group.module}
                          className="p-3.5 rounded-xl bg-subtle border border-borderSubtle space-y-2.5"
                        >
                          <div className="flex items-center justify-between border-b border-borderSubtle pb-2">
                            <CustomCheckbox
                              checked={allChecked}
                              indeterminate={someChecked}
                              onChange={(nextChecked) =>
                                handleToggleRoleModulePermissions(
                                  moduleCodes,
                                  nextChecked
                                )
                              }
                              label={group.module_label}
                              className="[&_span:last-child]:text-xs [&_span:last-child]:font-bold"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handleToggleRoleModulePermissions(
                                  moduleCodes,
                                  !allChecked
                                )
                              }
                              className="text-[11px] font-semibold text-badge-text hover:underline cursor-pointer"
                            >
                              {allChecked ? "Desmarcar" : "Marcar módulo"}
                            </button>
                          </div>

                          <div className="space-y-2">
                            {group.permissions.map((perm) => {
                              const checked =
                                roleFormData.permission_codes.includes(
                                  perm.code
                                );
                              return (
                                <div
                                  key={perm.public_id}
                                  className="flex items-start gap-2.5"
                                >
                                  <CustomCheckbox
                                    checked={checked}
                                    onChange={() =>
                                      handleToggleRolePermission(perm.code)
                                    }
                                    className="mt-0.5"
                                  />
                                  <div
                                    onClick={() =>
                                      handleToggleRolePermission(perm.code)
                                    }
                                    className="leading-tight cursor-pointer select-none"
                                  >
                                    <p className="text-xs font-medium text-primary">
                                      {perm.name}
                                    </p>
                                    <p className="text-[10px] font-mono text-secondary mt-0.5">
                                      {perm.code}
                                    </p>
                                  </div>
                                </div>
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
                onClick={handleCloseRoleModal}
                disabled={isBusySaving}
                className="px-3.5 py-2 font-semibold text-secondary hover:text-primary bg-surface border border-borderSubtle rounded-xl transition cursor-pointer disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isBusySaving}
                className="inline-flex items-center gap-1.5 bg-hef-gradient hover:opacity-95 text-white font-bold px-4 py-2 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {isBusySaving ? (
                  <LuLoader className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <LuCheck className="w-3.5 h-3.5" />
                )}
                Salvar Perfil
              </button>
            </div>
          </form>
        </div>
      )}

      <DialogModal {...dialog.dialogProps} />
    </>
  );
}
