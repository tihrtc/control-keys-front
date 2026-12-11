"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LuShield,
  LuPlus,
  LuCircleCheck,
  LuUsers,
  LuKeyRound,
  LuX,
  LuRefreshCw,
} from "react-icons/lu";
import { RoleFormModal } from "@/components";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch } from "@/store";
import { clearPermissionFeedback } from "@/store/slices/permissionSlice";

function PermissionsNavigation() {
  const pathname = usePathname();

  const isRolesRoute =
    pathname === "/permissions" ||
    pathname?.startsWith("/permissions/roles") ||
    pathname?.startsWith("/permissions/role");
  const isUsersRoute = pathname?.startsWith("/permissions/users");

  return (
    <nav className="inline-flex p-1 rounded-xl bg-subtle border border-borderSubtle text-xs">
      <Link
        href="/permissions/roles"
        className={`px-3 py-1.5 rounded-lg font-semibold transition ${
          isRolesRoute
            ? "bg-surface text-primary shadow-xs"
            : "text-secondary hover:text-primary"
        }`}
      >
        Perfis de Acesso
      </Link>
      <Link
        href="/permissions/users"
        className={`px-3 py-1.5 rounded-lg font-semibold transition ${
          isUsersRoute
            ? "bg-surface text-primary shadow-xs"
            : "text-secondary hover:text-primary"
        }`}
      >
        Usuários e Exceções
      </Link>
    </nav>
  );
}

export default function PermissionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const {
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog,
    loadingRoles,
    loadingRoleDetail,
    loadingUserAccesses,
    stats,
    submitting,
    successMessage,
    error,
    statusOptions,
    roleModalOpen,
    editingRole,
    roleFormData,
    roleFormErrors,
    userAccessModalOpen,
    handleRefresh,
    handleOpenCreateRoleModal,
    handleCloseRoleModal,
    handleRoleFormFieldChange,
    handleToggleRolePermission,
    handleToggleRoleModulePermissions,
    handleSubmitRoleForm,
  } = usePermission();

  const handleClickNewRole = () => {
    router.push("/permissions/roles");
    handleOpenCreateRoleModal();
  };

  return (
    <div className="min-h-screen bg-app text-primary transition-colors">
      <main className="max-w-360 mx-auto p-4 lg:p-6 space-y-5">
        {/* Cabeçalho Fixo (sem deslocamento de botões) */}
        <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text border border-brand/20">
              <LuShield className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary">
                Permissões e Perfis de Acesso
              </h1>
              <p className="text-xs text-secondary mt-0.5">
                Controle de acesso RBAC — {stats.total_roles} perfis e{" "}
                {stats.total_permissions} permissões registradas
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              title="Atualizar dados"
              className="p-2 rounded-xl bg-subtle hover:bg-badge-bg text-secondary hover:text-badge-text border border-borderSubtle transition cursor-pointer"
            >
              <LuRefreshCw
                className={`w-4 h-4 ${
                  loadingRoles || loadingUserAccesses ? "animate-spin" : ""
                }`}
              />
            </button>

            <Suspense
              fallback={
                <nav className="inline-flex p-1 rounded-xl bg-subtle border border-borderSubtle text-xs">
                  <span className="px-3 py-1.5 rounded-lg font-semibold text-secondary">
                    Perfis de Acesso
                  </span>
                  <span className="px-3 py-1.5 rounded-lg font-semibold text-secondary">
                    Usuários e Exceções
                  </span>
                </nav>
              }
            >
              <PermissionsNavigation />
            </Suspense>

            <button
              type="button"
              onClick={handleClickNewRole}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 transition cursor-pointer"
            >
              <LuPlus className="w-4 h-4" />
              Novo Perfil
            </button>
          </div>
        </div>

        {/* KPIs Compartilhados */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Perfis Cadastrados</p>
              <p className="text-xl font-bold text-primary mt-0.5">
                {stats.total_roles}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-badge-bg text-badge-text">
              <LuShield className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Perfis Ativos</p>
              <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                {stats.active_roles}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
              <LuCircleCheck className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Permissões Mapeadas</p>
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400 mt-0.5">
                {stats.total_permissions}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <LuKeyRound className="w-4 h-4" />
            </div>
          </div>

          <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-secondary">Operadores Vinculados</p>
              <p className="text-xl font-bold text-sky-600 dark:text-sky-400 mt-0.5">
                {stats.total_assigned_users}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <LuUsers className="w-4 h-4" />
            </div>
          </div>
        </div>

        {/* Feedbacks Globais */}
        {successMessage && (
          <div className="px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
            <span>{successMessage}</span>
            <button
              type="button"
              onClick={() => dispatch(clearPermissionFeedback())}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {error && !roleModalOpen && !userAccessModalOpen && (
          <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => dispatch(clearPermissionFeedback())}
              className="p-1 hover:opacity-75 cursor-pointer"
            >
              <LuX className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Conteúdo da Sub-rota */}
        {children}

        {/* Modal Global Criar / Editar Perfil */}
        <RoleFormModal
          open={roleModalOpen}
          editingRole={editingRole}
          formData={roleFormData}
          formErrors={roleFormErrors}
          statusOptions={statusOptions}
          permissionsCatalog={permissionsCatalog}
          permissionsGrouped={permissionsGrouped}
          loadingCatalog={loadingCatalog}
          loadingRoleDetail={loadingRoleDetail}
          submitting={submitting}
          error={error}
          onClose={handleCloseRoleModal}
          onSubmit={handleSubmitRoleForm}
          onFieldChange={handleRoleFormFieldChange}
          onTogglePermission={handleToggleRolePermission}
          onToggleModulePermissions={handleToggleRoleModulePermissions}
        />
      </main>
    </div>
  );
}