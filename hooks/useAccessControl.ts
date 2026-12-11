"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useAppSelector } from "@/store";

type AuthUserShape = {
  is_admin?: boolean;
  role?: string;
  role_code?: string;
  system_role?: string;
  roles?: Array<string | { code?: string; name?: string }>;
  permissions?: string[];
} | null;

const ADMIN_ROLE_TOKENS = new Set(["admin", "administrator", "superadmin"]);

export function useAccessControl() {
  const { user, isAuthenticated, loading: authLoading } = useAppSelector(
    (state) => state.auth
  );
  const { myMenuTree, allowedRoutes, loadingMenu } = useAppSelector(
    (state) => state.screens
  );

  const isAdmin = useMemo(() => {
    const rawUser = user as AuthUserShape;
    if (!rawUser) return false;

    if (rawUser.is_admin === true) {
      return true;
    }

    const directRole = String(
      rawUser.role ?? rawUser.role_code ?? rawUser.system_role ?? ""
    )
      .trim()
      .toLowerCase();

    if (ADMIN_ROLE_TOKENS.has(directRole)) {
      return true;
    }

    if (Array.isArray(rawUser.roles)) {
      return rawUser.roles.some((item) => {
        const token =
          typeof item === "string"
            ? item
            : String(item?.code ?? item?.name ?? "");
        return ADMIN_ROLE_TOKENS.has(token.trim().toLowerCase());
      });
    }

    return false;
  }, [user]);

  const effectivePermissions = useMemo(() => {
    const perms = (user as AuthUserShape)?.permissions;
    return new Set(Array.isArray(perms) ? perms : []);
  }, [user]);

  const hasPermission = useCallback(
    (code: string): boolean => {
      const allowed = !isAuthenticated ? false : isAdmin ? true : effectivePermissions.has(code);
      console.log("[useAccessControl] hasPermission:", {
        code,
        isAuthenticated,
        isAdmin,
        allowed,
      });
      return allowed;
    },
    [isAuthenticated, isAdmin, effectivePermissions]
  );

  const hasAnyPermission = useCallback(
    (codes: string[]): boolean => {
      const allowed = !isAuthenticated
        ? false
        : isAdmin
        ? true
        : codes.some((code) => effectivePermissions.has(code));
      console.log("[useAccessControl] hasAnyPermission:", {
        codes,
        isAuthenticated,
        isAdmin,
        allowed,
      });
      return allowed;
    },
    [isAuthenticated, isAdmin, effectivePermissions]
  );

  const canAccessRoute = useCallback(
    (pathname: string): boolean => {
      if (!isAuthenticated) return false;
      if (isAdmin) return true;
      if (allowedRoutes.length === 0) return pathname === "/";
      return allowedRoutes.some((route) =>
        route === "/" ? pathname === "/" : pathname.startsWith(route)
      );
    },
    [isAuthenticated, isAdmin, allowedRoutes]
  );

  useEffect(() => {
    console.log("[useAccessControl] Estado atual:", {
      isAuthenticated,
      authLoading,
      loadingMenu,
      isAdmin,
      user,
      effectivePermissions: Array.from(effectivePermissions),
      allowedRoutes,
    });
  }, [
    isAuthenticated,
    authLoading,
    loadingMenu,
    isAdmin,
    user,
    effectivePermissions,
    allowedRoutes,
  ]);

  return {
    isAdmin,
    isAuthenticated,
    loading: authLoading || loadingMenu,
    myMenuTree,
    allowedRoutes,
    hasPermission,
    hasAnyPermission,
    canAccessRoute,
  };
}