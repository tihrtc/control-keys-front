import { call, put, takeLatest } from "redux-saga/effects";
import { authServices, SsoRedirectResult } from "@/services/authServices";
import { SsoSessionUser } from "@/types/auth";
import {
  checkAuthRequest,
  fetchMeFailure,
  fetchMeRequest,
  fetchMeSuccess,
  logoutFailure,
  logoutRequest,
  logoutSuccess,
  ssoLoginManualRequired,
  ssoLoginRequest,
} from "../slices/authSlice";

function* handleCheckOrFetchMe(): Generator {
  try {
    console.log("[authSaga] handleCheckOrFetchMe -> chamando authServices.getMe()");
    const user = (yield call([authServices, authServices.getMe])) as SsoSessionUser | null;
    console.log("[authSaga] handleCheckOrFetchMe <- retorno getMe():", user);
    yield put(fetchMeSuccess(user));
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível consultar a sessão SSO.";
    console.error("[authSaga] handleCheckOrFetchMe erro:", message);
    yield put(fetchMeFailure(message));
  }
}

function* handleSsoLogin(): Generator {
  try {
    const result = (yield call([
      authServices,
      authServices.redirectToSsoLogin,
    ])) as SsoRedirectResult;

    if (result?.manualLoginUrl) {
      yield put(ssoLoginManualRequired(result.manualLoginUrl));
    }
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível redirecionar para o gateway SSO.";
    console.warn("[authSaga] handleSsoLogin erro:", message);
  }
}

function* handleLogout(): Generator {
  try {
    yield call([authServices, authServices.logout]);
    yield put(logoutSuccess());
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível encerrar a sessão local.";
    yield put(logoutFailure(message));
  }
}

export function* authSaga(): Generator {
  yield takeLatest(checkAuthRequest.type, handleCheckOrFetchMe);
  yield takeLatest(fetchMeRequest.type, handleCheckOrFetchMe);
  yield takeLatest(ssoLoginRequest.type, handleSsoLogin);
  yield takeLatest(logoutRequest.type, handleLogout);
}