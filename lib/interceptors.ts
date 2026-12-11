import Cookies from "js-cookie";
import { api } from "@/lib/api";

export const setupInterceptors = () => {
  api.interceptors.request.use(
    (config) => {
      if (typeof window !== "undefined") {
        const legacyToken =
          localStorage.getItem("access_token") || Cookies.get("token");
        if (legacyToken && config.headers && !config.headers.Authorization) {
          config.headers.Authorization = `Bearer ${legacyToken}`;
        }
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  api.interceptors.response.use(
    (response) => response,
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
      }

      return Promise.reject(error);
    }
  );
};