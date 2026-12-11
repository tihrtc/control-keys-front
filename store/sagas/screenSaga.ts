import { call, put, takeLatest } from "redux-saga/effects";
import { screenService } from "@/services/screenService";
import { ScreenMenuNode, ScreenModuleGroup } from "@/types/screen";
import {
  fetchMyScreensFailure,
  fetchMyScreensRequest,
  fetchMyScreensSuccess,
  fetchScreenCatalogFailure,
  fetchScreenCatalogRequest,
  fetchScreenCatalogSuccess,
} from "@/store/slices/screenSlice";

function* handleFetchMyScreens() {
  try {
    const tree: ScreenMenuNode[] = yield call(screenService.getMyScreens);
    yield put(fetchMyScreensSuccess(tree));
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao carregar telas permitidas.";
    yield put(fetchMyScreensFailure(message));
  }
}

function* handleFetchScreenCatalog() {
  try {
    const groups: ScreenModuleGroup[] = yield call(
      screenService.listAllGrouped,
      false
    );
    yield put(fetchScreenCatalogSuccess(groups));
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Erro ao carregar catálogo de telas.";
    yield put(fetchScreenCatalogFailure(message));
  }
}

export function* screenSaga() {
  yield takeLatest(fetchMyScreensRequest.type, handleFetchMyScreens);
  yield takeLatest(fetchScreenCatalogRequest.type, handleFetchScreenCatalog);
}