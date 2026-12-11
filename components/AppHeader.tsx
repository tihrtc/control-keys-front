"use client";

import React, { useState, useEffect, useMemo, useCallback, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LuLogIn,
  LuLogOut,
  LuMonitor,
  LuMoon,
  LuSun,
} from "react-icons/lu";
import { useAppDispatch, useAppSelector } from "@/store";
import {
  checkAuthRequest,
  clearManualLoginUrl,
  logoutRequest,
  ssoLoginRequest,
} from "@/store/slices/authSlice";
import {
  clearScreensState,
  fetchMyScreensRequest,
} from "@/store/slices/screenSlice";
import appIcon from "@/assets/circle_icon.png";

export interface AppHeaderProps {
  availableCount?: number;
  inUseCount?: number;
}

type ThemeMode = "system" | "light" | "dark";

interface NavItem {
  code: string;
  name: string;
  route: string;
}

const THEME_STORAGE_KEY = "theme-preference";

const FALLBACK_NAV_ITEMS: NavItem[] = [
  { code: "movements", name: "Movimentações", route: "/" },
  { code: "keys", name: "Chaves", route: "/keys" },
  { code: "collaborators", name: "Colaboradores", route: "/collaborators" },
  { code: "permissions", name: "Permissões", route: "/permissions" },
];

function HeaderNav({ navItems }: { navItems: NavItem[] }) {
  const pathname = usePathname();

  const isRouteActive = useCallback(
    (route: string) => {
      if (!pathname) return false;
      if (route === "/") {
        return (
          pathname === "/" ||
          pathname.startsWith("/moviments") ||
          pathname.startsWith("/movements") ||
          pathname.startsWith("/movimentacao")
        );
      }
      if (route === "/collaborators") {
        return (
          pathname.startsWith("/collaborators") ||
          pathname.startsWith("/users")
        );
      }
      if (route === "/permissions") {
        return (
          pathname.startsWith("/permissions") ||
          pathname.startsWith("/permissoes")
        );
      }
      return pathname.startsWith(route);
    },
    [pathname]
  );

  return (
    <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm">
      {navItems.map((item) => {
        const active = isRouteActive(item.route);
        return (
          <Link
            key={item.code}
            href={item.route}
            className={`px-3.5 py-1.5 rounded-lg font-medium transition-colors ${
              active
                ? "bg-badge-bg text-badge-text font-semibold"
                : "text-secondary hover:text-primary"
            }`}
          >
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}

function HeaderNavFallback({ navItems }: { navItems: NavItem[] }) {
  return (
    <nav className="hidden md:flex items-center gap-4 lg:gap-6 text-sm">
      {navItems.map((item) => (
        <Link
          key={item.code}
          href={item.route}
          className="px-3.5 py-1.5 rounded-lg font-medium transition-colors text-secondary hover:text-primary"
        >
          {item.name}
        </Link>
      ))}
    </nav>
  );
}

export function AppHeader({
  availableCount,
  inUseCount,
}: AppHeaderProps) {
  const dispatch = useAppDispatch();
  const { user, isAuthenticated, loading, loggingOut, manualLoginUrl } =
    useAppSelector((state) => state.auth);
  const { myMenuTree, loadingMenu } = useAppSelector(
    (state) => state.screens
  );
  const boardKeys = useAppSelector(
    (state) => state.keyMovements?.boardKeys ?? []
  );
  const currentlyPickedKeys = useAppSelector(
    (state) => state.keyMovements?.currentlyPickedKeys ?? []
  );

  const [themeMode, setThemeMode] = useState<ThemeMode>("system");

  const applyTheme = useCallback((mode: ThemeMode) => {
    if (typeof window === "undefined") return;
    const prefersDark = window.matchMedia(
      "(prefers-color-scheme: dark)"
    ).matches;
    const shouldBeDark = mode === "dark" || (mode === "system" && prefersDark);
    document.documentElement.classList.toggle("dark", shouldBeDark);
  }, []);

  useEffect(() => {
    const saved = localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
    const initialMode: ThemeMode =
      saved === "light" || saved === "dark" || saved === "system"
        ? saved
        : "system";

    setThemeMode(initialMode);
    applyTheme(initialMode);

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemThemeChange = () => {
      const current =
        (localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null) ||
        "system";
      if (current === "system") {
        applyTheme("system");
      }
    };

    mediaQuery.addEventListener("change", handleSystemThemeChange);
    return () =>
      mediaQuery.removeEventListener("change", handleSystemThemeChange);
  }, [applyTheme]);

  useEffect(() => {
    dispatch(checkAuthRequest());
  }, [dispatch]);

  // Busca as telas permitidas no backend assim que o usuário autenticar
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchMyScreensRequest());
    } else if (!loading) {
      dispatch(clearScreensState());
    }
  }, [isAuthenticated, loading, dispatch]);

  const computedCounts = useMemo(() => {
    if (typeof availableCount === "number" && typeof inUseCount === "number") {
      return { available: availableCount, inUse: inUseCount };
    }

    const totalBoard = Array.isArray(boardKeys) ? boardKeys.length : 0;
    const picked = Array.isArray(currentlyPickedKeys)
      ? currentlyPickedKeys.length
      : 0;
    const resolvedInUse = typeof inUseCount === "number" ? inUseCount : picked;
    const resolvedAvailable =
      typeof availableCount === "number"
        ? availableCount
        : Math.max(0, totalBoard - resolvedInUse);

    return { available: resolvedAvailable, inUse: resolvedInUse };
  }, [availableCount, inUseCount, boardKeys, currentlyPickedKeys]);

  const navItems = useMemo<NavItem[]>(() => {
    if (!isAuthenticated) {
      return [];
    }

    if (myMenuTree.length > 0) {
      return myMenuTree
        .filter((item) => item.is_visible)
        .map((item) => ({
          code: item.code,
          name: item.name,
          route: item.route,
        }));
    }

    // Fallback enquanto a árvore de telas ainda está carregando ou para admin sem seed
    const isAdmin = (user as { role?: string } | null)?.role === "admin";
    if (loadingMenu || isAdmin) {
      return FALLBACK_NAV_ITEMS;
    }

    return [];
  }, [isAuthenticated, myMenuTree, loadingMenu, user]);

  const handleCycleTheme = () => {
    const order: ThemeMode[] = ["system", "light", "dark"];
    const nextMode = order[(order.indexOf(themeMode) + 1) % order.length];
    setThemeMode(nextMode);
    localStorage.setItem(THEME_STORAGE_KEY, nextMode);
    applyTheme(nextMode);
  };

  const handleLogin = () => {
    if (loading || loggingOut) return;
    dispatch(clearManualLoginUrl());
    dispatch(ssoLoginRequest());
  };

  const handleLogout = () => {
    if (loading || loggingOut) return;
    dispatch(clearScreensState());
    dispatch(logoutRequest());
  };

  const displayedName =
    isAuthenticated && user?.display_name
      ? user.display_name
      : isAuthenticated && user?.login
        ? user.login
        : loading
          ? "Verificando sessão..."
          : "Visitante";

  const userInitial = (displayedName.trim()[0] || "V").toUpperCase();

  const authActionLoading = loading || loggingOut;

  const themeTitle =
    themeMode === "system"
      ? "Tema: Sistema (clique para Claro)"
      : themeMode === "light"
        ? "Tema: Claro (clique para Escuro)"
        : "Tema: Escuro (clique para Sistema)";

  return (
    <header className="no-print sticky top-0 z-40 w-full bg-surface border-b border-borderSubtle">
      {manualLoginUrl && (
        <div className="bg-amber-500/10 border-b border-amber-500/30 px-4 sm:px-6 py-2 text-xs text-amber-600 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
          <span>
            Não foi possível autenticar automaticamente pela sessão central do domínio.
          </span>
          <a
            href={manualLoginUrl}
            className="font-semibold underline hover:opacity-80"
          >
            Entrar com usuário e senha do domínio
          </a>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Marca / Unidade */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center shrink-0 shadow-xs bg-subtle border border-borderSubtle">
            <Image
              src={appIcon}
              alt="Control Keys"
              width={40}
              height={40}
              className="w-full h-full object-contain"
              priority
            />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-primary truncate leading-tight">
              Hospital Estadual de Franca
            </div>
            <div className="text-xs text-secondary truncate leading-tight mt-0.5">
              Control Keys · Movimentação de Chaves
            </div>
          </div>
        </div>

        {/* Navegação principal dinâmica baseada em tb_screens */}
        <Suspense fallback={<HeaderNavFallback navItems={navItems} />}>
          <HeaderNav navItems={navItems} />
        </Suspense>

        {/* Indicadores, tema, usuário e entrar/sair */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-badge-bg text-badge-text">
            {computedCounts.available} disponíveis
          </span>

          <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-300">
            {computedCounts.inUse} em uso
          </span>

          <button
            type="button"
            onClick={handleCycleTheme}
            title={themeTitle}
            aria-label={themeTitle}
            className="w-9 h-9 rounded-lg border border-borderSubtle bg-subtle hover:opacity-80 flex items-center justify-center transition-opacity cursor-pointer"
          >
            {themeMode === "system" && (
              <LuMonitor className="w-4 h-4 text-badge-text" />
            )}
            {themeMode === "light" && (
              <LuSun className="w-4 h-4 text-amber-500" />
            )}
            {themeMode === "dark" && (
              <LuMoon className="w-4 h-4 text-sky-400" />
            )}
          </button>

          <div className="flex items-center gap-2 pl-1">
            <div className="hidden lg:flex flex-col text-right leading-tight">
              <span className="text-xs font-medium text-secondary">
                {displayedName}
              </span>
              {isAuthenticated && user?.office && (
                <span className="text-[10px] text-secondary/80 truncate max-w-45">
                  {user.office}
                </span>
              )}
            </div>
            <div
              className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0"
              style={{
                background: "linear-gradient(135deg, #007791 0%, #1D9A8A 100%)",
              }}
            >
              {userInitial}
            </div>
          </div>

          {isAuthenticated ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={authActionLoading}
              title="Sair do sistema"
              className="h-9 px-2.5 rounded-lg border border-borderSubtle bg-subtle hover:bg-rose-500/10 hover:text-rose-500 hover:border-rose-500/30 flex items-center gap-1.5 text-xs font-medium text-secondary transition-colors cursor-pointer disabled:opacity-50"
            >
              <LuLogOut className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">
                {loggingOut ? "Saindo..." : "Sair"}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleLogin}
              disabled={authActionLoading}
              title="Entrar com SSO"
              className="h-9 px-3 rounded-lg border border-borderSubtle bg-subtle hover:bg-badge-bg hover:text-badge-text hover:border-brand/30 flex items-center gap-1.5 text-xs font-medium text-secondary transition-colors cursor-pointer disabled:opacity-50"
            >
              <LuLogIn className="w-3.5 h-3.5" />
              <span>{loading ? "Entrando..." : "Entrar"}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}