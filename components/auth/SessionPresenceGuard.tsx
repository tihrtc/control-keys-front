"use client";

import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import { authServices } from "@/services/authServices";
import { logoutRequest } from "@/store/slices/authSlice";

const HEARTBEAT_INTERVAL_MS = 30_000;

export function SessionPresenceGuard() {
  const dispatch = useAppDispatch();
  const { isAuthenticated, loading } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (loading || !isAuthenticated) return;

    let active = true;

    const ping = async () => {
      try {
        const sessionUser = await authServices.getMe();
        if (!active) return;

        if (!sessionUser) {
          dispatch(logoutRequest());
        }
      } catch {
        // Falha transitória de rede/gateway: não derruba a sessão local automaticamente
      }
    };

    const intervalId = window.setInterval(() => {
      void ping();
    }, HEARTBEAT_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [isAuthenticated, loading, dispatch]);

  return null;
}