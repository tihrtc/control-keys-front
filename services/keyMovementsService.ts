import { api } from "@/lib/api";
import { APIRequest, ApiResponse } from "@/types/api";
import {
  KeyBoardOverviewData,
  KeyBoardParams,
  KeyCheckinPayload,
  KeyCheckoutPayload,
  KeyMovementItem,
  KeyMovementListParams,
  KeyMovementPaginatedData,
} from "@/types/keyMovement";

function unwrapApiResponse<T>(
  raw: ApiResponse<T> | T,
  fallbackMessage: string
): T {
  if (raw && typeof raw === "object" && "data" in raw) {
    const enveloped = raw as ApiResponse<T>;
    if (enveloped.success === false) {
      throw new Error(enveloped.message || fallbackMessage);
    }
    if (enveloped.data !== undefined && enveloped.data !== null) {
      return enveloped.data;
    }
  }
  return raw as T;
}

function normalizeMovementArray(
  data: KeyMovementItem | KeyMovementItem[]
): KeyMovementItem[] {
  return Array.isArray(data) ? data : [data];
}

class KeyMovementsService {
  private readonly basePath = "/key-movements";

  async list(
    params: KeyMovementListParams = {}
  ): Promise<KeyMovementPaginatedData> {
    const queryParams = {
      page: params.page ?? 1,
      page_size: params.page_size ?? 20,
    };

    const response = await api.get<ApiResponse<KeyMovementPaginatedData>>(
      this.basePath,
      { params: queryParams }
    );

    return unwrapApiResponse(
      response.data,
      "Não foi possível carregar as movimentações de chaves."
    );
  }

  async getBoard(params: KeyBoardParams = {}): Promise<KeyBoardOverviewData> {
    const queryParams: Record<string, string | number> = {
      status_filter: params.status_filter ?? "ALL",
      top_limit: params.top_limit ?? 10,
    };

    if (params.search && params.search.trim()) {
      queryParams.search = params.search.trim();
    }

    const response = await api.get<ApiResponse<KeyBoardOverviewData>>(
      `${this.basePath}/board`,
      { params: queryParams }
    );

    return unwrapApiResponse(
      response.data,
      "Não foi possível carregar o quadro de chaves."
    );
  }

  async checkout(payload: KeyCheckoutPayload): Promise<KeyMovementItem[]> {
    const ids =
      payload.key_public_ids && payload.key_public_ids.length > 0
        ? payload.key_public_ids
        : payload.key_public_id
        ? [payload.key_public_id]
        : [];

    const body: APIRequest<KeyCheckoutPayload> = {
      data: {
        key_public_id: ids[0] ?? "",
        key_public_ids: ids,
        requester_user_public_id: payload.requester_user_public_id,
        notes: payload.notes ?? null,
      },
    };

    const response = await api.post<
      ApiResponse<KeyMovementItem | KeyMovementItem[]>
    >(`${this.basePath}/checkout`, body);

    const unwrapped = unwrapApiResponse(
      response.data,
      "Não foi possível registrar a retirada da(s) chave(s)."
    );

    return normalizeMovementArray(unwrapped);
  }

  async checkin(
    keyPublicId: string,
    payload: KeyCheckinPayload
  ): Promise<KeyMovementItem[]> {
    const ids =
      payload.key_public_ids && payload.key_public_ids.length > 0
        ? payload.key_public_ids
        : keyPublicId
        ? [keyPublicId]
        : [];

    const primaryId = ids[0] ?? keyPublicId;

    const body: APIRequest<KeyCheckinPayload> = {
      data: {
        key_public_id: primaryId,
        key_public_ids: ids,
        return_user_public_id: payload.return_user_public_id,
        notes: payload.notes ?? null,
      },
    };

    const response = await api.patch<
      ApiResponse<KeyMovementItem | KeyMovementItem[]>
    >(`${this.basePath}/checkin/${encodeURIComponent(primaryId)}`, body);

    const unwrapped = unwrapApiResponse(
      response.data,
      "Não foi possível registrar a devolução da(s) chave(s)."
    );

    return normalizeMovementArray(unwrapped);
  }
}

export const keyMovementsService = new KeyMovementsService();