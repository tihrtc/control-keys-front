import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { PaginationMeta } from "@/types/shared";
import {
  SelectedUserItem,
  UserItem,
  UserListParams,
  UserOnlyItem,
  UserPaginatedData,
  UserQrCodeItem,
  UserStats,
  UserTableItem,
} from "@/types/user";
import { SyncSsoSummary } from "@/services/userService";

export interface UserState {
  users: UserTableItem[];
  selectedUser: SelectedUserItem | null;
  lookedUpUser: UserItem | null;
  pagination: PaginationMeta | null;
  stats: UserStats | null;
  syncSummary: SyncSsoSummary | null;
  loading: boolean;
  loadingDetail: boolean;
  loadingQrCode: boolean;
  statsLoading: boolean;
  lookupLoading: boolean;
  syncingSso: boolean;
  submitting: boolean;
  error: string | null;
  lookupError: string | null;
  feedbackMessage: string | null;
}

const initialState: UserState = {
  users: [],
  selectedUser: null,
  lookedUpUser: null,
  pagination: null,
  stats: null,
  syncSummary: null,
  loading: false,
  loadingDetail: false,
  loadingQrCode: false,
  statsLoading: false,
  lookupLoading: false,
  syncingSso: false,
  submitting: false,
  error: null,
  lookupError: null,
  feedbackMessage: null,
};

function toTableItem(incoming: UserItem): UserTableItem {
  return {
    public_id: incoming.public_id,
    registration_number: incoming.registration_number ?? null,
    name: incoming.name,
    user_type: incoming.user_type,
    status_name: incoming.status_name ?? null,
    job_name: incoming.job_name ?? null,
    department_name: incoming.department_name ?? null,
    document_number: incoming.document_number ?? null,
    phone: incoming.phone ?? null,
    email: incoming.email ?? null,
    role: incoming.role ?? null,
  };
}

function upsertUserInList(
  list: UserTableItem[],
  incoming: UserItem
): UserTableItem[] {
  const tableItem = toTableItem(incoming);
  const index = list.findIndex((item) => item.public_id === tableItem.public_id);
  if (index === -1) {
    return [tableItem, ...list];
  }
  const updated = [...list];
  updated[index] = { ...updated[index], ...tableItem };
  return updated;
}

const userSlice = createSlice({
  name: "users",
  initialState,
  reducers: {
    // Listagem paginada (GET /users)
    fetchUsersRequest(
      state,
      _action: PayloadAction<UserListParams | undefined>
    ) {
      state.loading = true;
      state.error = null;
    },
    fetchUsersSuccess(state, action: PayloadAction<UserPaginatedData>) {
      state.loading = false;
      state.users = action.payload.items ?? [];
      state.pagination = action.payload.pagination ?? null;
      state.error = null;
    },
    fetchUsersFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.error = action.payload;
    },

    // Detalhe completo (GET /users/{public_id})
    fetchUserDetailRequest(state, _action: PayloadAction<string>) {
      state.loadingDetail = true;
      state.error = null;
    },
    fetchUserDetailSuccess(state, action: PayloadAction<UserItem>) {
      state.loadingDetail = false;
      state.selectedUser = {
        ...(state.selectedUser?.public_id === action.payload.public_id
          ? state.selectedUser
          : {}),
        ...action.payload,
      };
      state.users = upsertUserInList(state.users, action.payload);
    },
    fetchUserDetailFailure(state, action: PayloadAction<string>) {
      state.loadingDetail = false;
      state.error = action.payload;
    },

    // QR Code sob demanda (GET /users/{public_id}/qrcode)
    fetchUserQrcodeRequest(state, _action: PayloadAction<string>) {
      state.loadingQrCode = true;
      state.error = null;
    },
    fetchUserQrcodeSuccess(state, action: PayloadAction<UserQrCodeItem>) {
      state.loadingQrCode = false;
      const incoming = action.payload;
      if (state.selectedUser?.public_id === incoming.public_id) {
        state.selectedUser = {
          ...state.selectedUser,
          ...incoming,
        };
      } else {
        state.selectedUser = {
          public_id: incoming.public_id,
          registration_number: incoming.registration_number ?? null,
          name: incoming.name,
          user_type: "requester",
          job_name: incoming.job_name ?? null,
          department_name: incoming.department_name ?? null,
          qr_code: incoming.qr_code ?? null,
        };
      }
    },
    fetchUserQrcodeFailure(state, action: PayloadAction<string>) {
      state.loadingQrCode = false;
      state.error = action.payload;
    },

    // Dados essenciais para edição (GET /users/{public_id}/only)
    fetchUserOnlyRequest(state, _action: PayloadAction<string>) {
      state.loadingDetail = true;
      state.error = null;
    },
    fetchUserOnlySuccess(state, action: PayloadAction<UserOnlyItem>) {
      state.loadingDetail = false;
      const incoming = action.payload;
      if (state.selectedUser?.public_id === incoming.public_id) {
        state.selectedUser = {
          ...state.selectedUser,
          ...incoming,
        };
      } else {
        state.selectedUser = {
          ...incoming,
        };
      }
    },
    fetchUserOnlyFailure(state, action: PayloadAction<string>) {
      state.loadingDetail = false;
      state.error = action.payload;
    },

    // Estatísticas (GET /users/stats)
    fetchUserStatsRequest(state) {
      state.statsLoading = true;
    },
    fetchUserStatsSuccess(state, action: PayloadAction<UserStats>) {
      state.statsLoading = false;
      state.stats = action.payload;
    },
    fetchUserStatsFailure(state, action: PayloadAction<string>) {
      state.statsLoading = false;
      state.error = action.payload;
    },

    // Sincronização SSO (POST /users/sync-sso)
    syncUsersFromSsoRequest(state) {
      state.syncingSso = true;
      state.error = null;
      state.feedbackMessage = null;
    },
    syncUsersFromSsoSuccess(state, action: PayloadAction<SyncSsoSummary>) {
      state.syncingSso = false;
      state.syncSummary = action.payload;
      state.error = null;
      state.feedbackMessage = `Sincronização concluída: ${action.payload.created} novos colaboradores importados.`;
    },
    syncUsersFromSsoFailure(state, action: PayloadAction<string>) {
      state.syncingSso = false;
      state.error = action.payload;
    },

    // Busca/provisionamento por matrícula
    lookupUserByRegistrationRequest(state, _action: PayloadAction<string>) {
      state.lookupLoading = true;
      state.lookupError = null;
      state.feedbackMessage = null;
    },
    lookupUserByRegistrationSuccess(state, action: PayloadAction<UserItem>) {
      state.lookupLoading = false;
      state.lookedUpUser = action.payload;
      state.selectedUser = action.payload;
      state.users = upsertUserInList(state.users, action.payload);
      state.lookupError = null;
    },
    lookupUserByRegistrationFailure(state, action: PayloadAction<string>) {
      state.lookupLoading = false;
      state.lookupError = action.payload;
    },

    // Criação (POST /users)
    createUserRequest(
      state,
      _action: PayloadAction<Record<string, unknown>>
    ) {
      state.submitting = true;
      state.error = null;
      state.feedbackMessage = null;
    },
    createUserSuccess(state, action: PayloadAction<UserItem>) {
      state.submitting = false;
      state.selectedUser = action.payload;
      state.lookedUpUser = action.payload;
      state.users = upsertUserInList(state.users, action.payload);
      state.error = null;
      state.feedbackMessage = "Usuário cadastrado com sucesso.";
    },
    createUserFailure(state, action: PayloadAction<string>) {
      state.submitting = false;
      state.error = action.payload;
    },

    // Utilitários de estado
    setSelectedUser(state, action: PayloadAction<SelectedUserItem | null>) {
      state.selectedUser = action.payload;
    },
    clearUserFeedback(state) {
      state.error = null;
      state.lookupError = null;
      state.feedbackMessage = null;
    },
  },
});

export const {
  fetchUsersRequest,
  fetchUsersSuccess,
  fetchUsersFailure,
  fetchUserDetailRequest,
  fetchUserDetailSuccess,
  fetchUserDetailFailure,
  fetchUserQrcodeRequest,
  fetchUserQrcodeSuccess,
  fetchUserQrcodeFailure,
  fetchUserOnlyRequest,
  fetchUserOnlySuccess,
  fetchUserOnlyFailure,
  fetchUserStatsRequest,
  fetchUserStatsSuccess,
  fetchUserStatsFailure,
  syncUsersFromSsoRequest,
  syncUsersFromSsoSuccess,
  syncUsersFromSsoFailure,
  lookupUserByRegistrationRequest,
  lookupUserByRegistrationSuccess,
  lookupUserByRegistrationFailure,
  createUserRequest,
  createUserSuccess,
  createUserFailure,
  setSelectedUser,
  clearUserFeedback,
} = userSlice.actions;

export default userSlice.reducer;