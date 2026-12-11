import axios from "axios";
import Cookies from "js-cookie";
import { getApiBaseUrl, SSO_GATEWAY_URL } from "@/config/appEnvironment";
import { APIRequest } from "@/types/api";

export function buildSsoRedirectUrl(withFlag: boolean): string {
  if (typeof window === "undefined") return "";
  const url = new URL(window.location.href);
  url.searchParams.delete("_sso");
  if (withFlag) {
    url.protocol = "https:";
    url.searchParams.set("_sso", "1");
  }
  return url.toString();
}

export const api = axios.create({
  baseURL: getApiBaseUrl(),
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Interceptor de Requisição: envelopa o payload em { data } para requisições não-GET
api.interceptors.request.use(
  (config) => {
    const currentBaseUrl = getApiBaseUrl();
    if (currentBaseUrl && config.baseURL !== currentBaseUrl) {
      config.baseURL = currentBaseUrl;
    }

    if (
      config.data &&
      config.method?.toLowerCase() !== "get" &&
      typeof config.data === "object" &&
      !("data" in config.data)
    ) {
      config.data = { data: config.data } as APIRequest<unknown>;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Interceptor de Resposta: limpa _sso em sucesso e sinaliza login manual em 401 quando _sso=1
api.interceptors.response.use(
  (response) => {
    if (typeof window !== "undefined") {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.has("_sso")) {
        currentUrl.searchParams.delete("_sso");
        window.history.replaceState({}, "", currentUrl.toString());
      }
    }
    return response;
  },
  (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url || "";
    const isAuthEndpoint =
      requestUrl.includes("/auth/login") ||
      requestUrl.includes("/auth/me") ||
      requestUrl.includes("/auth/logout") ||
      requestUrl.includes("/auth/windows-login") ||
      requestUrl.includes("/auth/register");

    if (status === 401 && !isAuthEndpoint && typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      Cookies.remove("token", { path: "/" });
      Cookies.remove("access_token", { path: "/" });

      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get("_sso") === "1") {
        const manualUrl = `${SSO_GATEWAY_URL}/entrar.php?redirect=${encodeURIComponent(
          buildSsoRedirectUrl(false)
        )}`;
        window.dispatchEvent(
          new CustomEvent("sso:manual-login-required", {
            detail: { url: manualUrl },
          })
        );
      }
    }

    return Promise.reject(error);
  }
);