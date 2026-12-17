// import axios, { AxiosError, AxiosRequestConfig } from "axios";
// import { AuthService } from "./auth-service";
// import { useLangStore } from "@/stores/use-lang-store";
// import { ApiError } from "@/lib/errors";

// interface CustomAxiosRequestConfig extends AxiosRequestConfig {
//   _retry?: boolean;
// }

// const axiosClient = axios.create({
//   baseURL: process.env.NEXT_PUBLIC_API_URL,
//   timeout: 30000,
// });

// // Client - refresh token
// const axiosRefreshClient = axios.create({
//   baseURL: process.env.NEXT_PUBLIC_API_URL,
//   timeout: 30000,
// });

// let isRefreshing = false;
// let refreshSubscribers: ((token: string) => void)[] = [];

// const subscribeTokenRefresh = (callback: (token: string) => void) => {
//   refreshSubscribers.push(callback);
// };

// const onRefreshed = (token: string) => {
//   refreshSubscribers.forEach((callback) => callback(token));
//   refreshSubscribers = [];
// };

// // REQUEST INTERCEPTOR
// axiosClient.interceptors.request.use(
//   (config) => {
//     const accessToken = AuthService.getAccessToken();

//     config.headers = config.headers || {};

//     if (accessToken) {
//       config.headers.Authorization = `Bearer ${accessToken}`;
//     }

//     const language = useLangStore.getState().language;

//     config.headers["Accept-Language"] = language === "vi" ? "vi" : "en";

//     return config;
//   },
//   (error) => Promise.reject(error)
// );

// // RESPONSE INTERCEPTOR
// axiosClient.interceptors.response.use(
//   (response) => response,
//   async (error: AxiosError) => {
//     const originalRequest = error.config as CustomAxiosRequestConfig;

//     if (!error.response) {
//       return Promise.reject(new ApiError("No response from server", 503));
//     }

//     // ========================
//     // 401 -> Refresh Token
//     // ========================
//     if (
//       error.response.status === 401 &&
//       originalRequest &&
//       !originalRequest._retry
//     ) {
//       originalRequest._retry = true;

//       // Is refreshing -> wait
//       if (isRefreshing) {
//         return new Promise((resolve) => {
//           subscribeTokenRefresh((newAccessToken) => {
//             originalRequest.headers = originalRequest.headers || {};

//             originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

//             resolve(axiosClient(originalRequest));
//           });
//         });
//       }

//       isRefreshing = true;

//       try {
//         const refreshToken = AuthService.getRefreshToken();

//         if (!refreshToken) {
//           throw new Error("No refresh token");
//         }

//         const { data } = await axiosRefreshClient.post("/auth/refresh", {
//           refreshToken,
//         });

//         const newAccessToken = data?.data?.access_token;

//         if (!newAccessToken) {
//           throw new Error("Refresh token response invalid");
//         }

//         // Backend don't return new refresh_token
//         AuthService.saveTokens(newAccessToken, refreshToken);

//         onRefreshed(newAccessToken);

//         originalRequest.headers = originalRequest.headers || {};

//         originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

//         return axiosClient(originalRequest);
//       } catch (refreshError) {
//         AuthService.clearTokens();

//         if (typeof window !== "undefined") {
//           window.location.href = "/login";
//         }

//         return Promise.reject(refreshError);
//       } finally {
//         isRefreshing = false;
//       }
//     }

//     // ========================
//     // 403
//     // ========================
//     if (error.response.status === 403) {
//       if (typeof window !== "undefined") {
//         window.location.href = "/403";
//       }
//     }

//     // ========================
//     // 404
//     // ========================
//     if (
//       error.response.status === 404 &&
//       (error.response.data as { message?: string })?.message ===
//         "Folder not found"
//     ) {
//       if (typeof window !== "undefined") {
//         window.location.href = "/404";
//       }
//     }

//     // ========================
//     // Parse API Error
//     // ========================
//     const rawData = error.response.data;

//     let message = "Error occurred";

//     if (typeof rawData === "string") {
//       message = rawData;
//     } else if (typeof rawData === "object" && rawData !== null) {
//       const data = rawData as {
//         message?: string | string[];
//         error?: string;
//       };

//       if (Array.isArray(data.message)) {
//         message = data.message.join(", ");
//       } else if (data.message) {
//         message = data.message;
//       } else if (data.error) {
//         message = data.error;
//       }
//     }

//     if (
//       message.toLowerCase().includes("unauthorized") &&
//       error.response.status !== 401
//     ) {
//       if (typeof window !== "undefined") {
//         window.location.href = "/403";
//       }
//     }

//     return Promise.reject(new ApiError(message, error.response.status));
//   }
// );

// export default axiosClient;

import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";

import { AuthService } from "./auth-service";

import { useLangStore } from "@/stores/use-lang-store";
import { ApiError } from "@/lib/errors";
import { toast } from "@/components/ui/toast";

// ========================
// TYPES
// ========================

declare module "axios" {
  export interface AxiosRequestConfig {
    skipAuth?: boolean;
    _retry?: boolean;
  }
}

type InternalCustomConfig = InternalAxiosRequestConfig & {
  skipAuth?: boolean;
  _retry?: boolean;
};

interface RefreshTokenResponse {
  data?: {
    access_token?: string;
    refresh_token?: string;
  };
}

// ========================
// AXIOS INSTANCES
// ========================

const BASE_URL = process.env.NEXT_PUBLIC_API_URL;
const TIMEOUT = 30000;

const axiosClient = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
});

const axiosRefreshClient = axios.create({
  baseURL: BASE_URL,
  timeout: TIMEOUT,
});

// ========================
// CONSTANTS
// ========================

const REFRESH_TOKEN_URI = "/api/auth/refresh";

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
// REFRESH TOKEN LOCK
// ========================

let refreshPromise: Promise<string> | null = null;

// ========================
// HELPERS
// ========================

const redirectTo = (path: string) => {
  if (typeof window === "undefined") return;

  if (window.location.pathname === path) return;

  window.location.href = path;
};

const handleSessionExpired = () => {
  AuthService.clearTokens();
  redirectTo("/login");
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
    (endpoint) => pathname === endpoint || pathname.endsWith(endpoint)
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

// const parseErrorMessage = (error: AxiosError): string => {
//   const rawData = error.response?.data;

//   if (typeof rawData === "string") {
//     return rawData;
//   }

//   if (typeof rawData === "object" && rawData !== null) {
//     const data = rawData as {
//       message?: string | string[];
//       error?: string;
//     };

//     if (Array.isArray(data.message)) {
//       return data.message.join(", ");
//     }

//     if (data.message) {
//       return data.message;
//     }

//     if (data.error) {
//       return data.error;
//     }
//   }

//   return error.message || "Error occurred";
// };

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
// REFRESH ACCESS TOKEN
// ========================

const refreshAccessToken = (): Promise<string> => {
  // Reuse the existing refresh request.
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const refreshToken = AuthService.getRefreshToken();

      if (!refreshToken) {
        throw new ApiError("No refresh token", 401);
      }

      const { data } = await axiosRefreshClient.post<RefreshTokenResponse>(
        REFRESH_TOKEN_URI,
        {
          refresh_token: refreshToken,
        },
        {
          headers: {
            "Accept-Language": getLanguage(),
          },
        }
      );

      const newAccessToken = data?.data?.access_token;

      if (!newAccessToken) {
        throw new ApiError("Invalid refresh token response", 401);
      }

      // Support refresh token rotation.
      const newRefreshToken = data.data?.refresh_token ?? refreshToken;

      // Save tokens before retrying original requests.
      AuthService.saveTokens(newAccessToken, newRefreshToken);

      return newAccessToken;
    } catch (error) {
      // Handle session expiration only once.
      handleSessionExpired();

      throw error instanceof ApiError
        ? error
        : new ApiError("Your session has expired. Please sign in again.", 401);
    }
  })().finally(() => {
    refreshPromise = null;
  });

  return refreshPromise;
};

// ========================
// REQUEST INTERCEPTOR
// ========================

axiosClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const customConfig = config as InternalCustomConfig;

    config.headers = config.headers || {};

    // Attach current language.
    config.headers.set("Accept-Language", getLanguage());

    // Public request or authentication endpoint.
    const shouldSkipAuth =
      customConfig.skipAuth ||
      matchesEndpoint(config.url, NO_AUTH_HEADER_ENDPOINTS);

    if (shouldSkipAuth) {
      config.headers.delete("Authorization");
      return config;
    }

    // Attach access token.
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
    // No HTTP response.
    if (!error.response) {
      return Promise.reject(new ApiError("No response from server", 503));
    }

    const originalRequest = error.config as InternalCustomConfig | undefined;

    const status = error.response.status;

    // ========================
    // 401 -> REFRESH TOKEN
    // ========================

    if (
      status === 401 &&
      originalRequest &&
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

      // Anonymous requests should receive normal 401.
      if (hasSession) {
        originalRequest._retry = true;

        try {
          const newAccessToken = await refreshAccessToken();

          originalRequest.headers.set(
            "Authorization",
            `Bearer ${newAccessToken}`
          );

          return axiosClient(originalRequest);
        } catch (refreshError) {
          return Promise.reject(refreshError);
        }
      }
    }

    // ========================
    // PARSE API ERROR
    // ========================

    const message = parseErrorMessage(error);

    toast.add({
      type: "error",
      description: message,
      priority: "high",
    });

    return Promise.reject(new ApiError(message, status));

    // return Promise.reject(new ApiError(parseErrorMessage(error), status));
  }
);

export default axiosClient;
