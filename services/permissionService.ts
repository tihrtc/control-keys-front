import { api } from "@/lib/api";
import { ApiResponse } from "@/types/api";
import {
  BackendPaginatedRolesResponse,
  BackendPaginatedSystemUserAccessResponse,
  CreateRolePayload,
  PaginatedRolesData,
  PaginatedSystemUserAccessData,
  PermissionItem,
  PermissionModuleGroup,
  PermissionStats,
  RoleItem,
  RoleListParams,
  RoleOnlyItem,
  RoleTableItem,
  SystemUserAccessDetailItem,
  SystemUserAccessListParams,
  SystemUserAccessTableItem,
  UpdateRolePayload,
  UpdateSystemUserAccessPayload,
} from "@/types/permission";

export interface RoleScreenAssignmentItemPayload {
  screen_public_id: string;
  status_public_id?: string | null;
  status_code?: string | null;
}

export interface UpdateRoleScreensPayload {
  screen_public_ids?: string[];
  items?: RoleScreenAssignmentItemPayload[];
  status_public_id?: string | null;
  status_code?: string | null;
  replace?: boolean;
}

export interface RoleScreenLinkItem {
  screen_public_id: string;
  screen_code: string;
  screen_name: string;
  status_public_id?: string | null;
  status_code?: string | null;
  status_name?: string | null;
}

function normalizeRoleCode(code: string): string {
  return code
    .trim()
    .replace(/[^A-Za-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toUpperCase();
}

function sanitizePermissionCodes(codes?: string[]): string[] {
  if (!Array.isArray(codes)) return [];
  return Array.from(
    new Set(codes.map((c) => String(c ?? "").trim()).filter(Boolean))
  );
}

function sanitizeScreenPublicIds(ids?: string[]): string[] {
  if (!Array.isArray(ids)) return [];
  return Array.from(
    new Set(ids.map((id) => String(id ?? "").trim()).filter(Boolean))
  );
}

function sanitizeSearchParams(
  params?: Record<string, unknown>
): Record<string, unknown> {
  if (!params) return {};

  const sanitized: Record<string, unknown> = {};

  for (const [key, rawValue] of Object.entries(params)) {
    if (rawValue === undefined || rawValue === null) continue;

    if (Array.isArray(rawValue)) {
      const cleaned = rawValue
        .map((v) => String(v ?? "").trim())
        .filter((v) => v !== "" && v !== "ALL");
      if (cleaned.length > 0) {
        sanitized[key] = cleaned.join(",");
      }
      continue;
    }

    if (typeof rawValue === "string") {
      const trimmed = rawValue.trim();
      if (trimmed === "" || trimmed === "ALL") continue;
      sanitized[key] = trimmed;
      continue;
    }

    sanitized[key] = rawValue;
  }

  return sanitized;
}

function mapPaginatedRolesResponse(
  rawData: BackendPaginatedRolesResponse | RoleTableItem[] | undefined | null,
  fallbackPage = 1,
  fallbackPageSize = 20
): PaginatedRolesData {
  if (Array.isArray(rawData)) {
    return {
      items: rawData,
      page: fallbackPage,
      page_size: rawData.length || fallbackPageSize,
      total_items: rawData.length,
      total_pages: rawData.length > 0 ? 1 : 0,
    };
  }

  if (rawData && Array.isArray(rawData.items)) {
    const meta = rawData.pagination ?? rawData;
    return {
      items: rawData.items,
      page: meta.page ?? fallbackPage,
      page_size: meta.page_size ?? fallbackPageSize,
      total_items: meta.total_items ?? rawData.items.length,
      total_pages: meta.total_pages ?? (rawData.items.length > 0 ? 1 : 0),
    };
  }

  return {
    items: [],
    page: fallbackPage,
    page_size: fallbackPageSize,
    total_items: 0,
    total_pages: 0,
  };
}

function mapPaginatedUserAccessResponse(
  rawData:
    | BackendPaginatedSystemUserAccessResponse
    | SystemUserAccessTableItem[]
    | undefined
    | null,
  fallbackPage = 1,
  fallbackPageSize = 20
): PaginatedSystemUserAccessData {
  if (Array.isArray(rawData)) {
    return {
      items: rawData,
      page: fallbackPage,
      page_size: rawData.length || fallbackPageSize,
      total_items: rawData.length,
      total_pages: rawData.length > 0 ? 1 : 0,
    };
  }

  if (rawData && Array.isArray(rawData.items)) {
    const meta = rawData.pagination ?? rawData;
    return {
      items: rawData.items,
      page: meta.page ?? fallbackPage,
      page_size: meta.page_size ?? fallbackPageSize,
      total_items: meta.total_items ?? rawData.items.length,
      total_pages: meta.total_pages ?? (rawData.items.length > 0 ? 1 : 0),
    };
  }

  return {
    items: [],
    page: fallbackPage,
    page_size: fallbackPageSize,
    total_items: 0,
    total_pages: 0,
  };
}

export const permissionService = {
  // ==========================================
  // Estatísticas e Catálogo de Permissões
  // ==========================================

  /**
   * Busca estatísticas agregadas de perfis e permissões para os cards de KPI (GET /permissions/stats)
   */
  getStats: async (): Promise<PermissionStats> => {
    const response =
      await api.get<ApiResponse<PermissionStats>>("/permissions/stats");
    return (
      response.data.data ?? {
        total_roles: 0,
        active_roles: 0,
        total_permissions: 0,
        total_assigned_users: 0,
      }
    );
  },

  /**
   * Lista todas as permissões disponíveis no catálogo (GET /permissions/catalog)
   */
  getCatalog: async (): Promise<PermissionItem[]> => {
    const response = await api.get<ApiResponse<PermissionItem[]>>(
      "/permissions/catalog"
    );
    return response.data.data ?? [];
  },

  /**
   * Lista todas as permissões agrupadas por módulo (GET /permissions/catalog/grouped)
   */
  getCatalogGrouped: async (): Promise<PermissionModuleGroup[]> => {
    const response = await api.get<ApiResponse<PermissionModuleGroup[]>>(
      "/permissions/catalog/grouped"
    );
    return response.data.data ?? [];
  },

  // ==========================================
  // Perfis de Acesso (Roles)
  // ==========================================

  /**
   * Lista perfis de acesso com paginação, ordenação e filtros (GET /permissions/roles/search)
   */
  getAllRoles: async (
    params?: RoleListParams
  ): Promise<PaginatedRolesData> => {
    const cleanParams = sanitizeSearchParams(
      params as Record<string, unknown> | undefined
    );
    const response = await api.get<
      ApiResponse<BackendPaginatedRolesResponse | RoleTableItem[]>
    >("/permissions/roles/search", {
      params: cleanParams,
    });

    return mapPaginatedRolesResponse(
      response.data.data,
      params?.page ?? 1,
      params?.page_size ?? 20
    );
  },

  /**
   * Busca todos os perfis correspondentes aos filtros sem paginação (GET /permissions/roles/search?all=true)
   */
  getAllRolesUnpaginated: async (
    params?: Omit<RoleListParams, "page" | "page_size">
  ): Promise<RoleTableItem[]> => {
    const cleanParams = sanitizeSearchParams({
      ...(params as Record<string, unknown> | undefined),
      all: true,
    });

    const response = await api.get<
      ApiResponse<BackendPaginatedRolesResponse | RoleTableItem[]>
    >("/permissions/roles/search", {
      params: cleanParams,
    });

    const mapped = mapPaginatedRolesResponse(response.data.data, 1, 10000);
    return mapped.items;
  },

  /**
   * Busca apenas os dados leves para edição do perfil (GET /permissions/roles/{public_id}/only)
   */
  getRoleOnly: async (publicId: string): Promise<RoleOnlyItem> => {
    const response = await api.get<ApiResponse<RoleOnlyItem>>(
      `/permissions/roles/${publicId}/only`
    );
    return response.data.data;
  },

  /**
   * Busca um perfil completo pelo public_id (GET /permissions/roles/{public_id})
   */
  getRoleById: async (publicId: string): Promise<RoleItem> => {
    const response = await api.get<ApiResponse<RoleItem>>(
      `/permissions/roles/${publicId}`
    );
    return response.data.data;
  },

  /**
   * Cria um novo perfil de acesso (POST /permissions/roles)
   */
  createRole: async (payload: CreateRolePayload): Promise<RoleItem> => {
    const cleanPayload: CreateRolePayload = {
      code: normalizeRoleCode(payload.code),
      name: payload.name.trim(),
      description: payload.description?.trim() || null,
      status_public_id: payload.status_public_id?.trim() || null,
      permission_codes: sanitizePermissionCodes(payload.permission_codes),
    };

    const response = await api.post<ApiResponse<RoleItem>>(
      "/permissions/roles",
      {
        data: cleanPayload,
      }
    );
    return response.data.data;
  },

  /**
   * Atualiza um perfil de acesso existente (PATCH /permissions/roles/{public_id})
   */
  updateRole: async (
    publicId: string,
    payload: UpdateRolePayload
  ): Promise<RoleItem> => {
    const cleanPayload: UpdateRolePayload = { ...payload };

    if ("status_code" in cleanPayload) {
      delete (cleanPayload as Record<string, unknown>).status_code;
    }
    if ("status_color" in cleanPayload) {
      delete (cleanPayload as Record<string, unknown>).status_color;
    }

    if (cleanPayload.code !== undefined) {
      cleanPayload.code = normalizeRoleCode(cleanPayload.code);
    }
    if (cleanPayload.name !== undefined) {
      cleanPayload.name = cleanPayload.name.trim();
    }
    if (cleanPayload.description !== undefined) {
      cleanPayload.description = cleanPayload.description?.trim() || null;
    }
    if (cleanPayload.status_public_id !== undefined) {
      cleanPayload.status_public_id =
        cleanPayload.status_public_id?.trim() || null;
    }
    if (cleanPayload.permission_codes !== undefined) {
      cleanPayload.permission_codes = sanitizePermissionCodes(
        cleanPayload.permission_codes
      );
    }

    const response = await api.patch<ApiResponse<RoleItem>>(
      `/permissions/roles/${publicId}`,
      { data: cleanPayload }
    );
    return response.data.data;
  },

  /**
   * Adiciona telas ao perfil via screen_public_ids ou altera o status dos vínculos (PUT /permissions/roles/{public_id}/screens)
   */
  updateRoleScreens: async (
    rolePublicId: string,
    payload: UpdateRoleScreensPayload
  ): Promise<RoleScreenLinkItem[]> => {
    const cleanScreenPublicIds = sanitizeScreenPublicIds(
      payload.screen_public_ids
    );

    const cleanItems = Array.isArray(payload.items)
      ? payload.items
          .map((item) => ({
            screen_public_id: String(item.screen_public_id ?? "").trim(),
            status_public_id: item.status_public_id?.trim() || null,
            status_code: item.status_code?.trim() || null,
          }))
          .filter((item) => Boolean(item.screen_public_id))
      : [];

    const cleanPayload: UpdateRoleScreensPayload = {
      screen_public_ids: cleanScreenPublicIds,
      items: cleanItems,
      status_public_id: payload.status_public_id?.trim() || null,
      status_code: payload.status_code?.trim() || null,
      replace: Boolean(payload.replace),
    };

    const response = await api.put<ApiResponse<RoleScreenLinkItem[]>>(
      `/permissions/roles/${rolePublicId}/screens`,
      { data: cleanPayload }
    );
    return response.data.data ?? [];
  },

  /**
   * Remove um perfil de acesso (DELETE /permissions/roles/{public_id})
   */
  removeRole: async (publicId: string): Promise<void> => {
    await api.delete(`/permissions/roles/${publicId}`);
  },

  // ==========================================
  // Acessos e Exceções por Operador
  // ==========================================

  /**
   * Lista operadores e seus acessos efetivos com paginação e filtros (GET /permissions/users/search)
   */
  getAllUserAccesses: async (
    params?: SystemUserAccessListParams
  ): Promise<PaginatedSystemUserAccessData> => {
    const cleanParams = sanitizeSearchParams(
      params as Record<string, unknown> | undefined
    );
    const response = await api.get<
      ApiResponse<
        | BackendPaginatedSystemUserAccessResponse
        | SystemUserAccessTableItem[]
      >
    >("/permissions/users/search", {
      params: cleanParams,
    });

    return mapPaginatedUserAccessResponse(
      response.data.data,
      params?.page ?? 1,
      params?.page_size ?? 20
    );
  },

  /**
   * Busca todos os acessos de operadores sem paginação (GET /permissions/users/search?all=true)
   */
  getAllUserAccessesUnpaginated: async (
    params?: Omit<SystemUserAccessListParams, "page" | "page_size">
  ): Promise<SystemUserAccessTableItem[]> => {
    const cleanParams = sanitizeSearchParams({
      ...(params as Record<string, unknown> | undefined),
      all: true,
    });

    const response = await api.get<
      ApiResponse<
        | BackendPaginatedSystemUserAccessResponse
        | SystemUserAccessTableItem[]
      >
    >("/permissions/users/search", {
      params: cleanParams,
    });

    const mapped = mapPaginatedUserAccessResponse(
      response.data.data,
      1,
      10000
    );
    return mapped.items;
  },

  /**
   * Busca detalhes completos de perfil e exceções de um operador (GET /permissions/users/{user_public_id})
   */
  getUserAccessById: async (
    userPublicId: string
  ): Promise<SystemUserAccessDetailItem> => {
    const response = await api.get<ApiResponse<SystemUserAccessDetailItem>>(
      `/permissions/users/${userPublicId}`
    );
    return response.data.data;
  },

  /**
   * Atualiza o perfil e as exceções individuais (ALLOW / DENY) de um operador (PATCH /permissions/users/{user_public_id})
   */
  updateUserAccess: async (
    userPublicId: string,
    payload: UpdateSystemUserAccessPayload
  ): Promise<SystemUserAccessDetailItem> => {
    const cleanPayload: UpdateSystemUserAccessPayload = {
      role_public_id: payload.role_public_id?.trim() || null,
      allow_permissions: sanitizePermissionCodes(payload.allow_permissions),
      deny_permissions: sanitizePermissionCodes(payload.deny_permissions),
    };

    const response = await api.patch<ApiResponse<SystemUserAccessDetailItem>>(
      `/permissions/users/${userPublicId}`,
      { data: cleanPayload }
    );
    return response.data.data;
  },
};