"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  fetchPermissionStatsRequest,
  fetchPermissionsCatalogRequest,
  fetchPermissionsGroupedRequest,
  fetchRolesRequest,
  fetchRoleOnlyRequest,
  createRoleRequest,
  updateRoleRequest,
  deleteRoleRequest,
  fetchUserAccessesRequest,
  fetchUserAccessByIdRequest,
  updateUserAccessRequest,
  openCreateRoleModal,
  openEditRoleModal,
  closeRoleModal,
  openEditUserAccessModal,
  closeUserAccessModal,
} from "@/store/slices/permissionSlice";
import {
  RoleFormData,
  RoleFormErrors,
  RoleTableItem,
  SystemUserAccessFormData,
  SystemUserAccessTableItem,
} from "@/types/permission";

export interface RoleUiFilters {
  search: string;
  module: string;
  status_public_id: string;
  is_system: "ALL" | "true" | "false";
}

export interface UserAccessUiFilters {
  search: string;
  role_public_id: string;
  has_overrides: "ALL" | "true" | "false";
}

const DEFAULT_ROLE_FILTERS: RoleUiFilters = {
  search: "",
  module: "ALL",
  status_public_id: "ALL",
  is_system: "ALL",
};

const DEFAULT_USER_FILTERS: UserAccessUiFilters = {
  search: "",
  role_public_id: "ALL",
  has_overrides: "ALL",
};

export function usePermission() {
  const dispatch = useAppDispatch();

  const {
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog,

    roles,
    selectedRole,
    rolesPage,
    rolesPageSize,
    rolesTotalItems,
    rolesTotalPages,
    loadingRoles,
    loadingRoleDetail,

    userAccesses,
    selectedUserAccess,
    usersPage,
    usersPageSize,
    usersTotalItems,
    usersTotalPages,
    loadingUserAccesses,
    loadingUserAccessDetail,

    stats,
    loadingStats,

    roleModalOpen,
    userAccessModalOpen,

    submitting,
    error,
    successMessage,
  } = useAppSelector((state) => state.permissions);

  const globalStatuses = useAppSelector(
    (state) =>
      (
        state as {
          status?: {
            items?: { public_id: string; code: string; name: string }[];
          };
        }
      ).status?.items ?? []
  );

  // --- Filtros e paginação ---
  const [roleFilters, setRoleFilters] =
    useState<RoleUiFilters>(DEFAULT_ROLE_FILTERS);
  const [rolesCurrentPage, setRolesCurrentPage] = useState(1);

  const [userFilters, setUserFilters] =
    useState<UserAccessUiFilters>(DEFAULT_USER_FILTERS);
  const [usersCurrentPage, setUsersCurrentPage] = useState(1);

  const defaultActiveStatusId = useMemo(() => {
    const active = globalStatuses.find(
      (s) =>
        s.code?.toUpperCase() === "ACTIVE" || s.name?.toUpperCase() === "ATIVO"
    );
    return active?.public_id ?? globalStatuses[0]?.public_id ?? "";
  }, [globalStatuses]);

  // --- Formulário de Perfil ---
  const [roleFormData, setRoleFormData] = useState<RoleFormData>({
    name: "",
    code: "",
    description: "",
    status_id: "",
    permission_codes: [],
  });
  const [roleFormErrors, setRoleFormErrors] = useState<RoleFormErrors>({});

  // --- Formulário de Acesso por Usuário ---
  const [userAccessFormData, setUserAccessFormData] =
    useState<SystemUserAccessFormData>({
      role_public_id: "",
      allow_permissions: [],
      deny_permissions: [],
    });

  // --- Carregamento inicial ---
  useEffect(() => {
    if (permissionsCatalog.length === 0 && !loadingCatalog) {
      dispatch(fetchPermissionsCatalogRequest());
    }
    if (permissionsGrouped.length === 0 && !loadingCatalog) {
      dispatch(fetchPermissionsGroupedRequest());
    }
    if (!loadingStats && stats.total_permissions === 0) {
      dispatch(fetchPermissionStatsRequest());
    }
  }, [
    dispatch,
    permissionsCatalog.length,
    permissionsGrouped.length,
    loadingCatalog,
    loadingStats,
    stats.total_permissions,
  ]);

  useEffect(() => {
    dispatch(
      fetchRolesRequest({
        search: roleFilters.search || undefined,
        module: roleFilters.module !== "ALL" ? roleFilters.module : undefined,
        status_public_id:
          roleFilters.status_public_id !== "ALL"
            ? roleFilters.status_public_id
            : undefined,
        is_system:
          roleFilters.is_system === "ALL"
            ? undefined
            : roleFilters.is_system === "true",
        page: rolesCurrentPage,
        page_size: rolesPageSize || 20,
      })
    );
  }, [dispatch, roleFilters, rolesCurrentPage, rolesPageSize]);

  useEffect(() => {
    dispatch(
      fetchUserAccessesRequest({
        search: userFilters.search || undefined,
        role_public_id:
          userFilters.role_public_id !== "ALL"
            ? userFilters.role_public_id
            : undefined,
        has_overrides:
          userFilters.has_overrides === "ALL"
            ? undefined
            : userFilters.has_overrides === "true",
        page: usersCurrentPage,
        page_size: usersPageSize || 20,
      })
    );
  }, [dispatch, userFilters, usersCurrentPage, usersPageSize]);

  // --- Sincroniza formulário de Perfil quando modal abre ou detalhe chega ---
  useEffect(() => {
    if (!roleModalOpen) return;

    if (!selectedRole) {
      setRoleFormData({
        name: "",
        code: "",
        description: "",
        status_id: defaultActiveStatusId,
        permission_codes: [],
      });
      setRoleFormErrors({});
      return;
    }

    setRoleFormData({
      name: selectedRole.name,
      code: selectedRole.code,
      description: selectedRole.description ?? "",
      status_id: selectedRole.status_public_id ?? defaultActiveStatusId,
      permission_codes: [...(selectedRole.permission_codes ?? [])],
    });
    setRoleFormErrors({});
  }, [roleModalOpen, selectedRole, defaultActiveStatusId]);

  // --- Sincroniza formulário de Usuário quando modal abre ou detalhe chega ---
  useEffect(() => {
    if (!userAccessModalOpen || !selectedUserAccess) return;

    setUserAccessFormData({
      role_public_id: selectedUserAccess.role_public_id ?? "",
      allow_permissions: [...(selectedUserAccess.allow_permissions ?? [])],
      deny_permissions: [...(selectedUserAccess.deny_permissions ?? [])],
    });
  }, [userAccessModalOpen, selectedUserAccess]);

  // --- Opções de Selects ---
  const statusOptions = useMemo(
    () =>
      globalStatuses.length > 0
        ? globalStatuses.map((s) => ({
            value: s.public_id,
            label: s.name,
            code: s.code,
          }))
        : [
            { value: "ACTIVE", label: "Ativo", code: "ACTIVE" },
            { value: "INACTIVE", label: "Inativo", code: "INACTIVE" },
          ],
    [globalStatuses]
  );

  const statusFilterOptions = useMemo(
    () => [{ value: "ALL", label: "Todos os status" }, ...statusOptions],
    [statusOptions]
  );

  const moduleFilterOptions = useMemo(
    () => [
      { value: "ALL", label: "Todos os módulos" },
      ...permissionsGrouped.map((g) => ({
        value: g.module,
        label: g.module_label,
      })),
    ],
    [permissionsGrouped]
  );

  const roleOptions = useMemo(
    () =>
      roles.map((r) => ({
        value: r.public_id,
        label: r.name,
        code: r.code,
      })),
    [roles]
  );

  const roleFilterOptions = useMemo(
    () => [{ value: "ALL", label: "Todos os perfis" }, ...roleOptions],
    [roleOptions]
  );

  // --- Indicadores de filtros ativos ---
  const hasActiveRoleFilters = useMemo(
    () =>
      roleFilters.search.trim() !== "" ||
      roleFilters.module !== "ALL" ||
      roleFilters.status_public_id !== "ALL" ||
      roleFilters.is_system !== "ALL",
    [roleFilters]
  );

  const hasActiveUserFilters = useMemo(
    () =>
      userFilters.search.trim() !== "" ||
      userFilters.role_public_id !== "ALL" ||
      userFilters.has_overrides !== "ALL",
    [userFilters]
  );

  // --- Handlers de Filtros — Perfis ---
  const handleRoleSearchChange = useCallback((search: string) => {
    setRolesCurrentPage(1);
    setRoleFilters((prev) => ({ ...prev, search }));
  }, []);

  const handleRoleFilterChange = useCallback(
    <K extends keyof RoleUiFilters>(field: K, value: RoleUiFilters[K]) => {
      setRolesCurrentPage(1);
      setRoleFilters((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleResetRoleFilters = useCallback(() => {
    setRolesCurrentPage(1);
    setRoleFilters(DEFAULT_ROLE_FILTERS);
  }, []);

  // --- Handlers de Filtros — Operadores ---
  const handleUserSearchChange = useCallback((search: string) => {
    setUsersCurrentPage(1);
    setUserFilters((prev) => ({ ...prev, search }));
  }, []);

  const handleUserFilterChange = useCallback(
    <K extends keyof UserAccessUiFilters>(
      field: K,
      value: UserAccessUiFilters[K]
    ) => {
      setUsersCurrentPage(1);
      setUserFilters((prev) => ({ ...prev, [field]: value }));
    },
    []
  );

  const handleResetUserFilters = useCallback(() => {
    setUsersCurrentPage(1);
    setUserFilters(DEFAULT_USER_FILTERS);
  }, []);

  // --- Refresh Manual ---
  const handleRefresh = useCallback(() => {
    dispatch(fetchPermissionsCatalogRequest());
    dispatch(fetchPermissionsGroupedRequest());
    dispatch(fetchPermissionStatsRequest());
    dispatch(
      fetchRolesRequest({
        search: roleFilters.search || undefined,
        module: roleFilters.module !== "ALL" ? roleFilters.module : undefined,
        status_public_id:
          roleFilters.status_public_id !== "ALL"
            ? roleFilters.status_public_id
            : undefined,
        is_system:
          roleFilters.is_system === "ALL"
            ? undefined
            : roleFilters.is_system === "true",
        page: rolesCurrentPage,
        page_size: rolesPageSize || 20,
      })
    );
    dispatch(
      fetchUserAccessesRequest({
        search: userFilters.search || undefined,
        role_public_id:
          userFilters.role_public_id !== "ALL"
            ? userFilters.role_public_id
            : undefined,
        has_overrides:
          userFilters.has_overrides === "ALL"
            ? undefined
            : userFilters.has_overrides === "true",
        page: usersCurrentPage,
        page_size: usersPageSize || 20,
      })
    );
  }, [
    dispatch,
    roleFilters,
    rolesCurrentPage,
    rolesPageSize,
    userFilters,
    usersCurrentPage,
    usersPageSize,
  ]);

  // --- Handlers Modal de Perfil ---
  const handleOpenCreateRoleModal = useCallback(() => {
    dispatch(openCreateRoleModal());
  }, [dispatch]);

  const handleOpenEditRoleModal = useCallback(
    (role: RoleTableItem) => {
      dispatch(openEditRoleModal(role));
      dispatch(fetchRoleOnlyRequest(role.public_id));
    },
    [dispatch]
  );

  const handleCloseRoleModal = useCallback(() => {
    dispatch(closeRoleModal());
    setRoleFormErrors({});
  }, [dispatch]);

  const handleRoleFormFieldChange = useCallback(
    <K extends keyof RoleFormData>(field: K, value: RoleFormData[K]) => {
      setRoleFormData((prev) => {
        const next = { ...prev, [field]: value };
        if (field === "code" && typeof value === "string") {
          next.code = value.toUpperCase().replace(/[^A-Z0-9_]/g, "");
        }
        return next;
      });
      setRoleFormErrors((prev) => ({ ...prev, [field]: undefined }));
    },
    []
  );

  const handleToggleRolePermission = useCallback((code: string) => {
    setRoleFormData((prev) => {
      const exists = prev.permission_codes.includes(code);
      return {
        ...prev,
        permission_codes: exists
          ? prev.permission_codes.filter((c) => c !== code)
          : [...prev.permission_codes, code],
      };
    });
  }, []);

  const handleToggleRoleModulePermissions = useCallback(
    (moduleCodes: string[], checked: boolean) => {
      setRoleFormData((prev) => {
        const set = new Set(prev.permission_codes);
        if (checked) {
          moduleCodes.forEach((c) => set.add(c));
        } else {
          moduleCodes.forEach((c) => set.delete(c));
        }
        return { ...prev, permission_codes: Array.from(set) };
      });
    },
    []
  );

  const handleSubmitRoleForm = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const errors: RoleFormErrors = {};

      if (!roleFormData.name.trim()) {
        errors.name = "Informe o nome do perfil.";
      }
      if (!roleFormData.code.trim()) {
        errors.code = "Informe o código identificador do perfil.";
      }

      if (Object.keys(errors).length > 0) {
        setRoleFormErrors(errors);
        return;
      }

      const statusPublicId =
        roleFormData.status_id &&
        roleFormData.status_id !== "ACTIVE" &&
        roleFormData.status_id !== "INACTIVE"
          ? roleFormData.status_id
          : defaultActiveStatusId || null;

      if (selectedRole) {
        dispatch(
          updateRoleRequest({
            publicId: selectedRole.public_id,
            data: {
              name: roleFormData.name.trim(),
              code: selectedRole.is_system
                ? undefined
                : roleFormData.code.trim().toUpperCase(),
              description: roleFormData.description.trim() || null,
              status_public_id: selectedRole.is_system
                ? undefined
                : statusPublicId,
              permission_codes: roleFormData.permission_codes,
            },
          })
        );
      } else {
        dispatch(
          createRoleRequest({
            name: roleFormData.name.trim(),
            code: roleFormData.code.trim().toUpperCase(),
            description: roleFormData.description.trim() || null,
            status_public_id: statusPublicId,
            permission_codes: roleFormData.permission_codes,
          })
        );
      }
    },
    [dispatch, selectedRole, roleFormData, defaultActiveStatusId]
  );

  const handleDeleteRole = useCallback(
    (publicId: string) => {
      dispatch(deleteRoleRequest(publicId));
    },
    [dispatch]
  );

  // --- Handlers Modal de Usuário ---
  const handleOpenEditUserAccessModal = useCallback(
    (user: SystemUserAccessTableItem) => {
      dispatch(openEditUserAccessModal(user));
      dispatch(fetchUserAccessByIdRequest(user.user_public_id));
    },
    [dispatch]
  );

  const handleCloseUserAccessModal = useCallback(() => {
    dispatch(closeUserAccessModal());
  }, [dispatch]);

  const handleUserRoleChange = useCallback((rolePublicId: string) => {
    setUserAccessFormData((prev) => ({
      ...prev,
      role_public_id: rolePublicId,
    }));
  }, []);

  const handleSetUserPermissionEffect = useCallback(
    (code: string, effect: "INHERIT" | "ALLOW" | "DENY") => {
      setUserAccessFormData((prev) => {
        const allow = prev.allow_permissions.filter((c) => c !== code);
        const deny = prev.deny_permissions.filter((c) => c !== code);

        if (effect === "ALLOW") allow.push(code);
        if (effect === "DENY") deny.push(code);

        return {
          ...prev,
          allow_permissions: allow,
          deny_permissions: deny,
        };
      });
    },
    []
  );

  const previewEffectivePermissions = useMemo(() => {
    const matchedRole = roles.find(
      (r) => r.public_id === userAccessFormData.role_public_id
    );
    const baseCodes = matchedRole
      ? matchedRole.permission_codes
      : selectedUserAccess?.role_public_id ===
          userAccessFormData.role_public_id
        ? (selectedUserAccess.role_permission_codes ?? [])
        : [];

    const effective = new Set<string>(baseCodes);
    userAccessFormData.allow_permissions.forEach((c) => effective.add(c));
    userAccessFormData.deny_permissions.forEach((c) => effective.delete(c));
    return Array.from(effective);
  }, [roles, selectedUserAccess, userAccessFormData]);

  const handleSubmitUserAccessForm = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (!selectedUserAccess) return;

      dispatch(
        updateUserAccessRequest({
          userPublicId: selectedUserAccess.user_public_id,
          data: {
            role_public_id: userAccessFormData.role_public_id || null,
            allow_permissions: userAccessFormData.allow_permissions,
            deny_permissions: userAccessFormData.deny_permissions,
          },
        })
      );
    },
    [dispatch, selectedUserAccess, userAccessFormData]
  );

  return {
    // Catálogo
    permissionsCatalog,
    permissionsGrouped,
    loadingCatalog,

    // Perfis
    roles,
    selectedRole,
    editingRole: selectedRole,
    rolesPage,
    rolesTotalItems,
    rolesTotalPages,
    loadingRoles,
    loadingRoleDetail,

    // Operadores
    userAccesses,
    selectedUserAccess,
    editingUserAccess: selectedUserAccess,
    usersPage,
    usersTotalItems,
    usersTotalPages,
    loadingUserAccesses,
    loadingUserAccessDetail,

    // KPIs e feedback
    stats,
    loadingStats,
    submitting,
    error,
    successMessage,

    // Opções
    statusOptions,
    statusFilterOptions,
    moduleFilterOptions,
    roleOptions,
    roleFilterOptions,

    // Filtros — Perfis
    roleFilters,
    hasActiveRoleFilters,
    setRolesCurrentPage,
    handleRoleFilterChange,
    handleRoleSearchChange,
    handleResetRoleFilters,

    // Filtros — Operadores
    userFilters,
    hasActiveUserFilters,
    setUsersCurrentPage,
    handleUserFilterChange,
    handleUserSearchChange,
    handleResetUserFilters,

    // Refresh
    handleRefresh,

    // Modal e formulário — Perfis
    roleModalOpen,
    roleFormData,
    roleFormErrors,
    handleOpenCreateRoleModal,
    handleOpenEditRoleModal,
    handleCloseRoleModal,
    handleRoleFormFieldChange,
    handleToggleRolePermission,
    handleToggleRoleModulePermissions,
    handleSubmitRoleForm,
    handleDeleteRole,

    // Modal e formulário — Operadores
    userAccessModalOpen,
    userAccessFormData,
    previewEffectivePermissions,
    handleOpenEditUserAccessModal,
    handleCloseUserAccessModal,
    handleUserRoleChange,
    handleSetUserPermissionEffect,
    handleSubmitUserAccessForm,
  };
}