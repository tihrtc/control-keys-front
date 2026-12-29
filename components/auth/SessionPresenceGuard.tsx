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
    console.log("[SessionPresenceGuard]", { loading, isAuthenticated });

    if (loading || !isAuthenticated) return;

    let active = true;

    const ping = async () => {
      try {
        console.log("[SessionPresenceGuard] Disparando getMe()...");
        const sessionUser = await authServices.getMe();
        if (!active) return;

        if (!sessionUser) {
          dispatch(logoutRequest());
        }
      } catch (err) {
        console.warn("[SessionPresenceGuard] Falha transitória no getMe():", err);
      }
    };

    // Dispara imediatamente ao montar/autenticar
    void ping();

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