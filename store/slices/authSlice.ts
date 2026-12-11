import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { SsoSessionUser } from "@/types/auth";

export interface AuthState {
  user: SsoSessionUser | null;
  loading: boolean;
  loggingOut: boolean;
  error: string | null;
  isAuthenticated: boolean;
  manualLoginUrl: string | null;
}

const initialState: AuthState = {
  user: null,
  loading: true,
  loggingOut: false,
  error: null,
  isAuthenticated: false,
  manualLoginUrl: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    checkAuthRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchMeRequest(state) {
      state.loading = true;
      state.error = null;
    },
    fetchMeSuccess(state, action: PayloadAction<SsoSessionUser | null>) {
      state.loading = false;
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.error = null;
      if (action.payload) {
        state.manualLoginUrl = null;
      }
    },
    fetchMeFailure(state, action: PayloadAction<string>) {
      state.loading = false;
      state.user = null;
      state.isAuthenticated = false;
      state.error = action.payload;
    },

    ssoLoginRequest(state) {
      state.loading = true;
      state.error = null;
    },
    ssoLoginManualRequired(state, action: PayloadAction<string>) {
      state.loading = false;
      state.manualLoginUrl = action.payload;
    },
    clearManualLoginUrl(state) {
      state.manualLoginUrl = null;
    },

    logoutRequest(state) {
      state.loggingOut = true;
      state.error = null;
    },
    logoutSuccess(state) {
      state.loggingOut = false;
      state.user = null;
      state.isAuthenticated = false;
      state.manualLoginUrl = null;
      state.error = null;
    },
    logoutFailure(state, action: PayloadAction<string>) {
      state.loggingOut = false;
      state.error = action.payload;
    },
    logout(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.loggingOut = false;
      state.error = null;
      state.manualLoginUrl = null;
    },
  },
});

export const {
  checkAuthRequest,
  fetchMeRequest,
  fetchMeSuccess,
  fetchMeFailure,
  ssoLoginRequest,
  ssoLoginManualRequired,
  clearManualLoginUrl,
  logoutRequest,
  logoutSuccess,
  logoutFailure,
  logout,
} = authSlice.actions;

export default authSlice.reducer;