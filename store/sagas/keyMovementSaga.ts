import { call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";

import {
  KeyBoardOverviewData,
  KeyBoardParams,
  KeyCheckinPayload,
  KeyCheckoutPayload,
  KeyMovementItem,
  KeyMovementListParams,
  KeyMovementPaginatedData,
} from "@/types/keyMovement";
import {
  checkinKeyFailure,
  checkinKeyRequest,
  checkinKeySuccess,
  checkoutKeyFailure,
  checkoutKeyRequest,
  checkoutKeySuccess,
  fetchKeyBoardFailure,
  fetchKeyBoardRequest,
  fetchKeyBoardSuccess,
  fetchKeyMovementsFailure,
  fetchKeyMovementsRequest,
  fetchKeyMovementsSuccess,
} from "@/store/slices/keyMovementSlice";
import { fetchKeysRequest } from "@/store/slices/keySlice";
import { keyMovementsService } from "@/services/keyMovementsService";

function extractErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const data = (
      error as {
        response?: { data?: { message?: string; detail?: unknown } };
      }
    ).response?.data;

    if (typeof data?.message === "string" && data.message.trim()) {
      return data.message;
    }
    if (typeof data?.detail === "string" && data.detail.trim()) {
      return data.detail;
    }
    if (Array.isArray(data?.detail) && data.detail.length > 0) {
      const first = data.detail[0] as { msg?: string };
      if (typeof first?.msg === "string") {
        return first.msg;
      }
    }
  }

  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }

  return fallback;
}

function* handleFetchKeyMovements(
  action: PayloadAction<KeyMovementListParams | undefined>
) {
  try {
    const data: KeyMovementPaginatedData = yield call(
      [keyMovementsService, keyMovementsService.list],
      action.payload
    );
    yield put(fetchKeyMovementsSuccess(data));
  } catch (error) {
    yield put(
      fetchKeyMovementsFailure(
        extractErrorMessage(error, "Erro ao carregar movimentações de chaves.")
      )
    );
  }
}

function* handleFetchKeyBoard(
  action: PayloadAction<KeyBoardParams | undefined>
) {
  try {
    const data: KeyBoardOverviewData = yield call(
      [keyMovementsService, keyMovementsService.getBoard],
      action.payload
    );
    yield put(fetchKeyBoardSuccess(data));
  } catch (error) {
    yield put(
      fetchKeyBoardFailure(
        extractErrorMessage(error, "Erro ao carregar o quadro de chaves.")
      )
    );
  }
}

function* handleCheckoutKey(action: PayloadAction<KeyCheckoutPayload>) {
  try {
    const created: KeyMovementItem[] = yield call(
      [keyMovementsService, keyMovementsService.checkout],
      action.payload
    );
    yield put(checkoutKeySuccess(created));

    // Recarrega o Quadro de Chaves, a lista de chaves e o histórico de movimentações
    yield put(fetchKeyBoardRequest({ status_filter: "ALL" }));
    yield put(fetchKeysRequest({ page: 1, page_size: 200 }));
    yield put(fetchKeyMovementsRequest({ page: 1, page_size: 50 }));
  } catch (error) {
    yield put(
      checkoutKeyFailure(
        extractErrorMessage(error, "Erro ao registrar retirada da(s) chave(s).")
      )
    );
  }
}

function* handleCheckinKey(
  action: PayloadAction<{
    keyPublicId: string;
    payload: KeyCheckinPayload;
  }>
) {
  try {
    const updated: KeyMovementItem[] = yield call(
      [keyMovementsService, keyMovementsService.checkin],
      action.payload.keyPublicId,
      action.payload.payload
    );
    yield put(checkinKeySuccess(updated));

    // Recarrega o Quadro de Chaves, a lista de chaves e o histórico de movimentações
    yield put(fetchKeyBoardRequest({ status_filter: "ALL" }));
    yield put(fetchKeysRequest({ page: 1, page_size: 200 }));
    yield put(fetchKeyMovementsRequest({ page: 1, page_size: 50 }));
  } catch (error) {
    yield put(
      checkinKeyFailure(
        extractErrorMessage(error, "Erro ao registrar devolução da(s) chave(s).")
      )
    );
  }
}

export function* keyMovementSaga() {
  yield takeLatest(fetchKeyMovementsRequest.type, handleFetchKeyMovements);
  yield takeLatest(fetchKeyBoardRequest.type, handleFetchKeyBoard);
  yield takeLatest(checkoutKeyRequest.type, handleCheckoutKey);
  yield takeLatest(checkinKeyRequest.type, handleCheckinKey);
}