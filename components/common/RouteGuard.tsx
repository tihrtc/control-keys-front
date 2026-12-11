"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LuShieldAlert } from "react-icons/lu";
import { useAccessControl } from "@/hooks/useAccessControl";

export function RouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading, canAccessRoute, allowedRoutes } =
    useAccessControl();

  const allowed = canAccessRoute(pathname || "/");

  useEffect(() => {
    if (!loading && isAuthenticated && !allowed && allowedRoutes.length > 0) {
      const fallbackRoute = allowedRoutes[0] || "/";
      if (pathname !== fallbackRoute) {
        router.replace(fallbackRoute);
      }
    }
  }, [loading, isAuthenticated, allowed, allowedRoutes, pathname, router]);

  if (loading) {
    return <>{children}</>;
  }

  if (isAuthenticated && !allowed) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-500 mb-3">
          <LuShieldAlert className="w-7 h-7" />
        </div>
        <h2 className="text-base font-bold text-primary">Acesso restrito</h2>
        <p className="text-xs text-secondary mt-1 max-w-sm">
          Seu perfil de acesso não possui permissão para visualizar esta tela.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}