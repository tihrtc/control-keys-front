import { call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";
import { keyService } from "@/services/keyService";
import {
  CreateKeyPayload,
  KeyItem,
  KeyListParams,
  KeyOnlyItem,
  KeyQrCodeItem,
  KeyStats,
  PaginatedKeysData,
  UpdateKeyPayload,
} from "@/types/key";
import {
  createKeyFailure,
  createKeyRequest,
  createKeySuccess,
  deleteKeyFailure,
  deleteKeyRequest,
  deleteKeySuccess,
  fetchKeyByIdFailure,
  fetchKeyByIdRequest,
  fetchKeyByIdSuccess,
  fetchKeyOnlyFailure,
  fetchKeyOnlyRequest,
  fetchKeyOnlySuccess,
  fetchKeyQrcodeFailure,
  fetchKeyQrcodeRequest,
  fetchKeyQrcodeSuccess,
  fetchKeyQrcodesBatchFailure,
  fetchKeyQrcodesBatchRequest,
  fetchKeyQrcodesBatchSuccess,
  fetchKeysFailure,
  fetchKeysRequest,
  fetchKeysSuccess,
  fetchKeyStatsFailure,
  fetchKeyStatsRequest,
  fetchKeyStatsSuccess,
  updateKeyFailure,
  updateKeyRequest,
  updateKeySuccess,
} from "@/store/slices/keySlice";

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

function* handleFetchKeyStats() {
  try {
    const stats: KeyStats = yield call(keyService.getStats);
    yield put(fetchKeyStatsSuccess(stats));
  } catch {
    yield put(fetchKeyStatsFailure());
  }
}

function* handleFetchKeys(action: PayloadAction<KeyListParams | undefined>) {
  try {
    const data: PaginatedKeysData = yield call(
      keyService.getAll,
      action.payload
    );
    yield put(fetchKeysSuccess(data));
  } catch (error) {
    yield put(
      fetchKeysFailure(extractErrorMessage(error, "Erro ao carregar chaves."))
    );
  }
}

function* handleFetchKeyById(action: PayloadAction<string>) {
  try {
    const data: KeyItem = yield call(keyService.getById, action.payload);
    yield put(fetchKeyByIdSuccess(data));
  } catch (error) {
    yield put(
      fetchKeyByIdFailure(
        extractErrorMessage(error, "Erro ao buscar detalhes da chave.")
      )
    );
  }
}

function* handleFetchKeyQrcode(action: PayloadAction<string>) {
  try {
    const data: KeyQrCodeItem = yield call(keyService.getQrcode, action.payload);
    yield put(fetchKeyQrcodeSuccess(data));
  } catch (error) {
    yield put(
      fetchKeyQrcodeFailure(
        extractErrorMessage(error, "Erro ao carregar QR Code da chave.")
      )
    );
  }
}

function* handleFetchKeyQrcodesBatch(action: PayloadAction<string[]>) {
  try {
    const data: KeyQrCodeItem[] = yield call(
      keyService.getQrcodesBatch,
      action.payload
    );
    yield put(fetchKeyQrcodesBatchSuccess(data));
  } catch (error) {
    yield put(
      fetchKeyQrcodesBatchFailure(
        extractErrorMessage(
          error,
          "Erro ao carregar QR Codes das chaves selecionadas."
        )
      )
    );
  }
}

function* handleFetchKeyOnly(action: PayloadAction<string>) {
  try {
    const data: KeyOnlyItem = yield call(keyService.getOnly, action.payload);
    yield put(fetchKeyOnlySuccess(data));
  } catch (error) {
    yield put(
      fetchKeyOnlyFailure(
        extractErrorMessage(error, "Erro ao carregar dados da chave.")
      )
    );
  }
}

function* handleCreateKey(action: PayloadAction<CreateKeyPayload>) {
  try {
    const created: KeyItem = yield call(keyService.create, action.payload);
    yield put(createKeySuccess(created));
    yield put(fetchKeyStatsRequest());
  } catch (error) {
    yield put(
      createKeyFailure(extractErrorMessage(error, "Erro ao cadastrar chave."))
    );
  }
}

function* handleUpdateKey(
  action: PayloadAction<{ publicId: string; data: UpdateKeyPayload }>
) {
  try {
    const updated: KeyItem = yield call(
      keyService.update,
      action.payload.publicId,
      action.payload.data
    );
    yield put(updateKeySuccess(updated));
    yield put(fetchKeyStatsRequest());
  } catch (error) {
    yield put(
      updateKeyFailure(extractErrorMessage(error, "Erro ao atualizar chave."))
    );
  }
}

function* handleDeleteKey(action: PayloadAction<string>) {
  try {
    yield call(keyService.remove, action.payload);
    yield put(deleteKeySuccess(action.payload));
    yield put(fetchKeyStatsRequest());
  } catch (error) {
    yield put(
      deleteKeyFailure(extractErrorMessage(error, "Erro ao remover chave."))
    );
  }
}

export function* keySaga() {
  yield takeLatest(fetchKeyStatsRequest.type, handleFetchKeyStats);
  yield takeLatest(fetchKeysRequest.type, handleFetchKeys);
  yield takeLatest(fetchKeyByIdRequest.type, handleFetchKeyById);
  yield takeLatest(fetchKeyQrcodeRequest.type, handleFetchKeyQrcode);
  yield takeLatest(fetchKeyQrcodesBatchRequest.type, handleFetchKeyQrcodesBatch);
  yield takeLatest(fetchKeyOnlyRequest.type, handleFetchKeyOnly);
  yield takeLatest(createKeyRequest.type, handleCreateKey);
  yield takeLatest(updateKeyRequest.type, handleUpdateKey);
  yield takeLatest(deleteKeyRequest.type, handleDeleteKey);
}