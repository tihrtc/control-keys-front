"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  LuArrowLeft,
  LuCheck,
  LuLayoutGrid,
  LuLoader,
  LuLock,
  LuShield,
} from "react-icons/lu";
import { CustomCheckbox, CustomSelect } from "@/components";
import { usePermission } from "@/hooks/usePermission";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchPermissionsCatalogRequest,
  fetchPermissionsGroupedRequest,
  fetchRoleOnlyRequest,
  updateRoleRequest,
  updateRoleScreensRequest,
} from "@/store/slices/permissionSlice";
import { fetchScreenCatalogRequest } from "@/store/slices/screenSlice";
import { screenService } from "@/services/screenService";

function RoleDetailContent() {
  const params = useParams<{ role_public_id: string }>();
  const router = useRouter();
  const dispatch = useAppDispatch();

  const rolePublicId = params?.role_public_id ?? "";

  const { screenCatalog, loadingCatalog: loadingScreenCatalog } = useAppSelector(
    (state) => state.screens
  );

  const {
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog: loadingPermissionsCatalog,
    selectedRole,
    loadingRoleDetail,
    submitting,
    error,
    statusOptions,
  } = usePermission();

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [statusId, setStatusId] = useState("");
  const [permissionCodes, setPermissionCodes] = useState<string[]>([]);

  const [selectedScreenCodes, setSelectedScreenCodes] = useState<string[]>([]);
  const [loadingRoleScreens, setLoadingRoleScreens] = useState(false);

  useEffect(() => {
    if (rolePublicId) {
      dispatch(fetchRoleOnlyRequest(rolePublicId));
    }
    if (permissionsCatalog.length === 0 && !loadingPermissionsCatalog) {
      dispatch(fetchPermissionsCatalogRequest());
    }
    if (permissionsGrouped.length === 0 && !loadingPermissionsCatalog) {
      dispatch(fetchPermissionsGroupedRequest());
    }
    if (screenCatalog.length === 0 && !loadingScreenCatalog) {
      dispatch(fetchScreenCatalogRequest());
    }
  }, [
    rolePublicId,
    permissionsCatalog.length,
    permissionsGrouped.length,
    loadingPermissionsCatalog,
    screenCatalog.length,
    loadingScreenCatalog,
    dispatch,
  ]);

  useEffect(() => {
    if (!selectedRole || selectedRole.public_id !== rolePublicId) return;

    setName(selectedRole.name ?? "");
    setCode(selectedRole.code ?? "");
    setDescription(selectedRole.description ?? "");
    setStatusId(selectedRole.status_public_id ?? "");
    setPermissionCodes(
      Array.isArray(selectedRole.permission_codes)
        ? selectedRole.permission_codes
        : []
    );
  }, [selectedRole, rolePublicId]);

  useEffect(() => {
    if (!rolePublicId) return;

    let cancelled = false;
    setLoadingRoleScreens(true);

    screenService
      .getRoleScreens(rolePublicId)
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
  }, [rolePublicId]);

  const allScreenCodes = useMemo(
    () =>
      screenCatalog.flatMap((group) => group.screens.map((scr) => scr.code)),
    [screenCatalog]
  );

  const screenPublicIdByCode = useMemo(() => {
    const map = new Map<string, string>();
    screenCatalog.forEach((group) => {
      group.screens.forEach((scr) => {
        map.set(scr.code, scr.public_id);
      });
    });
    return map;
  }, [screenCatalog]);

  const isSystemRole = Boolean(selectedRole?.is_system);

  const handleTogglePermission = useCallback((permCode: string) => {
    setPermissionCodes((prev) =>
      prev.includes(permCode)
        ? prev.filter((item) => item !== permCode)
        : [...prev, permCode]
    );
  }, []);

  const handleToggleModulePermissions = useCallback(
    (moduleCodes: string[], selectAll: boolean) => {
      setPermissionCodes((prev) => {
        if (selectAll) {
          return Array.from(new Set([...prev, ...moduleCodes]));
        }
        return prev.filter((item) => !moduleCodes.includes(item));
      });
    },
    []
  );

  const handleToggleScreen = useCallback((scrCode: string) => {
    setSelectedScreenCodes((prev) =>
      prev.includes(scrCode)
        ? prev.filter((item) => item !== scrCode)
        : [...prev, scrCode]
    );
  }, []);

  const handleToggleModuleScreens = useCallback(
    (moduleCodes: string[], selectAll: boolean) => {
      setSelectedScreenCodes((prev) => {
        if (selectAll) {
          return Array.from(new Set([...prev, ...moduleCodes]));
        }
        return prev.filter((item) => !moduleCodes.includes(item));
      });
    },
    []
  );

  const handleSubmit = useCallback(
    (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!rolePublicId) return;

      const normalizedCode = code
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9_]/g, "");

      dispatch(
        updateRoleRequest({
          publicId: rolePublicId,
          data: {
            name: name.trim(),
            code: isSystemRole ? undefined : normalizedCode,
            description: description.trim() || null,
            status_public_id: isSystemRole ? undefined : statusId || null,
            permission_codes: permissionCodes,
          },
        })
      );

      const screenPublicIds = selectedScreenCodes
        .map((scrCode) => screenPublicIdByCode.get(scrCode))
        .filter((id): id is string => Boolean(id));

      dispatch(
        updateRoleScreensRequest({
          rolePublicId,
          data: {
            screen_public_ids: screenPublicIds,
            status_code: "ACTIVE",
            replace: true,
          },
        })
      );
    },
    [
      rolePublicId,
      dispatch,
      name,
      code,
      description,
      statusId,
      permissionCodes,
      isSystemRole,
      selectedScreenCodes,
      screenPublicIdByCode,
    ]
  );

  const isLoading =
    loadingRoleDetail ||
    loadingRoleScreens ||
    loadingPermissionsCatalog ||
    loadingScreenCatalog;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Cabeçalho do Perfil */}
      <div className="bg-surface border border-borderSubtle rounded-2xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => router.push("/permissions/roles")}
            className="p-2 rounded-xl bg-subtle hover:bg-badge-bg text-secondary hover:text-badge-text border border-borderSubtle transition cursor-pointer"
            title="Voltar para perfis"
          >
            <LuArrowLeft className="w-4 h-4" />
          </button>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-primary">
                {selectedRole?.name || "Perfil de Acesso"}
              </h2>
              {selectedRole?.code && (
                <span className="px-2 py-0.5 rounded bg-subtle border border-borderSubtle font-mono text-[11px] font-semibold text-secondary">
                  {selectedRole.code}
                </span>
              )}
              {isSystemRole && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle border border-borderSubtle text-[11px] text-secondary">
                  <LuLock className="w-3 h-3" />
                  Sistema
                </span>
              )}
            </div>
            <p className="text-xs text-secondary mt-0.5">
              Gerencie os dados do perfil, telas vinculadas e permissões por
              módulo
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => router.push("/permissions/roles")}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold text-secondary hover:text-primary bg-subtle border border-borderSubtle transition cursor-pointer disabled:opacity-50"
          >
            Voltar
          </button>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-hef-gradient text-white shadow-xs hover:opacity-95 transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <LuLoader className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <LuCheck className="w-3.5 h-3.5" />
            )}
            Salvar Perfil
          </button>
        </div>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {isLoading && (
        <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center gap-2 text-xs text-secondary">
          <LuLoader className="w-4 h-4 animate-spin" />
          <span>Carregando perfil, telas e permissões...</span>
        </div>
      )}

      {/* Dados Básicos */}
      <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm space-y-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-secondary">
          Dados do Perfil
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
              Nome do Perfil *
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ex: Supervisor de Portaria"
              className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>

          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
              Código *
            </label>
            <input
              type="text"
              required
              disabled={isSystemRole}
              value={code}
              onChange={(e) =>
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, ""))
              }
              placeholder="SUPERVISOR"
              className="w-full h-10 px-3 text-xs font-mono bg-subtle border border-borderSubtle rounded-xl text-primary disabled:opacity-60 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
              Status
            </label>
            <CustomSelect
              options={statusOptions}
              value={statusId}
              disabled={isSystemRole}
              onChange={(val) => setStatusId(val)}
            />
          </div>

          <div className="sm:col-span-12">
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-secondary mb-1">
              Descrição
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Descreva as responsabilidades deste perfil..."
              className="w-full h-10 px-3 text-xs bg-subtle border border-borderSubtle rounded-xl text-primary focus:bg-surface focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
        </div>
      </div>

      {/* Telas e Menus */}
      <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LuLayoutGrid className="w-4 h-4 text-badge-text" />
            <h3 className="text-xs font-bold text-primary">
              Telas e Menus ({selectedScreenCodes.length} selecionadas)
            </h3>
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {screenCatalog.map((group) => {
            const moduleCodes = group.screens.map((s) => s.code);
            const checkedCount = moduleCodes.filter((item) =>
              selectedScreenCodes.includes(item)
            ).length;
            const allChecked =
              moduleCodes.length > 0 && checkedCount === moduleCodes.length;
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
                      handleToggleModuleScreens(moduleCodes, nextChecked)
                    }
                    label={group.module_label}
                    className="[&_span:last-child]:text-xs [&_span:last-child]:font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleModuleScreens(moduleCodes, !allChecked)
                    }
                    className="text-[11px] font-semibold text-badge-text hover:underline cursor-pointer"
                  >
                    {allChecked ? "Desmarcar" : "Marcar módulo"}
                  </button>
                </div>

                <div className="space-y-2">
                  {group.screens.map((scr) => {
                    const checked = selectedScreenCodes.includes(scr.code);
                    return (
                      <div
                        key={scr.public_id}
                        className="flex items-start gap-2.5"
                      >
                        <CustomCheckbox
                          checked={checked}
                          onChange={() => handleToggleScreen(scr.code)}
                          className="mt-0.5"
                        />
                        <div
                          onClick={() => handleToggleScreen(scr.code)}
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
      </div>

      {/* Permissões */}
      <div className="bg-surface border border-borderSubtle rounded-2xl p-5 shadow-sm space-y-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <LuShield className="w-4 h-4 text-badge-text" />
            <h3 className="text-xs font-bold text-primary">
              Permissões ({permissionCodes.length} selecionadas)
            </h3>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <button
              type="button"
              onClick={() =>
                setPermissionCodes(permissionsCatalog.map((p) => p.code))
              }
              className="text-badge-text font-semibold hover:underline cursor-pointer"
            >
              Marcar todas
            </button>
            <span className="text-secondary">·</span>
            <button
              type="button"
              onClick={() => setPermissionCodes([])}
              className="text-secondary hover:text-primary font-semibold hover:underline cursor-pointer"
            >
              Limpar
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {permissionsGrouped.map((group) => {
            const moduleCodes = group.permissions.map((p) => p.code);
            const checkedCount = moduleCodes.filter((item) =>
              permissionCodes.includes(item)
            ).length;
            const allChecked =
              moduleCodes.length > 0 && checkedCount === moduleCodes.length;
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
                      handleToggleModulePermissions(moduleCodes, nextChecked)
                    }
                    label={group.module_label}
                    className="[&_span:last-child]:text-xs [&_span:last-child]:font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleToggleModulePermissions(moduleCodes, !allChecked)
                    }
                    className="text-[11px] font-semibold text-badge-text hover:underline cursor-pointer"
                  >
                    {allChecked ? "Desmarcar" : "Marcar módulo"}
                  </button>
                </div>

                <div className="space-y-2">
                  {group.permissions.map((perm) => {
                    const checked = permissionCodes.includes(perm.code);
                    return (
                      <div
                        key={perm.public_id}
                        className="flex items-start gap-2.5"
                      >
                        <CustomCheckbox
                          checked={checked}
                          onChange={() => handleTogglePermission(perm.code)}
                          className="mt-0.5"
                        />
                        <div
                          onClick={() => handleTogglePermission(perm.code)}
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
      </div>
    </form>
  );
}

export default function RoleDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-surface border border-borderSubtle rounded-2xl p-4 flex items-center gap-2 text-xs text-secondary">
          <LuLoader className="w-4 h-4 animate-spin" />
          <span>Carregando página do perfil...</span>
        </div>
      }
    >
      <RoleDetailContent />
    </Suspense>
  );
}