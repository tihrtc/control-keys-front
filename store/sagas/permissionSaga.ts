import { call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";
import { permissionService } from "@/services/permissionService";
import {
  CreateRolePayload,
  PaginatedRolesData,
  PaginatedSystemUserAccessData,
  PermissionItem,
  PermissionModuleGroup,
  PermissionStats,
  RoleItem,
  RoleListParams,
  RoleOnlyItem,
  RoleScreenLinkItem,
  SystemUserAccessDetailItem,
  SystemUserAccessListParams,
  UpdateRolePayload,
  UpdateRoleScreensPayload,
  UpdateSystemUserAccessPayload,
} from "@/types/permission";
import {
  createRoleFailure,
  createRoleRequest,
  createRoleSuccess,
  deleteRoleFailure,
  deleteRoleRequest,
  deleteRoleSuccess,
  fetchPermissionStatsFailure,
  fetchPermissionStatsRequest,
  fetchPermissionStatsSuccess,
  fetchPermissionsCatalogFailure,
  fetchPermissionsCatalogRequest,
  fetchPermissionsCatalogSuccess,
  fetchPermissionsGroupedFailure,
  fetchPermissionsGroupedRequest,
  fetchPermissionsGroupedSuccess,
  fetchRoleByIdFailure,
  fetchRoleByIdRequest,
  fetchRoleByIdSuccess,
  fetchRoleOnlyFailure,
  fetchRoleOnlyRequest,
  fetchRoleOnlySuccess,
  fetchRolesFailure,
  fetchRolesRequest,
  fetchRolesSuccess,
  fetchUserAccessByIdFailure,
  fetchUserAccessByIdRequest,
  fetchUserAccessByIdSuccess,
  fetchUserAccessesFailure,
  fetchUserAccessesRequest,
  fetchUserAccessesSuccess,
  updateRoleFailure,
  updateRoleRequest,
  updateRoleScreensFailure,
  updateRoleScreensRequest,
  updateRoleScreensSuccess,
  updateRoleSuccess,
  updateUserAccessFailure,
  updateUserAccessRequest,
  updateUserAccessSuccess,
} from "@/store/slices/permissionSlice";

interface BackendErrorData {
  message?: unknown;
  detail?: unknown;
}

function extractErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const data = (error as { response?: { data?: BackendErrorData } }).response
      ?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0] as { msg?: unknown };
      if (typeof first?.msg === "string" && first.msg.trim()) {
        return first.msg;
      }
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

// ==========================================
// Estatísticas e Catálogo de Permissões
// ==========================================

function* handleFetchPermissionStats() {
  try {
    const stats: PermissionStats = yield call(permissionService.getStats);
    yield put(fetchPermissionStatsSuccess(stats));
  } catch {
    yield put(fetchPermissionStatsFailure());
  }
}

function* handleFetchPermissionsCatalog() {
  try {
    const items: PermissionItem[] = yield call(permissionService.getCatalog);
    yield put(fetchPermissionsCatalogSuccess(items));
  } catch (error) {
    yield put(
      fetchPermissionsCatalogFailure(
        extractErrorMessage(error, "Erro ao carregar catálogo de permissões.")
      )
    );
  }
}

function* handleFetchPermissionsGrouped() {
  try {
    const groups: PermissionModuleGroup[] = yield call(
      permissionService.getCatalogGrouped
    );
    yield put(fetchPermissionsGroupedSuccess(groups));
  } catch (error) {
    yield put(
      fetchPermissionsGroupedFailure(
        extractErrorMessage(error, "Erro ao carregar permissões por módulo.")
      )
    );
  }
}

// ==========================================
// Perfis de Acesso (Roles)
// ==========================================

function* handleFetchRoles(action: PayloadAction<RoleListParams | undefined>) {
  try {
    const data: PaginatedRolesData = yield call(
      permissionService.getAllRoles,
      action.payload
    );
    yield put(fetchRolesSuccess(data));
  } catch (error) {
    yield put(
      fetchRolesFailure(
        extractErrorMessage(error, "Erro ao carregar perfis de acesso.")
      )
    );
  }
}

function* handleFetchRoleById(action: PayloadAction<string>) {
  try {
    const data: RoleItem = yield call(
      permissionService.getRoleById,
      action.payload
    );
    yield put(fetchRoleByIdSuccess(data));
  } catch (error) {
    yield put(
      fetchRoleByIdFailure(
        extractErrorMessage(error, "Erro ao buscar detalhes do perfil.")
      )
    );
  }
}

function* handleFetchRoleOnly(action: PayloadAction<string>) {
  try {
    const data: RoleOnlyItem = yield call(
      permissionService.getRoleOnly,
      action.payload
    );
    yield put(fetchRoleOnlySuccess(data));
  } catch (error) {
    yield put(
      fetchRoleOnlyFailure(
        extractErrorMessage(error, "Erro ao carregar dados do perfil.")
      )
    );
  }
}

function* handleCreateRole(action: PayloadAction<CreateRolePayload>) {
  try {
    const created: RoleItem = yield call(
      permissionService.createRole,
      action.payload
    );
    yield put(createRoleSuccess(created));
    yield put(fetchPermissionStatsRequest());
  } catch (error) {
    yield put(
      createRoleFailure(
        extractErrorMessage(error, "Erro ao cadastrar perfil de acesso.")
      )
    );
  }
}

function* handleUpdateRole(
  action: PayloadAction<{ publicId: string; data: UpdateRolePayload }>
) {
  try {
    const updated: RoleItem = yield call(
      permissionService.updateRole,
      action.payload.publicId,
      action.payload.data
    );
    yield put(updateRoleSuccess(updated));
    yield put(fetchPermissionStatsRequest());
  } catch (error) {
    yield put(
      updateRoleFailure(
        extractErrorMessage(error, "Erro ao atualizar perfil de acesso.")
      )
    );
  }
}

function* handleUpdateRoleScreens(
  action: PayloadAction<{
    rolePublicId: string;
    data: UpdateRoleScreensPayload;
  }>
) {
  try {
    const links: RoleScreenLinkItem[] = yield call(
      permissionService.updateRoleScreens,
      action.payload.rolePublicId,
      action.payload.data
    );
    yield put(
      updateRoleScreensSuccess({
        rolePublicId: action.payload.rolePublicId,
        items: links,
      })
    );
  } catch (error) {
    yield put(
      updateRoleScreensFailure(
        extractErrorMessage(
          error,
          "Erro ao atualizar associação de telas do perfil."
        )
      )
    );
  }
}

function* handleDeleteRole(action: PayloadAction<string>) {
  try {
    yield call(permissionService.removeRole, action.payload);
    yield put(deleteRoleSuccess(action.payload));
    yield put(fetchPermissionStatsRequest());
  } catch (error) {
    yield put(
      deleteRoleFailure(
        extractErrorMessage(error, "Erro ao remover perfil de acesso.")
      )
    );
  }
}

// ==========================================
// Acessos por Operador
// ==========================================

function* handleFetchUserAccesses(
  action: PayloadAction<SystemUserAccessListParams | undefined>
) {
  try {
    const data: PaginatedSystemUserAccessData = yield call(
      permissionService.getAllUserAccesses,
      action.payload
    );
    yield put(fetchUserAccessesSuccess(data));
  } catch (error) {
    yield put(
      fetchUserAccessesFailure(
        extractErrorMessage(error, "Erro ao carregar acessos dos operadores.")
      )
    );
  }
}

function* handleFetchUserAccessById(action: PayloadAction<string>) {
  try {
    const data: SystemUserAccessDetailItem = yield call(
      permissionService.getUserAccessById,
      action.payload
    );
    yield put(fetchUserAccessByIdSuccess(data));
  } catch (error) {
    yield put(
      fetchUserAccessByIdFailure(
        extractErrorMessage(error, "Erro ao buscar permissões do operador.")
      )
    );
  }
}

function* handleUpdateUserAccess(
  action: PayloadAction<{
    userPublicId: string;
    data: UpdateSystemUserAccessPayload;
  }>
) {
  try {
    const updated: SystemUserAccessDetailItem = yield call(
      permissionService.updateUserAccess,
      action.payload.userPublicId,
      action.payload.data
    );
    yield put(updateUserAccessSuccess(updated));
    yield put(fetchPermissionStatsRequest());
  } catch (error) {
    yield put(
      updateUserAccessFailure(
        extractErrorMessage(error, "Erro ao atualizar permissões do operador.")
      )
    );
  }
}

export function* permissionSaga() {
  yield takeLatest(fetchPermissionStatsRequest.type, handleFetchPermissionStats);
  yield takeLatest(
    fetchPermissionsCatalogRequest.type,
    handleFetchPermissionsCatalog
  );
  yield takeLatest(
    fetchPermissionsGroupedRequest.type,
    handleFetchPermissionsGrouped
  );

  yield takeLatest(fetchRolesRequest.type, handleFetchRoles);
  yield takeLatest(fetchRoleByIdRequest.type, handleFetchRoleById);
  yield takeLatest(fetchRoleOnlyRequest.type, handleFetchRoleOnly);
  yield takeLatest(createRoleRequest.type, handleCreateRole);
  yield takeLatest(updateRoleRequest.type, handleUpdateRole);
  yield takeLatest(updateRoleScreensRequest.type, handleUpdateRoleScreens);
  yield takeLatest(deleteRoleRequest.type, handleDeleteRole);

  yield takeLatest(fetchUserAccessesRequest.type, handleFetchUserAccesses);
  yield takeLatest(fetchUserAccessByIdRequest.type, handleFetchUserAccessById);
  yield takeLatest(updateUserAccessRequest.type, handleUpdateUserAccess);
}