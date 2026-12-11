import { api } from "@/lib/api";
import { APIResponse } from "@/types/shared";
import {
  CreateRequesterInput,
  UpdateUserInput,
  UserItem,
  UserListParams,
  UserOnlyItem,
  UserPaginatedResponse,
  UserQrCodeItem,
  UserStats,
  UserTableItem,
} from "@/types/user";

export type {
  CreateRequesterInput,
  UpdateUserInput,
  UserListParams,
  UserPaginatedResponse,
  UserStats,
};

export interface SyncSsoSummary {
  created: number;
  updated?: number;
  skipped: number;
  total_sso: number;
}

function unwrapData<T>(raw: unknown): T {
  if (raw && typeof raw === "object" && "data" in raw) {
    return (raw as APIResponse<T>).data;
  }
  return raw as T;
}

export const userService = {
  async list(params: UserListParams = {}): Promise<UserPaginatedResponse> {
    const response = await api.get("/users", {
      params: {
        page: params.page ?? 1,
        page_size: params.page_size ?? 50,
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.user_type && params.user_type !== "ALL"
          ? { user_type: params.user_type }
          : {}),
        ...(params.department_public_id?.trim()
          ? { department_public_id: params.department_public_id.trim() }
          : {}),
        ...(params.job_public_id?.trim()
          ? { job_public_id: params.job_public_id.trim() }
          : {}),
      },
    });
    return unwrapData<UserPaginatedResponse>(response.data);
  },

  async listAll(
    params: Omit<UserListParams, "page" | "page_size"> = {}
  ): Promise<UserTableItem[]> {
    const pageSize = 100;
    const firstPage = await this.list({
      ...params,
      page: 1,
      page_size: pageSize,
    });

    const allItems: UserTableItem[] = [...(firstPage.items ?? [])];
    const totalPages = Math.max(1, firstPage.pagination?.total_pages ?? 1);

    if (totalPages > 1) {
      const requests: Promise<UserPaginatedResponse>[] = [];
      for (let page = 2; page <= totalPages; page += 1) {
        requests.push(
          this.list({
            ...params,
            page,
            page_size: pageSize,
          })
        );
      }

      const responses = await Promise.all(requests);
      for (const res of responses) {
        if (Array.isArray(res.items)) {
          allItems.push(...res.items);
        }
      }
    }

    return allItems;
  },

  async getById(userPublicId: string): Promise<UserItem> {
    const response = await api.get(
      `/users/${encodeURIComponent(userPublicId)}`
    );
    return unwrapData<UserItem>(response.data);
  },

  async getQrcode(userPublicId: string): Promise<UserQrCodeItem> {
    const response = await api.get(
      `/users/${encodeURIComponent(userPublicId)}/qrcode`
    );
    return unwrapData<UserQrCodeItem>(response.data);
  },

  async getOnly(userPublicId: string): Promise<UserOnlyItem> {
    const response = await api.get(
      `/users/${encodeURIComponent(userPublicId)}/only`
    );
    return unwrapData<UserOnlyItem>(response.data);
  },

  async getStats(): Promise<UserStats> {
    const response = await api.get("/users/stats");
    return unwrapData<UserStats>(response.data);
  },

  async syncFromSso(): Promise<SyncSsoSummary> {
    const response = await api.post("/users/sync-sso");
    return (
      unwrapData<SyncSsoSummary>(response.data) ?? {
        created: 0,
        skipped: 0,
        total_sso: 0,
      }
    );
  },

  async lookupByRegistration(registrationNumber: string): Promise<UserItem> {
    const cleanReg = encodeURIComponent(registrationNumber.trim());
    const response = await api.get(
      `/users/lookup-by-registration/${cleanReg}`
    );
    return unwrapData<UserItem>(response.data);
  },

  async create(input: CreateRequesterInput): Promise<UserItem> {
    const userType = input.user_type ?? "requester";
    const cleanReg = input.registration_number?.trim() || null;

    const body: Record<string, unknown> = {
      ...(cleanReg ? { registration_number: cleanReg } : {}),
      name: input.name.trim(),
      user_type: userType,
    };

    if (userType === "requester") {
      body.requester = {
        department_public_id: input.department_public_id || null,
        job_public_id: input.job_public_id?.trim() || null,
        document_number: input.document_number?.trim() || null,
        phone: input.phone?.trim() || null,
      };
    } else if (userType === "system_user" && input.email?.trim()) {
      body.system_user = {
        email: input.email.trim(),
        role: input.role ?? "operator",
      };
    }

    const response = await api.post("/users", body);
    return unwrapData<UserItem>(response.data);
  },

  async update(
    userPublicId: string,
    input: UpdateUserInput
  ): Promise<UserItem> {
    const body: Record<string, unknown> = {};

    if (input.registration_number !== undefined) {
      const cleanReg = input.registration_number?.trim() || null;
      if (cleanReg) {
        body.registration_number = cleanReg;
      }
    }
    if (input.name !== undefined) {
      body.name = input.name.trim();
    }
    if (input.status_public_id !== undefined) {
      body.status_public_id = input.status_public_id || null;
    }

    if (input.user_type === "system_user") {
      if (input.email?.trim()) {
        body.system_user = {
          email: input.email.trim(),
          role: input.role ?? "operator",
        };
      }
    } else {
      body.requester = {
        department_public_id: input.department_public_id || null,
        job_public_id: input.job_public_id?.trim() || null,
        document_number: input.document_number?.trim() || null,
        phone: input.phone?.trim() || null,
      };
    }

    const response = await api.patch(
      `/users/${encodeURIComponent(userPublicId)}`,
      body
    );
    return unwrapData<UserItem>(response.data);
  },

  async remove(userPublicId: string): Promise<void> {
    await api.delete(`/users/${encodeURIComponent(userPublicId)}`);
  },
};