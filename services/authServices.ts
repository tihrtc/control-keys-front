import axios from "axios";
import Cookies from "js-cookie";
import { SSO_GATEWAY_URL } from "@/config/appEnvironment";
import { api, buildSsoRedirectUrl } from "@/lib/api";
import { ApiResponse } from "@/types/api";
import { SsoMeResponse, SsoSessionUser } from "@/types/auth";

export interface SsoRedirectResult {
  manualLoginUrl?: string;
}

export function getSsoLoginUrl(withFlag = true): string {
  const redirectUrl = buildSsoRedirectUrl(withFlag);
  return `${SSO_GATEWAY_URL}/login.php?redirect=${encodeURIComponent(redirectUrl)}`;
}

export function getSsoManualLoginUrl(): string {
  const redirectUrl = buildSsoRedirectUrl(false);
  return `${SSO_GATEWAY_URL}/entrar.php?redirect=${encodeURIComponent(redirectUrl)}`;
}

export function cleanSsoQueryParamFromUrl(): void {
  if (typeof window === "undefined") return;
  const currentUrl = new URL(window.location.href);
  if (currentUrl.searchParams.has("_sso")) {
    currentUrl.searchParams.delete("_sso");
    window.history.replaceState({}, "", currentUrl.toString());
  }
}

export function clearLocalAuthStorage(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("access_token");
  Cookies.remove("token", { path: "/" });
  Cookies.remove("access_token", { path: "/" });
}

function extractSessionUser(payload: unknown): SsoSessionUser | null {
  if (!payload || typeof payload !== "object") return null;

  const root = payload as Record<string, unknown>;
  if (root.success === false || root.authenticated === false) {
    return null;
  }

  const nestedData =
    root.data && typeof root.data === "object"
      ? (root.data as Record<string, unknown>)
      : null;

  if (
    nestedData &&
    (nestedData.success === false || nestedData.authenticated === false)
  ) {
    return null;
  }

  if (nestedData?.user && typeof nestedData.user === "object") {
    return nestedData.user as SsoSessionUser;
  }

  if (root.user && typeof root.user === "object") {
    return root.user as SsoSessionUser;
  }

  if (nestedData && "display_name" in nestedData) {
    return nestedData as unknown as SsoSessionUser;
  }

  return null;
}

class AuthServices {
  /**
   * Consulta a sessão central via backend (GET /auth/me).
   * Não expõe dados pessoais sensíveis como CPF ou matrícula no navegador.
   */
  async getMe(): Promise<SsoSessionUser | null> {
    console.log(
      "[authServices.getMe] chamando /auth/me | api:",
      api,
      "| baseURL:",
      api?.defaults?.baseURL
    );

    try {
      const response = await api.get<
        ApiResponse<unknown> & Partial<SsoMeResponse>
      >("/auth/me");
      const user = extractSessionUser(response.data);
      if (user) {
        cleanSsoQueryParamFromUrl();
        return user;
      }
      return null;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        return null;
      }
      if (process.env.NODE_ENV === "development") {
        console.warn("[authServices.getMe] Falha ao consultar /auth/me:", error);
      }
      return null;
    }
  }

  /**
   * Inicia o redirecionamento para o gateway SSO evitando laço infinito quando já voltou com _sso=1.
   */
  redirectToSsoLogin(): SsoRedirectResult {
    if (typeof window === "undefined") return {};
    const currentUrl = new URL(window.location.href);
    const alreadyTriedSso = currentUrl.searchParams.get("_sso") === "1";

    if (!alreadyTriedSso) {
      window.location.href = getSsoLoginUrl(true);
      return {};
    }

    return { manualLoginUrl: getSsoManualLoginUrl() };
  }

  /**
   * Encerra apenas a sessão local/cache deste sistema (POST /auth/logout).
   * Não encerra a sessão central (__Secure-HEF_SSO) nem chama /api/logout.php do gateway.
   */
  async logout(): Promise<void> {
    try {
      await api.post("/auth/logout");
    } finally {
      clearLocalAuthStorage();
    }
  }
}

export const authServices = new AuthServices();