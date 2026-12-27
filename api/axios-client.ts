import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { AuthService } from "./auth-service";
import {
  clearAuthSession,
  getSessionVersion,
  isInvalidSessionError,
  refreshAccessToken,
} from "./auth-session";

import { useLangStore } from "@/stores/use-lang-store";
import { ApiError } from "@/lib/errors";
import { toast } from "@/components/ui/toast";

// ========================
// TYPES
// ========================

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    // For background requests whose caller shows the failure itself.
    skipErrorToast?: boolean;
    _retry?: boolean;
    _sessionVersion?: number;
  }
}

type InternalCustomConfig = InternalAxiosRequestConfig & {
  skipAuth?: boolean;
  skipErrorToast?: boolean;
  _retry?: boolean;
  _sessionVersion?: number;
};

// ========================
// AXIOS INSTANCE
// ========================

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT = 30000;

const axiosClient = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
});

// ========================
// CONSTANTS
// ========================

// Endpoints that must not send access token.
const NO_AUTH_HEADER_ENDPOINTS = [
  "/auth/login",
  "/auth/register",
  "/auth/refresh",
  "/auth/google",
];

// Endpoints that must not trigger automatic refresh.
const NO_REFRESH_ENDPOINTS = [...NO_AUTH_HEADER_ENDPOINTS, "/auth/logout"];

// ========================
// HELPERS
// ========================

const redirectTo = (path: string) => {
  if (typeof window === "undefined") return;

  if (window.location.pathname === path) return;

  window.location.href = path;
};

const getLanguage = () => {
  return useLangStore.getState().language === "vi" ? "vi" : "en";
};

const matchesEndpoint = (
  url: string | undefined,
  endpoints: string[]
): boolean => {
  if (!url) return false;

  const pathname = url.split("?")[0].replace(/\/+$/, "");

  return endpoints.some(
    (endpoint) => pathname === endpoint || pathname.endsWith(endpoint),
  );
};

const getRequestAccessToken = (
  config: InternalCustomConfig
): string | undefined => {
  const authorization = config.headers.get("Authorization");

  if (typeof authorization !== "string") {
    return undefined;
  }

  return authorization.replace(/^Bearer\s+/i, "");
};

const getFallbackErrorMessage = (status?: number): string => {
  switch (status) {
    case 400:
      return "Invalid request. Please check your information.";
    case 401:
      return "Unauthorized. Please sign in again.";
    case 403:
      return "You do not have permission to perform this action.";
    case 404:
      return "The requested API endpoint was not found.";
    case 409:
      return "This request conflicts with the current data.";
    case 422:
      return "The submitted information is invalid.";
    case 500:
    case 502:
    case 503:
    case 504:
      return "Something went wrong on the server. Please try again later.";
    default:
      return "An unexpected error occurred. Please try again.";
  }
};

const parseErrorMessage = (error: AxiosError): string => {
  const rawData = error.response?.data;
  const status = error.response?.status;
  const contentType = error.response?.headers?.["content-type"] ?? "";

  if (typeof rawData === "string") {
    const isHtml =
      (typeof contentType === "string" && contentType.includes("text/html")) ||
      /<!doctype html|<html[\s>]/i.test(rawData);

    if (isHtml) {
      return getFallbackErrorMessage(status);
    }

    return rawData.trim() || getFallbackErrorMessage(status);
  }

  if (typeof rawData === "object" && rawData !== null) {
    const data = rawData as {
      message?: string | string[];
      error?: string;
    };

    if (Array.isArray(data.message)) {
      return data.message.join(", ");
    }

    if (data.message) {
      return data.message;
    }

    if (data.error) {
      return data.error;
    }
  }

  return getFallbackErrorMessage(status);
};

// ========================
// REQUEST INTERCEPTOR
// ========================

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const customConfig = config as InternalCustomConfig;

    config.headers = config.headers || {};

    config.headers.set("Accept-Language", getLanguage());
    customConfig._sessionVersion = getSessionVersion();

    const shouldSkipAuth =
      customConfig.skipAuth ||
      matchesEndpoint(config.url, NO_AUTH_HEADER_ENDPOINTS);

    if (shouldSkipAuth) {
      config.headers.delete("Authorization");
      return config;
    }

    const accessToken = AuthService.getAccessToken();

    if (accessToken) {
      config.headers.set("Authorization", `Bearer ${accessToken}`);
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// ========================
// RESPONSE INTERCEPTOR
// ========================

axiosClient.interceptors.response.use(
  (response) => response,

  async (error: AxiosError) => {
    if (!error.response) {
      return Promise.reject(new ApiError("No response from server", 503));
    }

    const originalRequest = error.config as InternalCustomConfig | undefined;
    const status = error.response.status;

    // ========================
    // 401 -> REFRESH TOKEN
    // ========================

    const isCurrentSessionRequest =
      originalRequest?._sessionVersion === undefined ||
      originalRequest._sessionVersion === getSessionVersion();

    if (
      status === 401 &&
      originalRequest &&
      isCurrentSessionRequest &&
      !originalRequest._retry &&
      !originalRequest.skipAuth &&
      !matchesEndpoint(originalRequest.url, NO_REFRESH_ENDPOINTS)
    ) {
      const currentAccessToken = AuthService.getAccessToken();
      const tokenUsed = getRequestAccessToken(originalRequest);

      // Another request may have refreshed the token already.
      if (currentAccessToken && tokenUsed !== currentAccessToken) {
        originalRequest._retry = true;
        originalRequest.headers.set(
          "Authorization",
          `Bearer ${currentAccessToken}`
        );
        return axiosClient(originalRequest);
      }

      const hasSession = Boolean(
        currentAccessToken || AuthService.getRefreshToken()
      );

      if (hasSession) {
        originalRequest._retry = true;
        const versionBeforeRefresh = getSessionVersion();

        try {
          const newAccessToken = await refreshAccessToken();

          originalRequest.headers.set(
            "Authorization",
            `Bearer ${newAccessToken}`
          );

          return axiosClient(originalRequest);
        } catch (refreshError) {
          // Never clear/redirect when the session changed while the refresh
          // was in flight, and never clear on network errors or 5xx.
          const sessionStillCurrent =
            getSessionVersion() === versionBeforeRefresh;
          const invalidSession =
            sessionStillCurrent && isInvalidSessionError(refreshError);

          if (invalidSession) {
            clearAuthSession();
            redirectTo("/login");
            return Promise.reject(
              new ApiError(
                "Your session has expired. Please sign in again.",
                401
              )
            );
          }

          if (refreshError instanceof ApiError) {
            return Promise.reject(refreshError);
          }

          return Promise.reject(
            new ApiError(
              "Unable to refresh your session. Please try again.",
              503
            )
          );
        }
      }
    }

    // ========================
    // 403 -> AUTHORIZED BUT FORBIDDEN
    // ========================
    // A 403 means the user is authenticated but lacks permission.
    // Do not refresh the token and do not treat it as an expired session.
    // Preserve the error for the API caller.

    // ========================
    // PARSE API ERROR
    // ========================

    const message = parseErrorMessage(error);

    if (!originalRequest?.skipErrorToast) {
      toast.add({
        type: "error",
        description: message,
        priority: "high",
      });
    }

    return Promise.reject(new ApiError(message, status));
  }
);

export default axiosClient;
