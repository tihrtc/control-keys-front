import { SortDirection } from "@/types/shared";

export type RoleStatusCode = "ACTIVE" | "INACTIVE" | "DELETE" | (string & {});

export type PermissionModuleCode =
  | "movements"
  | "keys"
  | "collaborators"
  | "permissions"
  | "reports"
  | "settings"
  | (string & {});

export type PermissionOverrideEffect = "ALLOW" | "DENY";

// ==========================================
// Telas e Menus de Navegação (tb_screens)
// ==========================================

export interface ScreenMenuNode {
  public_id: string;
  code: string;
  name: string;
  route: string;
  icon: string | null;
  module: PermissionModuleCode;
  sort_order: number;
  is_visible: boolean;
  permission_code: string | null;
  children: ScreenMenuNode[];
}

export interface ScreenItem {
  public_id: string;
  code: string;
  name: string;
  route: string;
  icon: string | null;
  module: PermissionModuleCode;
  sort_order: number;
  is_visible: boolean;
  parent_public_id: string | null;
  permission_code: string | null;
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
  status_name?: string | null;
  status_color?: string | null;
  created_at?: string | null;
}

export interface ScreenModuleGroup {
  module: PermissionModuleCode;
  module_label: string;
  screens: ScreenItem[];
}

export interface UserEffectiveScreens {
  user_public_id: string;
  role_screen_codes: string[];
  allow_screens: string[];
  deny_screens: string[];
  effective_screen_codes: string[];
  menu_tree: ScreenMenuNode[];
}

export interface ScreenState {
  myMenuTree: ScreenMenuNode[];
  allowedRoutes: string[];
  screenCatalog: ScreenModuleGroup[];
  loadingMenu: boolean;
  loadingCatalog: boolean;
  error: string | null;
}

// ==========================================
// Catálogo de Permissões (tb_permissions)
// ==========================================

export interface PermissionItem {
  public_id: string;
  code: string;
  name: string;
  module: PermissionModuleCode;
  description?: string | null;
  created_at?: string | null;
}

export interface PermissionModuleGroup {
  module: PermissionModuleCode;
  module_label: string;
  permissions: PermissionItem[];
}

// ==========================================
// Perfis de Acesso (tb_roles)
// ==========================================

/** Item enxuto retornado na listagem paginada da tabela (RoleTableItemResponse) */
export interface RoleTableItem {
  public_id: string;
  code: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
  status_name?: string | null;
  status_color?: string | null;
  permissions_count: number;
  screens_count?: number;
  users_count: number;
  permission_codes: string[];
  screen_codes?: string[];
  created_at?: string | null;
}

/** Resposta do endpoint GET /permissions/roles/{public_id}/only (RoleOnlyData) */
export interface RoleOnlyItem {
  public_id: string;
  code: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  status_public_id?: string | null;
  permission_codes: string[];
  screen_codes?: string[];
}

/** Item completo (GET /permissions/roles/{public_id}, POST /permissions/roles, PATCH /permissions/roles/{public_id}) */
export interface RoleItem {
  public_id: string;
  code: string;
  name: string;
  description?: string | null;
  is_system: boolean;
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
  status_name?: string | null;
  status_color?: string | null;
  permissions_count?: number;
  screens_count?: number;
  users_count: number;
  permissions: PermissionItem[];
  permission_codes: string[];
  screen_codes?: string[];
  created_at?: string | null;
  updated_at?: string | null;
}

/** Tipo unificado para o perfil selecionado nos modais (tabela + detalhe parcial) */
export type SelectedRoleItem = Omit<RoleTableItem, "permissions_count"> & {
  permissions_count?: number;
} & Partial<Omit<RoleItem, keyof RoleTableItem>>;

export interface CreateRolePayload {
  code: string;
  name: string;
  description?: string | null;
  status_public_id?: string | null;
  permission_codes: string[];
  screen_codes?: string[];
}

export interface UpdateRolePayload {
  code?: string;
  name?: string;
  description?: string | null;
  status_public_id?: string | null;
  permission_codes?: string[];
  screen_codes?: string[];
}

export interface RoleFormData {
  code: string;
  name: string;
  description: string;
  status_id: string;
  permission_codes: string[];
  screen_codes?: string[];
}

export interface RoleFormErrors {
  code?: string;
  name?: string;
}

export interface RoleListParams {
  search?: string;
  code?: string;
  module?: string;
  is_system?: boolean;
  status_public_id?: string;
  all?: boolean;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: SortDirection;
}

export type RoleSearchAllParams = Omit<RoleListParams, "page" | "page_size"> & {
  all?: boolean;
  page?: number;
  page_size?: number;
};

export interface PaginatedRolesData {
  items: RoleTableItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface BackendPaginatedRolesResponse {
  items: RoleTableItem[];
  pagination?: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  page?: number;
  page_size?: number;
  total_items?: number;
  total_pages?: number;
}

// ==========================================
// Associação de Telas ao Perfil (tb_role_screens)
// ==========================================

export interface RoleScreenAssignmentItemPayload {
  screen_public_id: string;
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
}

export interface UpdateRoleScreensPayload {
  screen_public_ids?: string[];
  items?: RoleScreenAssignmentItemPayload[];
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
  replace?: boolean;
}

export interface RoleScreenLinkItem {
  screen_public_id: string;
  screen_code: string;
  screen_name: string;
  status_public_id?: string | null;
  status_code?: RoleStatusCode | null;
  status_name?: string | null;
}

// ==========================================
// Acessos por Usuário do Sistema
// (tb_system_user_roles, tb_system_user_permissions & tb_system_user_screens)
// ==========================================

export interface UserPermissionOverrideItem {
  permission_code: string;
  permission_name?: string | null;
  effect: PermissionOverrideEffect;
}

/** Item enxuto retornado na tabela paginada de operadores (SystemUserAccessTableItemResponse) */
export interface SystemUserAccessTableItem {
  user_public_id: string;
  name: string;
  email: string;
  registration_number?: string | null;
  role_public_id?: string | null;
  role_code?: string | null;
  role_name?: string | null;
  allow_permissions: string[];
  deny_permissions: string[];
  effective_permissions: string[];
  effective_permissions_count: number;
  allow_screens?: string[];
  deny_screens?: string[];
  effective_screens?: string[];
  effective_screens_count?: number;
}

/** Detalhes completos de perfil e exceções de um operador (SystemUserAccessDetailResponse) */
export interface SystemUserAccessDetailItem {
  user_public_id: string;
  name: string;
  email: string;
  registration_number?: string | null;
  role_public_id?: string | null;
  role_code?: string | null;
  role_name?: string | null;
  role_permission_codes: string[];
  role_screen_codes?: string[];
  overrides: UserPermissionOverrideItem[];
  allow_permissions: string[];
  deny_permissions: string[];
  effective_permissions: string[];
  effective_permissions_count?: number;
  allow_screens?: string[];
  deny_screens?: string[];
  effective_screens?: string[];
  effective_screens_count?: number;
}

/** Tipo unificado para o acesso de usuário selecionado nos modais (tabela + detalhe parcial) */
export type SelectedUserAccessItem = Omit<
  SystemUserAccessTableItem,
  "effective_permissions_count"
> & {
  effective_permissions_count?: number;
} & Partial<Omit<SystemUserAccessDetailItem, keyof SystemUserAccessTableItem>>;

export interface UpdateSystemUserAccessPayload {
  role_public_id?: string | null;
  allow_permissions: string[];
  deny_permissions: string[];
  allow_screens?: string[];
  deny_screens?: string[];
}

export interface SystemUserAccessFormData {
  role_public_id: string;
  allow_permissions: string[];
  deny_permissions: string[];
  allow_screens?: string[];
  deny_screens?: string[];
}

export interface SystemUserAccessListParams {
  search?: string;
  role_public_id?: string;
  has_overrides?: boolean;
  all?: boolean;
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: SortDirection;
}

export interface PaginatedSystemUserAccessData {
  items: SystemUserAccessTableItem[];
  page: number;
  page_size: number;
  total_items: number;
  total_pages: number;
}

export interface BackendPaginatedSystemUserAccessResponse {
  items: SystemUserAccessTableItem[];
  pagination?: {
    page: number;
    page_size: number;
    total_items: number;
    total_pages: number;
  };
  page?: number;
  page_size?: number;
  total_items?: number;
  total_pages?: number;
}

// ==========================================
// KPIs e Estado Redux (PermissionState)
// ==========================================

export interface PermissionStats {
  total_roles: number;
  active_roles: number;
  total_permissions: number;
  total_assigned_users: number;
}

export interface PermissionState {
  permissionsCatalog: PermissionItem[];
  permissionsGrouped: PermissionModuleGroup[];
  loadingCatalog: boolean;

  roles: RoleTableItem[];
  selectedRole: SelectedRoleItem | null;
  rolesPage: number;
  rolesPageSize: number;
  rolesTotalItems: number;
  rolesTotalPages: number;
  loadingRoles: boolean;
  loadingRoleDetail: boolean;

  userAccesses: SystemUserAccessTableItem[];
  selectedUserAccess: SelectedUserAccessItem | null;
  usersPage: number;
  usersPageSize: number;
  usersTotalItems: number;
  usersTotalPages: number;
  loadingUserAccesses: boolean;
  loadingUserAccessDetail: boolean;

  stats: PermissionStats;
  loadingStats: boolean;

  submitting: boolean;
  error: string | null;
  successMessage: string | null;
}