import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  CreateRolePayload,
  PaginatedRolesData,
  PaginatedSystemUserAccessData,
  PermissionItem,
  PermissionModuleGroup,
  PermissionState,
  PermissionStats,
  RoleItem,
  RoleListParams,
  RoleOnlyItem,
  RoleScreenLinkItem,
  RoleTableItem,
  SelectedRoleItem,
  SelectedUserAccessItem,
  SystemUserAccessDetailItem,
  SystemUserAccessListParams,
  SystemUserAccessTableItem,
  UpdateRolePayload,
  UpdateRoleScreensPayload,
  UpdateSystemUserAccessPayload,
} from "@/types/permission";

interface ExtendedPermissionState extends PermissionState {
  rolesFetchRequestId?: number;
  usersFetchRequestId?: number;
  roleModalOpen: boolean;
  userAccessModalOpen: boolean;
}

const initialState: ExtendedPermissionState = {
  permissionsCatalog: [],
  permissionsGrouped: [],
  loadingCatalog: false,

  roles: [],
  selectedRole: null,
  rolesPage: 1,
  rolesPageSize: 20,
  rolesTotalItems: 0,
  rolesTotalPages: 1,
  loadingRoles: false,
  loadingRoleDetail: false,

  userAccesses: [],
  selectedUserAccess: null,
  usersPage: 1,
  usersPageSize: 20,
  usersTotalItems: 0,
  usersTotalPages: 1,
  loadingUserAccesses: false,
  loadingUserAccessDetail: false,

  stats: {
    total_roles: 0,
    active_roles: 0,
    total_permissions: 0,
    total_assigned_users: 0,
  },
  loadingStats: false,

  submitting: false,
  error: null,
  successMessage: null,
  rolesFetchRequestId: 0,
  usersFetchRequestId: 0,
  roleModalOpen: false,
  userAccessModalOpen: false,
};

function toSafeNumber(value: unknown, fallback: number, min = 0): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < min) {
    return fallback;
  }
  return num;
}

function toRoleTableItem(item: RoleItem | RoleTableItem): RoleTableItem {
  const permissionCodes = Array.isArray(item.permission_codes)
    ? item.permission_codes
    : [];
  const screenCodes = Array.isArray(item.screen_codes)
    ? item.screen_codes
    : [];

  return {
    public_id: item.public_id,
    code: item.code,
    name: item.name,
    description: item.description ?? null,
    is_system: Boolean(item.is_system),
    status_public_id: item.status_public_id ?? null,
    status_code: item.status_code ?? null,
    status_name: item.status_name ?? null,
    status_color: item.status_color ?? null,
    permissions_count:
      "permissions_count" in item && typeof item.permissions_count === "number"
        ? item.permissions_count
        : permissionCodes.length,
    screens_count:
      "screens_count" in item && typeof item.screens_count === "number"
        ? item.screens_count
        : screenCodes.length,
    users_count: toSafeNumber(item.users_count, 0, 0),
    permission_codes: permissionCodes,
    screen_codes: screenCodes,
    created_at: item.created_at ?? null,
  };
}

function toUserAccessTableItem(
  item: SystemUserAccessDetailItem | SystemUserAccessTableItem
): SystemUserAccessTableItem {
  const effectivePermissions = Array.isArray(item.effective_permissions)
    ? item.effective_permissions
    : [];

  return {
    user_public_id: item.user_public_id,
    name: item.name,
    email: item.email,
    registration_number: item.registration_number ?? null,
    role_public_id: item.role_public_id ?? null,
    role_code: item.role_code ?? null,
    role_name: item.role_name ?? null,
    allow_permissions: Array.isArray(item.allow_permissions)
      ? item.allow_permissions
      : [],
    deny_permissions: Array.isArray(item.deny_permissions)
      ? item.deny_permissions
      : [],
    effective_permissions: effectivePermissions,
    effective_permissions_count:
      "effective_permissions_count" in item &&
      typeof item.effective_permissions_count === "number"
        ? item.effective_permissions_count
        : effectivePermissions.length,
    allow_screens: Array.isArray(item.allow_screens) ? item.allow_screens : [],
    deny_screens: Array.isArray(item.deny_screens) ? item.deny_screens : [],
    effective_screens: Array.isArray(item.effective_screens)
      ? item.effective_screens
      : [],
    effective_screens_count:
      "effective_screens_count" in item &&
      typeof item.effective_screens_count === "number"
        ? item.effective_screens_count
        : Array.isArray(item.effective_screens)
          ? item.effective_screens.length
          : 0,
  };
}

const permissionSlice = createSlice({
  name: "permissions",
  initialState,
  reducers: {
    // ==========================================
    // Estatísticas agregadas (/permissions/stats)
    // ==========================================
    fetchPermissionStatsRequest(state) {
      state.loadingStats = true;
    },
    fetchPermissionStatsSuccess(state, action: PayloadAction<PermissionStats>) {
      state.loadingStats = false;
      state.stats = {
        total_roles: toSafeNumber(action.payload?.total_roles, 0, 0),
        active_roles: toSafeNumber(action.payload?.active_roles, 0, 0),
        total_permissions: toSafeNumber(action.payload?.total_permissions, 0, 0),
        total_assigned_users: toSafeNumber(
          action.payload?.total_assigned_users,
          0,
          0
        ),
      };
    },
    fetchPermissionStatsFailure(state) {
      state.loadingStats = false;
    },

    // ==========================================
    // Catálogo de Permissões (/permissions/catalog)
    // ==========================================
    fetchPermissionsCatalogRequest(state) {
      state.loadingCatalog = true;
      state.error = null;
    },
    fetchPermissionsCatalogSuccess(
      state,
      action: PayloadAction<PermissionItem[]>
    ) {
      state.loadingCatalog = false;
      state.permissionsCatalog = Array.isArray(action.payload)
        ? action.payload
        : [];
      state.error = null;
    },
    fetchPermissionsCatalogFailure(state, action: PayloadAction<string>) {
      state.loadingCatalog = false;
      state.error = action.payload;
    },

    fetchPermissionsGroupedRequest(state) {
      state.loadingCatalog = true;
      state.error = null;
    },
    fetchPermissionsGroupedSuccess(
      state,
      action: PayloadAction<PermissionModuleGroup[]>
    ) {
      state.loadingCatalog = false;
      state.permissionsGrouped = Array.isArray(action.payload)
        ? action.payload
        : [];
      state.error = null;
    },
    fetchPermissionsGroupedFailure(state, action: PayloadAction<string>) {
      state.loadingCatalog = false;
      state.error = action.payload;
    },

    // ==========================================
    // Listagem Paginada de Perfis (/permissions/roles/search)
    // ==========================================
    fetchRolesRequest(
      state,
      _action: PayloadAction<RoleListParams | undefined>
    ) {
      state.rolesFetchRequestId = (state.rolesFetchRequestId ?? 0) + 1;
      state.loadingRoles = true;
      state.error = null;
    },
    fetchRolesSuccess(state, action: PayloadAction<PaginatedRolesData>) {
      const payload = action.payload;
      const items = Array.isArray(payload?.items) ? payload.items : [];
      const pageSize = toSafeNumber(
        payload?.page_size,
        state.rolesPageSize || 20,
        1
      );
      const totalItems = toSafeNumber(payload?.total_items, items.length, 0);
      const computedTotalPages = Math.max(1, Math.ceil(totalItems / pageSize));

      state.loadingRoles = false;
      state.roles = items;
      state.rolesPage = toSafeNumber(payload?.page, 1, 1);
      state.rolesPageSize = pageSize;
      state.rolesTotalItems = totalItems;
      state.rolesTotalPages = toSafeNumber(
        payload?.total_pages,
        computedTotalPages,
        1
      );
      state.error = null;
    },
    fetchRolesFailure(state, action: PayloadAction<string>) {
      state.loadingRoles = false;
      state.error = action.payload;
    },

    // Busca unitária completa (/permissions/roles/{public_id})
    fetchRoleByIdRequest(state, _action: PayloadAction<string>) {
      state.loadingRoleDetail = true;
      state.error = null;
    },
    fetchRoleByIdSuccess(state, action: PayloadAction<RoleItem>) {
      state.loadingRoleDetail = false;
      state.selectedRole = action.payload;
      state.roles = state.roles.map((r) =>
        r.public_id === action.payload.public_id
          ? toRoleTableItem(action.payload)
          : r
      );
      state.error = null;
    },
    fetchRoleByIdFailure(state, action: PayloadAction<string>) {
      state.loadingRoleDetail = false;
      state.error = action.payload;
    },

    // Busca leve para edição (/permissions/roles/{public_id}/only)
    fetchRoleOnlyRequest(state, _action: PayloadAction<string>) {
      state.loadingRoleDetail = true;
      state.error = null;
    },
    fetchRoleOnlySuccess(state, action: PayloadAction<RoleOnlyItem>) {
      state.loadingRoleDetail = false;
      if (state.selectedRole?.public_id === action.payload.public_id) {
        state.selectedRole = {
          ...state.selectedRole,
          ...action.payload,
        };
      } else {
        state.selectedRole = {
          permissions_count: action.payload.permission_codes?.length ?? 0,
          screens_count: action.payload.screen_codes?.length ?? 0,
          users_count: 0,
          ...action.payload,
        };
      }
      state.error = null;
    },
    fetchRoleOnlyFailure(state, action: PayloadAction<string>) {
      state.loadingRoleDetail = false;
      state.error = action.payload;
    },

    // Cadastro de Perfil (/permissions/roles)
    createRoleRequest(state, _action: PayloadAction<CreateRolePayload>) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    createRoleSuccess(state, action: PayloadAction<RoleItem>) {
      const pageSize = toSafeNumber(state.rolesPageSize, 20, 1);
      const currentTotal = toSafeNumber(
        state.rolesTotalItems,
        state.roles.length,
        0
      );
      const nextTotal = currentTotal + 1;

      state.submitting = false;

      if (toSafeNumber(state.rolesPage, 1, 1) === 1) {
        const withoutDuplicate = state.roles.filter(
          (r) => r.public_id !== action.payload.public_id
        );
        state.roles = [
          toRoleTableItem(action.payload),
          ...withoutDuplicate,
        ].slice(0, pageSize);
      }

      state.rolesTotalItems = nextTotal;
      state.rolesTotalPages = Math.max(1, Math.ceil(nextTotal / pageSize));
      state.roleModalOpen = false;
      state.selectedRole = null;
      state.successMessage = "Perfil de acesso criado com sucesso.";
      state.error = null;
    },
    createRoleFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Atualização de Perfil (/permissions/roles/{public_id})
    updateRoleRequest(
      state,
      _action: PayloadAction<{ publicId: string; data: UpdateRolePayload }>
    ) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    updateRoleSuccess(state, action: PayloadAction<RoleItem>) {
      state.submitting = false;
      state.roles = state.roles.map((r) =>
        r.public_id === action.payload.public_id
          ? toRoleTableItem(action.payload)
          : r
      );
      state.roleModalOpen = false;
      state.selectedRole = null;
      state.successMessage = "Perfil de acesso atualizado com sucesso.";
      state.error = null;
    },
    updateRoleFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Associação / Alteração de Status de Telas no Perfil (/permissions/roles/{public_id}/screens)
    updateRoleScreensRequest(
      state,
      _action: PayloadAction<{
        rolePublicId: string;
        data: UpdateRoleScreensPayload;
      }>
    ) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    updateRoleScreensSuccess(
      state,
      action: PayloadAction<{
        rolePublicId: string;
        items: RoleScreenLinkItem[];
      }>
    ) {
      const { rolePublicId, items } = action.payload;
      const links = Array.isArray(items) ? items : [];
      const activeScreenCodes = links
        .filter(
          (lnk) => (lnk.status_code ?? "ACTIVE").toString().toUpperCase() !== "INACTIVE"
        )
        .map((lnk) => lnk.screen_code)
        .filter(Boolean);

      state.submitting = false;
      state.roles = state.roles.map((r) =>
        r.public_id === rolePublicId
          ? {
              ...r,
              screen_codes: activeScreenCodes,
              screens_count: activeScreenCodes.length,
            }
          : r
      );

      if (state.selectedRole?.public_id === rolePublicId) {
        state.selectedRole = {
          ...state.selectedRole,
          screen_codes: activeScreenCodes,
          screens_count: activeScreenCodes.length,
        };
      }

      state.successMessage = "Telas do perfil atualizadas com sucesso.";
      state.error = null;
    },
    updateRoleScreensFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // Exclusão de Perfil (/permissions/roles/{public_id})
    deleteRoleRequest(state, _action: PayloadAction<string>) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    deleteRoleSuccess(state, action: PayloadAction<string>) {
      const pageSize = toSafeNumber(state.rolesPageSize, 20, 1);
      const currentTotal = toSafeNumber(
        state.rolesTotalItems,
        state.roles.length,
        0
      );
      const nextTotal = Math.max(0, currentTotal - 1);

      state.submitting = false;
      state.roles = state.roles.filter((r) => r.public_id !== action.payload);
      state.rolesTotalItems = nextTotal;
      state.rolesTotalPages = Math.max(1, Math.ceil(nextTotal / pageSize));
      if (state.selectedRole?.public_id === action.payload) {
        state.selectedRole = null;
      }
      state.successMessage = "Perfil de acesso removido com sucesso.";
      state.error = null;
    },
    deleteRoleFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // ==========================================
    // Acessos por Operador (/permissions/users/search)
    // ==========================================
    fetchUserAccessesRequest(
      state,
      _action: PayloadAction<SystemUserAccessListParams | undefined>
    ) {
      state.usersFetchRequestId = (state.usersFetchRequestId ?? 0) + 1;
      state.loadingUserAccesses = true;
      state.error = null;
    },
    fetchUserAccessesSuccess(
      state,
      action: PayloadAction<PaginatedSystemUserAccessData>
    ) {
      const payload = action.payload;
      const items = Array.isArray(payload?.items) ? payload.items : [];
      const pageSize = toSafeNumber(
        payload?.page_size,
        state.usersPageSize || 20,
        1
      );
      const totalItems = toSafeNumber(payload?.total_items, items.length, 0);
      const computedTotalPages = Math.max(1, Math.ceil(totalItems / pageSize));

      state.loadingUserAccesses = false;
      state.userAccesses = items;
      state.usersPage = toSafeNumber(payload?.page, 1, 1);
      state.usersPageSize = pageSize;
      state.usersTotalItems = totalItems;
      state.usersTotalPages = toSafeNumber(
        payload?.total_pages,
        computedTotalPages,
        1
      );
      state.error = null;
    },
    fetchUserAccessesFailure(state, action: PayloadAction<string>) {
      state.loadingUserAccesses = false;
      state.error = action.payload;
    },

    // Busca unitária de acesso do operador (/permissions/users/{user_public_id})
    fetchUserAccessByIdRequest(state, _action: PayloadAction<string>) {
      state.loadingUserAccessDetail = true;
      state.error = null;
    },
    fetchUserAccessByIdSuccess(
      state,
      action: PayloadAction<SystemUserAccessDetailItem>
    ) {
      state.loadingUserAccessDetail = false;
      state.selectedUserAccess = action.payload;
      state.userAccesses = state.userAccesses.map((u) =>
        u.user_public_id === action.payload.user_public_id
          ? toUserAccessTableItem(action.payload)
          : u
      );
      state.error = null;
    },
    fetchUserAccessByIdFailure(state, action: PayloadAction<string>) {
      state.loadingUserAccessDetail = false;
      state.error = action.payload;
    },

    // Atualização de Perfil e Exceções do Operador (/permissions/users/{user_public_id})
    updateUserAccessRequest(
      state,
      _action: PayloadAction<{
        userPublicId: string;
        data: UpdateSystemUserAccessPayload;
      }>
    ) {
      state.submitting = true;
      state.error = null;
      state.successMessage = null;
    },
    updateUserAccessSuccess(
      state,
      action: PayloadAction<SystemUserAccessDetailItem>
    ) {
      state.submitting = false;
      state.userAccesses = state.userAccesses.map((u) =>
        u.user_public_id === action.payload.user_public_id
          ? toUserAccessTableItem(action.payload)
          : u
      );
      state.userAccessModalOpen = false;
      state.selectedUserAccess = null;
      state.successMessage = "Permissões do usuário atualizadas com sucesso.";
      state.error = null;
    },
    updateUserAccessFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
      state.successMessage = null;
    },

    // ==========================================
    // Controles Globais dos Modais
    // ==========================================
    openCreateRoleModal(state) {
      state.selectedRole = null;
      state.roleModalOpen = true;
      state.error = null;
    },
    openEditRoleModal(state, action: PayloadAction<SelectedRoleItem>) {
      state.selectedRole = action.payload;
      state.roleModalOpen = true;
      state.error = null;
    },
    closeRoleModal(state) {
      state.roleModalOpen = false;
      state.selectedRole = null;
    },

    openEditUserAccessModal(
      state,
      action: PayloadAction<SelectedUserAccessItem>
    ) {
      state.selectedUserAccess = action.payload;
      state.userAccessModalOpen = true;
      state.error = null;
    },
    closeUserAccessModal(state) {
      state.userAccessModalOpen = false;
      state.selectedUserAccess = null;
    },

    // ==========================================
    // Utilitários de estado
    // ==========================================
    setSelectedRole(state, action: PayloadAction<SelectedRoleItem | null>) {
      state.selectedRole = action.payload;
    },
    setSelectedUserAccess(
      state,
      action: PayloadAction<SelectedUserAccessItem | null>
    ) {
      state.selectedUserAccess = action.payload;
    },
    clearPermissionFeedback(state) {
      state.error = null;
      state.successMessage = null;
    },
  },
});

export const {
  fetchPermissionStatsRequest,
  fetchPermissionStatsSuccess,
  fetchPermissionStatsFailure,
  fetchPermissionsCatalogRequest,
  fetchPermissionsCatalogSuccess,
  fetchPermissionsCatalogFailure,
  fetchPermissionsGroupedRequest,
  fetchPermissionsGroupedSuccess,
  fetchPermissionsGroupedFailure,
  fetchRolesRequest,
  fetchRolesSuccess,
  fetchRolesFailure,
  fetchRoleByIdRequest,
  fetchRoleByIdSuccess,
  fetchRoleByIdFailure,
  fetchRoleOnlyRequest,
  fetchRoleOnlySuccess,
  fetchRoleOnlyFailure,
  createRoleRequest,
  createRoleSuccess,
  createRoleFailure,
  updateRoleRequest,
  updateRoleSuccess,
  updateRoleFailure,
  updateRoleScreensRequest,
  updateRoleScreensSuccess,
  updateRoleScreensFailure,
  deleteRoleRequest,
  deleteRoleSuccess,
  deleteRoleFailure,
  fetchUserAccessesRequest,
  fetchUserAccessesSuccess,
  fetchUserAccessesFailure,
  fetchUserAccessByIdRequest,
  fetchUserAccessByIdSuccess,
  fetchUserAccessByIdFailure,
  updateUserAccessRequest,
  updateUserAccessSuccess,
  updateUserAccessFailure,
  openCreateRoleModal,
  openEditRoleModal,
  closeRoleModal,
  openEditUserAccessModal,
  closeUserAccessModal,
  setSelectedRole,
  setSelectedUserAccess,
  clearPermissionFeedback,
} = permissionSlice.actions;

export default permissionSlice.reducer;