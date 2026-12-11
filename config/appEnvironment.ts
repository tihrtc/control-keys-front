export const APP_ENV_VALUES = {
  local: "local",
  development: "development",
  production: "production",
} as const;

export type AppEnvironment = keyof typeof APP_ENV_VALUES;

const ENV_URLS: Record<AppEnvironment, { api: string }> = {
  local: {
    api: process.env.NEXT_PUBLIC_API_LOCAL_URL || "",
  },
  development: {
    api: process.env.NEXT_PUBLIC_API_DEVELOPMENT_URL || "",
  },
  production: {
    api: process.env.NEXT_PUBLIC_API_PRODUCTION_URL || "",
  },
};

export const SSO_GATEWAY_URL = (
  process.env.NEXT_PUBLIC_SSO_GATEWAY_URL || ""
).replace(/\/$/, "");

const normalizeEnvironment = (value?: string): AppEnvironment => {
  if (value === APP_ENV_VALUES.local) return "local";
  if (value === APP_ENV_VALUES.production) return "production";
  return "development";
};

export const APP_ENV = normalizeEnvironment(process.env.NEXT_PUBLIC_APP_ENV);

console.log("[appEnvironment] carregado:", {
  rawEnv: process.env.NEXT_PUBLIC_APP_ENV,
  APP_ENV,
  envUrls: ENV_URLS,
  SSO_GATEWAY_URL,
});

export const getAppEnvironmentLabel = (): "LOCAL" | "DEV" | "PROD" => {
  if (APP_ENV === "local") return "LOCAL";
  if (APP_ENV === "production") return "PROD";
  return "DEV";
};

export const getApiBaseUrl = (): string => {
  const rawApi = ENV_URLS[APP_ENV].api;
  const base = rawApi.replace(/\/$/, "");
  const resolved = base ? `${base}/api/v1` : "/api/v1";

  console.log("[getApiBaseUrl]:", {
    APP_ENV,
    rawApi,
    resolved,
  });

  return resolved;
};

export const getSsoGatewayUrl = (): string => SSO_GATEWAY_URL;