import { ApiResponse } from "@/types/api";

export interface SsoSessionUser {
  login?: string | null;
  sam_account_name?: string;
  user_principal_name?: string;
  display_name?: string;
  name?: string;
  mail?: string | null;
  department?: string | null;
  title?: string | null;
  office?: string | null;
  is_admin?: boolean;
}

export interface AuthMeData {
  authenticated: boolean;
  user: SsoSessionUser | null;
}

export interface SsoFallbackLoginData {
  authenticated: boolean;
  fallback_login_url: string;
}

export interface LogoutData {
  logged_out: boolean;
}

export interface SsoMeResponse {
  success: boolean;
  authenticated?: boolean;
  user?: SsoSessionUser | null;
  data?: AuthMeData | SsoSessionUser | null;
  fallback_login_url?: string;
  message?: string;
}

export interface FormCredentials {
  emailOrCpf?: string;
  email?: string;
  username?: string;
  password?: string;
  [key: string]: unknown;
}

export type AuthMeApiResponse = ApiResponse<AuthMeData>;
export type SsoFallbackLoginApiResponse = ApiResponse<SsoFallbackLoginData>;
export type LogoutApiResponse = ApiResponse<LogoutData>;