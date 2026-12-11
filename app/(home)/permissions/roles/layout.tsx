"use client";

import React, { Suspense } from "react";
import { usePathname } from "next/navigation";
import { LuX } from "react-icons/lu";
import { RoleFormModal } from "@/components";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch } from "@/store";
import { clearPermissionFeedback } from "@/store/slices/permissionSlice";

function LayoutGlobalErrorBanner({
  error,
  roleModalOpen,
  userAccessModalOpen,
  onDismiss,
}: {
  error: string | null;
  roleModalOpen: boolean;
  userAccessModalOpen: boolean;
  onDismiss: () => void;
}) {
  const pathname = usePathname();

  const isRoleDetailPage = Boolean(
    pathname &&
    pathname.startsWith("/permissions/roles/") &&
    pathname.split("/").filter(Boolean).length >= 3
  );

  if (!error || roleModalOpen || userAccessModalOpen || isRoleDetailPage) {
    return null;
  }

  return (
    <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center justify-between gap-2">
      <span>{error}</span>
      <button
        type="button"
        onClick={onDismiss}
        className="p-1 hover:opacity-75 cursor-pointer"
      >
        <LuX className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function PermissionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const dispatch = useAppDispatch();

  const {
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog,
    loadingRoleDetail,
    submitting,
    successMessage,
    error,
    statusOptions,
    roleModalOpen,
    editingRole,
    roleFormData,
    roleFormErrors,
    userAccessModalOpen,
    handleCloseRoleModal,
    handleRoleFormFieldChange,
    handleToggleRolePermission,
    handleToggleRoleModulePermissions,
    handleSubmitRoleForm,
  } = usePermission();

  return (
    <div className="min-h-screen bg-app text-primary transition-colors">
      <main className="max-w-360 mx-auto space-y-5">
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

        <Suspense fallback={null}>
          <LayoutGlobalErrorBanner
            error={error}
            roleModalOpen={roleModalOpen}
            userAccessModalOpen={userAccessModalOpen}
            onDismiss={() => dispatch(clearPermissionFeedback())}
          />
        </Suspense>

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