import { api } from "@/lib/api";
import { ApiResponse } from "@/types/api";

import {
  CommonDepartmentOption,
  CommonFloorsParams,
  CommonJobOption,
  CommonJobsParams,
  CommonKeyOption,
  CommonLocationOption,
  CommonStatusOption,
  CommonSubdepartmentOption,
  CommonSubdepartmentsParams,
  CommonUserOption,
  CommonUsersParams,
} from "@/types/common";

export const commonService = {
  /**
   * Lista chaves para lookup (GET /common/keys)
   */
  getKeys: async (): Promise<CommonKeyOption[]> => {
    const response = await api.get<ApiResponse<CommonKeyOption[]>>("/common/keys");
    return response.data.data ?? [];
  },

  /**
   * Lista blocos (GET /common/blocks)
   */
  getBlocks: async (): Promise<CommonLocationOption[]> => {
    const response = await api.get<ApiResponse<CommonLocationOption[]>>(
      "/common/blocks"
    );
    return response.data.data ?? [];
  },

  /**
   * Lista andares, com filtro opcional por block_public_id (GET /common/floors)
   */
  getFloors: async (
    params?: CommonFloorsParams | string
  ): Promise<CommonLocationOption[]> => {
    const blockPublicId =
      typeof params === "string"
        ? params.trim()
        : params?.block_public_id?.trim();

    const response = await api.get<ApiResponse<CommonLocationOption[]>>(
      "/common/floors",
      {
        params: blockPublicId ? { block_public_id: blockPublicId } : undefined,
      }
    );
    return response.data.data ?? [];
  },

  /**
   * Lista setores/departamentos (GET /common/departments)
   */
  getDepartments: async (): Promise<CommonDepartmentOption[]> => {
    const response = await api.get<ApiResponse<CommonDepartmentOption[]>>(
      "/common/departments"
    );
    return response.data.data ?? [];
  },

  /**
   * Lista subsetores, com filtro opcional por department_public_id (GET /common/subdepartments)
   */
  getSubdepartments: async (
    params?: CommonSubdepartmentsParams | string
  ): Promise<CommonSubdepartmentOption[]> => {
    const departmentPublicId =
      typeof params === "string"
        ? params.trim()
        : params?.department_public_id?.trim();

    const response = await api.get<ApiResponse<CommonSubdepartmentOption[]>>(
      "/common/subdepartments",
      {
        params: departmentPublicId
          ? { department_public_id: departmentPublicId }
          : undefined,
      }
    );
    return response.data.data ?? [];
  },

  /**
   * Lista status com filtro opcional por entidade (GET /common/statuses)
   */
  getStatuses: async (entity?: string): Promise<CommonStatusOption[]> => {
    const response = await api.get<ApiResponse<CommonStatusOption[]>>(
      "/common/statuses",
      {
        params: entity?.trim() ? { entity: entity.trim() } : undefined,
      }
    );
    return response.data.data ?? [];
  },

  /**
   * Lista usuários/colaboradores para lookup (GET /common/users)
   */
  getUsers: async (params?: CommonUsersParams): Promise<CommonUserOption[]> => {
    const queryParams: Record<string, string> = {};

    if (params?.search?.trim()) {
      queryParams.search = params.search.trim();
    }

    if (params?.user_type?.trim()) {
      queryParams.user_type = params.user_type.trim();
    }

    const response = await api.get<ApiResponse<CommonUserOption[]>>(
      "/common/users",
      {
        params: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      }
    );
    return response.data.data ?? [];
  },

  /**
   * Lista cargos para lookup (GET /common/jobs)
   */
  getJobs: async (params?: CommonJobsParams): Promise<CommonJobOption[]> => {
    const response = await api.get<ApiResponse<CommonJobOption[]>>(
      "/common/jobs",
      {
        params: params?.search?.trim()
          ? { search: params.search.trim() }
          : undefined,
      }
    );
    return response.data.data ?? [];
  },
};