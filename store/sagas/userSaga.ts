import { call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";
import {
  CreateRequesterInput,
  SyncSsoSummary,
  userService,
} from "@/services/userService";
import {
  UserItem,
  UserListParams,
  UserOnlyItem,
  UserPaginatedData,
  UserQrCodeItem,
  UserStats,
} from "@/types/user";
import {
  createUserFailure,
  createUserRequest,
  createUserSuccess,
  fetchUserDetailFailure,
  fetchUserDetailRequest,
  fetchUserDetailSuccess,
  fetchUserOnlyFailure,
  fetchUserOnlyRequest,
  fetchUserOnlySuccess,
  fetchUserQrcodeFailure,
  fetchUserQrcodeRequest,
  fetchUserQrcodeSuccess,
  fetchUsersFailure,
  fetchUsersRequest,
  fetchUsersSuccess,
  fetchUserStatsFailure,
  fetchUserStatsRequest,
  fetchUserStatsSuccess,
  lookupUserByRegistrationFailure,
  lookupUserByRegistrationRequest,
  lookupUserByRegistrationSuccess,
  syncUsersFromSsoFailure,
  syncUsersFromSsoRequest,
  syncUsersFromSsoSuccess,
} from "@/store/slices/userSlice";

function extractErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const data = (
      error as { response?: { data?: { message?: string; detail?: unknown } } }
    ).response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0] as { msg?: string };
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

function* handleFetchUsers(action: PayloadAction<UserListParams | undefined>) {
  try {
    const params = action.payload ?? {};
    const payload: UserPaginatedData = yield call(
      [userService, userService.list],
      params
    );

    yield put(
      fetchUsersSuccess({
        items: payload?.items ?? [],
        pagination: payload?.pagination ?? {
          page: 1,
          page_size: params.page_size ?? 50,
          total_items: payload?.items?.length ?? 0,
          total_pages: 1,
        },
      })
    );
  } catch (error) {
    yield put(
      fetchUsersFailure(
        extractErrorMessage(error, "Erro ao carregar usuários.")
      )
    );
  }
}

function* handleFetchUserDetail(action: PayloadAction<string>) {
  try {
    const user: UserItem = yield call(
      [userService, userService.getById],
      action.payload
    );
    yield put(fetchUserDetailSuccess(user));
  } catch (error) {
    yield put(
      fetchUserDetailFailure(
        extractErrorMessage(error, "Erro ao carregar detalhes do colaborador.")
      )
    );
  }
}

function* handleFetchUserQrcode(action: PayloadAction<string>) {
  try {
    const qrData: UserQrCodeItem = yield call(
      [userService, userService.getQrcode],
      action.payload
    );
    yield put(fetchUserQrcodeSuccess(qrData));
  } catch (error) {
    yield put(
      fetchUserQrcodeFailure(
        extractErrorMessage(error, "Erro ao carregar QR Code do colaborador.")
      )
    );
  }
}

function* handleFetchUserOnly(action: PayloadAction<string>) {
  try {
    const onlyData: UserOnlyItem = yield call(
      [userService, userService.getOnly],
      action.payload
    );
    yield put(fetchUserOnlySuccess(onlyData));
  } catch (error) {
    yield put(
      fetchUserOnlyFailure(
        extractErrorMessage(error, "Erro ao carregar dados do colaborador.")
      )
    );
  }
}

function* handleFetchUserStats() {
  try {
    const stats: UserStats = yield call([userService, userService.getStats]);
    yield put(fetchUserStatsSuccess(stats));
  } catch (error) {
    yield put(
      fetchUserStatsFailure(
        extractErrorMessage(
          error,
          "Erro ao carregar estatísticas de colaboradores."
        )
      )
    );
  }
}

function* handleSyncUsersFromSso() {
  try {
    const summary: SyncSsoSummary = yield call([
      userService,
      userService.syncFromSso,
    ]);
    yield put(syncUsersFromSsoSuccess(summary));
    yield put(fetchUsersRequest({ page: 1, page_size: 100 }));
    yield put(fetchUserStatsRequest());
  } catch (error) {
    yield put(
      syncUsersFromSsoFailure(
        extractErrorMessage(
          error,
          "Erro ao sincronizar colaboradores com o SSO."
        )
      )
    );
  }
}

function* handleLookupUserByRegistration(action: PayloadAction<string>) {
  try {
    const registration = String(action.payload ?? "").trim();
    const user: UserItem = yield call(
      [userService, userService.lookupByRegistration],
      registration
    );
    yield put(lookupUserByRegistrationSuccess(user));
    yield put(fetchUserStatsRequest());
  } catch (error) {
    yield put(
      lookupUserByRegistrationFailure(
        extractErrorMessage(
          error,
          "Usuário não encontrado pela matrícula."
        )
      )
    );
  }
}

function* handleCreateUser(action: PayloadAction<Record<string, unknown>>) {
  try {
    const raw = action.payload ?? {};
    const payload: CreateRequesterInput = {
      ...(raw as unknown as CreateRequesterInput),
      registration_number: String(raw.registration_number ?? "").trim(),
      name: String(raw.name ?? "").trim(),
    };

    const created: UserItem = yield call(
      [userService, userService.create],
      payload
    );
    yield put(createUserSuccess(created));
    yield put(fetchUserStatsRequest());
  } catch (error) {
    yield put(
      createUserFailure(
        extractErrorMessage(error, "Erro ao cadastrar usuário.")
      )
    );
  }
}

export function* userSaga() {
  yield takeLatest(fetchUsersRequest.type, handleFetchUsers);
  yield takeLatest(fetchUserDetailRequest.type, handleFetchUserDetail);
  yield takeLatest(fetchUserQrcodeRequest.type, handleFetchUserQrcode);
  yield takeLatest(fetchUserOnlyRequest.type, handleFetchUserOnly);
  yield takeLatest(fetchUserStatsRequest.type, handleFetchUserStats);
  yield takeLatest(syncUsersFromSsoRequest.type, handleSyncUsersFromSso);
  yield takeLatest(
    lookupUserByRegistrationRequest.type,
    handleLookupUserByRegistration
  );
  yield takeLatest(createUserRequest.type, handleCreateUser);
}