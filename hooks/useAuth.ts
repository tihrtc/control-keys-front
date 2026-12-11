"use client";

import { useState, useEffect, useCallback, ChangeEvent, SyntheticEvent } from "react";
import { useAppDispatch, useAppSelector } from "@/store";
import {
    checkAuthRequest,
    clearManualLoginUrl,
    logoutRequest,
    ssoLoginRequest,
} from "@/store/slices/authSlice";
import { FormCredentials } from "@/types/auth";


export function useAuth() {
    const dispatch = useAppDispatch();
    const {
        user,
        isAuthenticated,
        loading,
        loggingOut,
        error,
        manualLoginUrl,
    } = useAppSelector((state) => state.auth);

    const [formCredentials, setFormCredentials] = useState<FormCredentials>({
        emailOrCpf: "",
        password: "",
    });

    // Dispara a verificação de sessão SSO (/api/v1/auth/me) via Redux-Saga
    useEffect(() => {
        dispatch(checkAuthRequest());
    }, [dispatch]);

    const updateCredentials = useCallback(
        (
            fieldOrData:
                | string
                | Partial<FormCredentials>
                | ChangeEvent<HTMLInputElement>,
            value?: unknown
        ) => {
            if (typeof fieldOrData === "string") {
                setFormCredentials((prev) => ({ ...prev, [fieldOrData]: value }));
            } else if (
                typeof fieldOrData === "object" &&
                fieldOrData !== null &&
                "target" in fieldOrData
            ) {
                const target = fieldOrData.target as HTMLInputElement | null | undefined;
                if (target && typeof target === "object" && "name" in target && "value" in target) {
                    setFormCredentials((prev) => ({ ...prev, [target.name]: target.value }));
                }
            } else if (typeof fieldOrData === "object" && fieldOrData !== null) {
                setFormCredentials((prev) => ({
                    ...prev,
                    ...(fieldOrData as Partial<FormCredentials>),
                }));
            }
        },
        []
    );

    // Dispara o redirecionamento para o gateway SSO via saga
    const login = useCallback(
        async (e?: SyntheticEvent): Promise<boolean> => {
            if (e) e.preventDefault();
            dispatch(ssoLoginRequest());
            return true;
        },
        [dispatch]
    );

    // Dispara o encerramento local via saga
    const logout = useCallback(async () => {
        dispatch(logoutRequest());
        setFormCredentials({
            emailOrCpf: "",
            password: "",
        });
    }, [dispatch]);

    const clearManualLogin = useCallback(() => {
        dispatch(clearManualLoginUrl());
    }, [dispatch]);

    return {
        formCredentials,
        updateCredentials,
        login,
        logout,
        clearManualLogin,
        loading,
        authenticating: loading,
        loggingOut,
        error,
        isAuthenticated,
        user,
        manualLoginUrl,
    };
}