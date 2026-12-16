import { api } from "@/lib/api";
import { ApiResponse } from "@/types/api";
import {
  BackendPaginatedKeysResponse,
  CreateKeyPayload,
  KeyBatchQrCodePayload,
  KeyItem,
  KeyListParams,
  KeyOnlyItem,
  KeyQrCodeItem,
  KeyStats,
  KeyTableItem,
  PaginatedKeysData,
  UpdateKeyPayload,
} from "@/types/key";

function normalizeIdentifierCode(code: string): string {
  return code.trim().toUpperCase();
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

function mapPaginatedKeysResponse(
  rawData: BackendPaginatedKeysResponse | KeyTableItem[] | undefined | null,
  fallbackPage = 1,
  fallbackPageSize = 20
): PaginatedKeysData {
  // 1. Caso venha array direto
  if (Array.isArray(rawData)) {
    return {
      items: rawData,
      page: fallbackPage,
      page_size: rawData.length || fallbackPageSize,
      total_items: rawData.length,
      total_pages: rawData.length > 0 ? 1 : 0,
    };
  }

  // 2. Caso venha no formato ({ items, pagination: { ... } }) ou plano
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

export const keyService = {
  /**
   * Busca estatísticas agregadas de chaves para os cards de KPI (GET /keys/stats)
   */
  getStats: async (): Promise<KeyStats> => {
    const response = await api.get<ApiResponse<KeyStats>>("/keys/stats");
    return (
      response.data.data ?? {
        total: 0,
        available: 0,
        checked_out: 0,
        maintenance: 0,
      }
    );
  },

  /**
   * Lista chaves com paginação, ordenação e filtros (GET /keys/search)
   */
  getAll: async (params?: KeyListParams): Promise<PaginatedKeysData> => {
    const cleanParams = sanitizeSearchParams(
      params as Record<string, unknown> | undefined
    );
    const response = await api.get<
      ApiResponse<BackendPaginatedKeysResponse | KeyTableItem[]>
    >("/keys/search", {
      params: cleanParams,
    });

    return mapPaginatedKeysResponse(
      response.data.data,
      params?.page ?? 1,
      params?.page_size ?? 20
    );
  },

  /**
   * Busca todas as chaves correspondentes aos filtros sem cortar por página (GET /keys/search?all=true)
   */
  getAllUnpaginated: async (
    params?: Omit<KeyListParams, "page" | "page_size">
  ): Promise<KeyTableItem[]> => {
    const cleanParams = sanitizeSearchParams({
      ...(params as Record<string, unknown> | undefined),
      all: true,
    });

    const response = await api.get<
      ApiResponse<BackendPaginatedKeysResponse | KeyTableItem[]>
    >("/keys/search", {
      params: cleanParams,
    });

    const mapped = mapPaginatedKeysResponse(response.data.data, 1, 10000);
    return mapped.items;
  },

  /**
   * Busca apenas os dados da etiqueta e qr_code Base64 (GET /keys/{public_id}/qrcode)
   */
  getQrcode: async (publicId: string): Promise<KeyQrCodeItem> => {
    const response = await api.get<ApiResponse<KeyQrCodeItem>>(
      `/keys/${publicId}/qrcode`
    );
    return response.data.data;
  },

  /**
   * Busca os dados das etiquetas e qr_codes Base64 de múltiplas chaves em lote (POST /keys/qrcodes/batch)
   */
  getQrcodesBatch: async (publicIds: string[]): Promise<KeyQrCodeItem[]> => {
    const cleanIds = Array.from(
      new Set(publicIds.map((id) => id.trim()).filter(Boolean))
    );
    if (cleanIds.length === 0) return [];

    const payload: KeyBatchQrCodePayload = {
      key_public_ids: cleanIds,
    };

    const response = await api.post<ApiResponse<KeyQrCodeItem[]>>(
      "/keys/qrcodes/batch",
      { data: payload }
    );
    return response.data.data ?? [];
  },

  /**
   * Busca apenas os dados necessários para edição da chave, sem qr_code (GET /keys/{public_id}/only)
   */
  getOnly: async (publicId: string): Promise<KeyOnlyItem> => {
    const response = await api.get<ApiResponse<KeyOnlyItem>>(
      `/keys/${publicId}/only`
    );
    return response.data.data;
  },

  /**
   * Busca uma chave completa pelo public_id (GET /keys/{public_id})
   */
  getById: async (publicId: string): Promise<KeyItem> => {
    const response = await api.get<ApiResponse<KeyItem>>(`/keys/${publicId}`);
    return response.data.data;
  },

  /**
   * Cadastra uma nova chave (POST /keys)
   */
  create: async (payload: CreateKeyPayload): Promise<KeyItem> => {
    const cleanPayload: CreateKeyPayload = {
      identifier_code: normalizeIdentifierCode(payload.identifier_code),
      key_number: payload.key_number?.trim() || null,
      room_name: payload.room_name.trim(),
      has_copy: Boolean(payload.has_copy),
      department_public_id: payload.department_public_id?.trim() || null,
      subdepartment_public_id: payload.subdepartment_public_id?.trim() || null,
      block_public_id: payload.block_public_id?.trim() || null,
      floor_public_id: payload.floor_public_id?.trim() || null,
      status_public_id: payload.status_public_id?.trim() || null,
      notes: payload.notes?.trim() || null,
      ...(payload.qr_code !== undefined ? { qr_code: payload.qr_code } : {}),
    };

    const response = await api.post<ApiResponse<KeyItem>>("/keys", {
      data: cleanPayload,
    });
    return response.data.data;
  },

  /**
   * Atualiza os dados de uma chave existente (PATCH /keys/{public_id})
   */
  update: async (
    publicId: string,
    payload: UpdateKeyPayload
  ): Promise<KeyItem> => {
    const cleanPayload: UpdateKeyPayload = { ...payload };

    if ("status_code" in cleanPayload) {
      delete (cleanPayload as Record<string, unknown>).status_code;
    }
    if ("status_color" in cleanPayload) {
      delete (cleanPayload as Record<string, unknown>).status_color;
    }

    if (cleanPayload.identifier_code !== undefined) {
      cleanPayload.identifier_code = normalizeIdentifierCode(
        cleanPayload.identifier_code
      );
    }
    if (cleanPayload.key_number !== undefined) {
      cleanPayload.key_number = cleanPayload.key_number?.trim() || null;
    }
    if (cleanPayload.room_name !== undefined) {
      cleanPayload.room_name = cleanPayload.room_name.trim();
    }
    if (cleanPayload.department_public_id !== undefined) {
      cleanPayload.department_public_id =
        cleanPayload.department_public_id?.trim() || null;
    }
    if (cleanPayload.subdepartment_public_id !== undefined) {
      cleanPayload.subdepartment_public_id =
        cleanPayload.subdepartment_public_id?.trim() || null;
    }
    if (cleanPayload.block_public_id !== undefined) {
      cleanPayload.block_public_id = cleanPayload.block_public_id?.trim() || null;
    }
    if (cleanPayload.floor_public_id !== undefined) {
      cleanPayload.floor_public_id = cleanPayload.floor_public_id?.trim() || null;
    }
    if (cleanPayload.status_public_id !== undefined) {
      cleanPayload.status_public_id =
        cleanPayload.status_public_id?.trim() || null;
    }
    if (cleanPayload.notes !== undefined) {
      cleanPayload.notes = cleanPayload.notes?.trim() || null;
    }

    const response = await api.patch<ApiResponse<KeyItem>>(
      `/keys/${publicId}`,
      { data: cleanPayload }
    );
    return response.data.data;
  },

  /**
   * Remove uma chave (DELETE /keys/{public_id})
   */
  remove: async (publicId: string): Promise<void> => {
    await api.delete(`/keys/${publicId}`);
  },
};