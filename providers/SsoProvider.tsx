"use client";

import React, { createContext, useCallback, useContext, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { getSsoManualLoginUrl } from "@/services/authServices";
import { SsoSessionUser } from "@/types/auth";
import {
  checkAuthRequest,
  logoutRequest,
  ssoLoginManualRequired,
} from "@/store/slices/authSlice";

interface SsoContextValue {
  user: SsoSessionUser | null;
  isAuthenticated: boolean;
  loading: boolean;
  manualLoginUrl: string | null;
  refreshUser: () => void;
  logout: () => void;
}

const SsoContext = createContext<SsoContextValue>({
  user: null,
  isAuthenticated: false,
  loading: true,
  manualLoginUrl: null,
  refreshUser: () => {},
  logout: () => {},
});

export function SsoProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, manualLoginUrl } = useAppSelector(
    (state) => state.auth
  );

  const refreshUser = useCallback(() => {
    dispatch(checkAuthRequest());
  }, [dispatch]);

  useEffect(() => {
    dispatch(checkAuthRequest());

    const handleManualLogin = (event: Event) => {
      const customEvent = event as CustomEvent<{ url?: string }>;
      const fallbackUrl =
        customEvent.detail?.url || getSsoManualLoginUrl() || null;

      if (fallbackUrl) {
        dispatch(ssoLoginManualRequired(fallbackUrl));
      }
    };

    window.addEventListener("sso:manual-login-required", handleManualLogin);
    return () => {
      window.removeEventListener("sso:manual-login-required", handleManualLogin);
    };
  }, [dispatch]);

  const logout = useCallback(() => {
    dispatch(logoutRequest());
  }, [dispatch]);

  return (
    <SsoContext.Provider
      value={{
        user,
        isAuthenticated,
        loading,
        manualLoginUrl,
        refreshUser,
        logout,
      }}
    >
      {manualLoginUrl && (
        <div className="bg-amber-50 border-b border-amber-300 px-4 py-3 text-sm text-amber-950 flex flex-wrap items-center justify-between gap-3">
          <span>
            Não foi possível entrar automaticamente pela sessão central do domínio.
          </span>
          <a
            href={manualLoginUrl}
            className="font-semibold underline hover:text-amber-700"
          >
            Entrar com usuário e senha do domínio
          </a>
        </div>
      )}
      {children}
    </SsoContext.Provider>
  );
}

export function useSso() {
  return useContext(SsoContext);
}