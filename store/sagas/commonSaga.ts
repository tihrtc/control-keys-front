import { all, call, put, takeLatest } from "redux-saga/effects";
import { PayloadAction } from "@reduxjs/toolkit";

import {
  fetchAllCommonLookupsRequest,
  fetchCommonBlocksFailure,
  fetchCommonBlocksRequest,
  fetchCommonBlocksSuccess,
  fetchCommonDepartmentsFailure,
  fetchCommonDepartmentsRequest,
  fetchCommonDepartmentsSuccess,
  fetchCommonFloorsFailure,
  fetchCommonFloorsRequest,
  fetchCommonFloorsSuccess,
  fetchCommonJobsFailure,
  fetchCommonJobsRequest,
  fetchCommonJobsSuccess,
  fetchCommonStatusesFailure,
  fetchCommonStatusesRequest,
  fetchCommonStatusesSuccess,
  fetchCommonSubdepartmentsFailure,
  fetchCommonSubdepartmentsRequest,
  fetchCommonSubdepartmentsSuccess,
  fetchCommonUsersFailure,
  fetchCommonUsersRequest,
  fetchCommonUsersSuccess,
} from "@/store/slices/commonSlice";
import {
  CommonDepartmentOption,
  CommonFloorsParams,
  CommonJobOption,
  CommonJobsParams,
  CommonLocationOption,
  CommonStatusOption,
  CommonSubdepartmentOption,
  CommonSubdepartmentsParams,
  CommonUserOption,
  CommonUsersParams,
} from "@/types/common";
import { commonService } from "@/services/commonService";

function extractErrorMessage(error: unknown, fallback: string): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (
      error as { response?: { data?: { message?: string; detail?: string } } }
    ).response?.data?.message === "string"
  ) {
    return (error as { response: { data: { message: string } } }).response.data
      .message;
  }
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error &&
    typeof (error as { response?: { data?: { detail?: string } } }).response?.data
      ?.detail === "string"
  ) {
    return (error as { response: { data: { detail: string } } }).response.data
      .detail;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

function* handleFetchCommonBlocks() {
  try {
    const data: CommonLocationOption[] = yield call(commonService.getBlocks);
    yield put(fetchCommonBlocksSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonBlocksFailure(
        extractErrorMessage(error, "Erro ao carregar blocos para seleção.")
      )
    );
  }
}

function* handleFetchCommonFloors(
  action: PayloadAction<CommonFloorsParams | string | undefined>
) {
  try {
    const data: CommonLocationOption[] = yield call(
      commonService.getFloors,
      action.payload
    );
    yield put(fetchCommonFloorsSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonFloorsFailure(
        extractErrorMessage(error, "Erro ao carregar andares para seleção.")
      )
    );
  }
}

function* handleFetchCommonDepartments() {
  try {
    const data: CommonDepartmentOption[] = yield call(
      commonService.getDepartments
    );
    yield put(fetchCommonDepartmentsSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonDepartmentsFailure(
        extractErrorMessage(error, "Erro ao carregar setores para seleção.")
      )
    );
  }
}

function* handleFetchCommonSubdepartments(
  action: PayloadAction<CommonSubdepartmentsParams | string | undefined>
) {
  try {
    const data: CommonSubdepartmentOption[] = yield call(
      commonService.getSubdepartments,
      action.payload
    );
    yield put(fetchCommonSubdepartmentsSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonSubdepartmentsFailure(
        extractErrorMessage(error, "Erro ao carregar subsetores para seleção.")
      )
    );
  }
}

function* handleFetchCommonStatuses(action: PayloadAction<string | undefined>) {
  try {
    const data: CommonStatusOption[] = yield call(
      commonService.getStatuses,
      action.payload
    );
    yield put(fetchCommonStatusesSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonStatusesFailure(
        extractErrorMessage(error, "Erro ao carregar status para seleção.")
      )
    );
  }
}

function* handleFetchCommonUsers(
  action: PayloadAction<CommonUsersParams | undefined>
) {
  try {
    const data: CommonUserOption[] = yield call(
      commonService.getUsers,
      action.payload
    );
    yield put(fetchCommonUsersSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonUsersFailure(
        extractErrorMessage(
          error,
          "Erro ao carregar usuários/colaboradores para seleção."
        )
      )
    );
  }
}

function* handleFetchCommonJobs(
  action: PayloadAction<CommonJobsParams | undefined>
) {
  try {
    const data: CommonJobOption[] = yield call(
      commonService.getJobs,
      action.payload
    );
    yield put(fetchCommonJobsSuccess(data));
  } catch (error) {
    yield put(
      fetchCommonJobsFailure(
        extractErrorMessage(error, "Erro ao carregar cargos para seleção.")
      )
    );
  }
}

function* handleFetchAllCommonLookups(
  action: PayloadAction<
    | {
        statusEntity?: string;
        floorParams?: CommonFloorsParams | string;
        subdepartmentsParams?: CommonSubdepartmentsParams | string;
        usersParams?: CommonUsersParams;
        jobsParams?: CommonJobsParams;
      }
    | undefined
  >
) {
  const statusEntity = action.payload?.statusEntity;
  const floorParams = action.payload?.floorParams;
  const subdepartmentsParams = action.payload?.subdepartmentsParams;
  const usersParams = action.payload?.usersParams;
  const jobsParams = action.payload?.jobsParams;

  yield all([
    call(handleFetchCommonBlocks),
    call(handleFetchCommonFloors, {
      type: fetchCommonFloorsRequest.type,
      payload: floorParams,
    }),
    call(handleFetchCommonDepartments),
    call(handleFetchCommonSubdepartments, {
      type: fetchCommonSubdepartmentsRequest.type,
      payload: subdepartmentsParams,
    }),
    call(handleFetchCommonStatuses, {
      type: fetchCommonStatusesRequest.type,
      payload: statusEntity,
    }),
    call(handleFetchCommonUsers, {
      type: fetchCommonUsersRequest.type,
      payload: usersParams,
    }),
    call(handleFetchCommonJobs, {
      type: fetchCommonJobsRequest.type,
      payload: jobsParams,
    }),
  ]);
}

export function* commonSaga() {
  yield takeLatest(fetchCommonBlocksRequest.type, handleFetchCommonBlocks);
  yield takeLatest(fetchCommonFloorsRequest.type, handleFetchCommonFloors);
  yield takeLatest(
    fetchCommonDepartmentsRequest.type,
    handleFetchCommonDepartments
  );
  yield takeLatest(
    fetchCommonSubdepartmentsRequest.type,
    handleFetchCommonSubdepartments
  );
  yield takeLatest(fetchCommonStatusesRequest.type, handleFetchCommonStatuses);
  yield takeLatest(fetchCommonUsersRequest.type, handleFetchCommonUsers);
  yield takeLatest(fetchCommonJobsRequest.type, handleFetchCommonJobs);
  yield takeLatest(fetchAllCommonLookupsRequest.type, handleFetchAllCommonLookups);
}