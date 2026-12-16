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
import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export interface CommonLookupState {
  blocks: CommonLocationOption[];
  floors: CommonLocationOption[];
  departments: CommonDepartmentOption[];
  subdepartments: CommonSubdepartmentOption[];
  statuses: CommonStatusOption[];
  users: CommonUserOption[];
  jobs: CommonJobOption[];
  loadingBlocks: boolean;
  loadingFloors: boolean;
  loadingDepartments: boolean;
  loadingSubdepartments: boolean;
  loadingStatuses: boolean;
  loadingUsers: boolean;
  loadingJobs: boolean;
  error: string | null;
}

const initialState: CommonLookupState = {
  blocks: [],
  floors: [],
  departments: [],
  subdepartments: [],
  statuses: [],
  users: [],
  jobs: [],
  loadingBlocks: false,
  loadingFloors: false,
  loadingDepartments: false,
  loadingSubdepartments: false,
  loadingStatuses: false,
  loadingUsers: false,
  loadingJobs: false,
  error: null,
};

const commonSlice = createSlice({
  name: "common",
  initialState,
  reducers: {
    // Blocos (/common/blocks)
    fetchCommonBlocksRequest(state) {
      state.loadingBlocks = true;
      state.error = null;
    },
    fetchCommonBlocksSuccess(
      state,
      action: PayloadAction<CommonLocationOption[]>
    ) {
      state.loadingBlocks = false;
      state.blocks = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonBlocksFailure(state, action: PayloadAction<string>) {
      state.loadingBlocks = false;
      state.error = action.payload;
    },

    // Andares (/common/floors?block_public_id=...)
    fetchCommonFloorsRequest(
      state,
      _action: PayloadAction<CommonFloorsParams | string | undefined>
    ) {
      state.loadingFloors = true;
      state.error = null;
    },
    fetchCommonFloorsSuccess(
      state,
      action: PayloadAction<CommonLocationOption[]>
    ) {
      state.loadingFloors = false;
      state.floors = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonFloorsFailure(state, action: PayloadAction<string>) {
      state.loadingFloors = false;
      state.error = action.payload;
    },
    clearCommonFloors(state) {
      state.floors = [];
      state.loadingFloors = false;
    },

    // Setores / Departamentos (/common/departments)
    fetchCommonDepartmentsRequest(state) {
      state.loadingDepartments = true;
      state.error = null;
    },
    fetchCommonDepartmentsSuccess(
      state,
      action: PayloadAction<CommonDepartmentOption[]>
    ) {
      state.loadingDepartments = false;
      state.departments = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonDepartmentsFailure(state, action: PayloadAction<string>) {
      state.loadingDepartments = false;
      state.error = action.payload;
    },

    // Subsetores (/common/subdepartments?department_public_id=...)
    fetchCommonSubdepartmentsRequest(
      state,
      _action: PayloadAction<CommonSubdepartmentsParams | string | undefined>
    ) {
      state.loadingSubdepartments = true;
      state.error = null;
    },
    fetchCommonSubdepartmentsSuccess(
      state,
      action: PayloadAction<CommonSubdepartmentOption[]>
    ) {
      state.loadingSubdepartments = false;
      state.subdepartments = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonSubdepartmentsFailure(state, action: PayloadAction<string>) {
      state.loadingSubdepartments = false;
      state.error = action.payload;
    },
    clearCommonSubdepartments(state) {
      state.subdepartments = [];
      state.loadingSubdepartments = false;
    },

    // Status (/common/statuses?entity=...)
    fetchCommonStatusesRequest(
      state,
      _action: PayloadAction<string | undefined>
    ) {
      state.loadingStatuses = true;
      state.error = null;
    },
    fetchCommonStatusesSuccess(
      state,
      action: PayloadAction<CommonStatusOption[]>
    ) {
      state.loadingStatuses = false;
      state.statuses = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonStatusesFailure(state, action: PayloadAction<string>) {
      state.loadingStatuses = false;
      state.error = action.payload;
    },

    // Usuários (/common/users?search=...&user_type=...)
    fetchCommonUsersRequest(
      state,
      _action: PayloadAction<CommonUsersParams | undefined>
    ) {
      state.loadingUsers = true;
      state.error = null;
    },
    fetchCommonUsersSuccess(state, action: PayloadAction<CommonUserOption[]>) {
      state.loadingUsers = false;
      state.users = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonUsersFailure(state, action: PayloadAction<string>) {
      state.loadingUsers = false;
      state.error = action.payload;
    },

    // Cargos (/common/jobs?search=...)
    fetchCommonJobsRequest(
      state,
      _action: PayloadAction<CommonJobsParams | undefined>
    ) {
      state.loadingJobs = true;
      state.error = null;
    },
    fetchCommonJobsSuccess(state, action: PayloadAction<CommonJobOption[]>) {
      state.loadingJobs = false;
      state.jobs = Array.isArray(action.payload) ? action.payload : [];
      state.error = null;
    },
    fetchCommonJobsFailure(state, action: PayloadAction<string>) {
      state.loadingJobs = false;
      state.error = action.payload;
    },

    // Carregar blocos, andares, setores, subsetores, status, usuários e cargos de uma vez
    fetchAllCommonLookupsRequest(
      state,
      _action: PayloadAction<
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
      state.loadingBlocks = true;
      state.loadingFloors = true;
      state.loadingDepartments = true;
      state.loadingSubdepartments = true;
      state.loadingStatuses = true;
      state.loadingUsers = true;
      state.loadingJobs = true;
      state.error = null;
    },
  },
});

export const {
  fetchCommonBlocksRequest,
  fetchCommonBlocksSuccess,
  fetchCommonBlocksFailure,
  fetchCommonFloorsRequest,
  fetchCommonFloorsSuccess,
  fetchCommonFloorsFailure,
  clearCommonFloors,
  fetchCommonDepartmentsRequest,
  fetchCommonDepartmentsSuccess,
  fetchCommonDepartmentsFailure,
  fetchCommonSubdepartmentsRequest,
  fetchCommonSubdepartmentsSuccess,
  fetchCommonSubdepartmentsFailure,
  clearCommonSubdepartments,
  fetchCommonStatusesRequest,
  fetchCommonStatusesSuccess,
  fetchCommonStatusesFailure,
  fetchCommonUsersRequest,
  fetchCommonUsersSuccess,
  fetchCommonUsersFailure,
  fetchCommonJobsRequest,
  fetchCommonJobsSuccess,
  fetchCommonJobsFailure,
  fetchAllCommonLookupsRequest,
} = commonSlice.actions;

export default commonSlice.reducer;