import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearAuthSession,
  refreshAccessToken,
  restoreSession,
} from "@/api/auth-session";
import queryClient from "@/api/query-client";
import { useAuthStore } from "@/stores/use-auth-store";

const { axiosGet, axiosPost, axiosCreate, tokens } = vi.hoisted(() => ({
  axiosGet: vi.fn(),
  axiosPost: vi.fn(),
  axiosCreate: vi.fn(() => ({ get: axiosGet })),
  tokens: { accessToken: undefined as string | undefined, refreshToken: undefined as string | undefined },
}));

vi.mock("axios", () => ({
  default: {
    create: axiosCreate,
    post: axiosPost,
  },
}));

vi.mock("@/api/auth-service", () => ({
  AuthService: {
    getAccessToken: () => tokens.accessToken,
    getRefreshToken: () => tokens.refreshToken,
    saveTokens: (accessToken: string, refreshToken: string) => {
      tokens.accessToken = accessToken;
      tokens.refreshToken = refreshToken;
    },
    clearTokens: () => {
      tokens.accessToken = undefined;
      tokens.refreshToken = undefined;
    },
  },
}));

function profileResponse(roles: unknown[]) {
  return {
    data: {
      code: 200,
      message: "Success",
      data: {
        id: "user-1",
        email: "user@example.com",
        full_name: "User",
        phone: "0901234567",
        avatar_url: null,
        roles,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: "2026-01-01T00:00:00.000Z",
      },
    },
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  axiosGet.mockReset();
  axiosPost.mockReset();
  axiosCreate.mockClear();
  tokens.accessToken = undefined;
  tokens.refreshToken = undefined;
  clearAuthSession();
});

afterEach(() => {
  clearAuthSession();
});

describe("restoreSession role normalization", () => {
  it.each([
    [["ADMIN"], ["ADMIN"]],
    [["CLINIC_ADMIN"], ["CLINIC_ADMIN"]],
    [["CUSTOMER"], ["CUSTOMER"]],
    [["ADMIN", "CUSTOMER"], ["ADMIN", "CUSTOMER"]],
    [["CUSTOMER", "CLINIC_ADMIN"], ["CUSTOMER", "CLINIC_ADMIN"]],
  ])(
    "uses the string roles returned by GET /api/profile: %j",
    async (profileRoles, expected) => {
      tokens.accessToken = "access-token";
      tokens.refreshToken = "refresh-token";
      axiosGet.mockResolvedValueOnce(profileResponse(profileRoles));

      const session = await restoreSession();

      expect(session?.roles).toEqual(expected);
      expect(useAuthStore.getState().status).toBe("authenticated");
      expect(useAuthStore.getState().roles).toEqual(expected);
      expect(axiosGet).toHaveBeenCalledWith(
        "/api/profile",
        expect.objectContaining({
          headers: { Authorization: "Bearer access-token" },
        })
      );
    }
  );

  it("accepts login-style role objects defensively and filters unknown values", async () => {
    tokens.accessToken = "access-token";
    tokens.refreshToken = "refresh-token";
    axiosGet.mockResolvedValueOnce(
      profileResponse([
        { id: "role-1", name: "ADMIN" },
        "UNKNOWN_ROLE",
        { name: "CLINIC_ADMIN" },
      ])
    );

    const session = await restoreSession();

    expect(session?.roles).toEqual(["ADMIN", "CLINIC_ADMIN"]);
    expect(useAuthStore.getState().roles).toEqual(["ADMIN", "CLINIC_ADMIN"]);
  });
});

describe("clearAuthSession query cleanup", () => {
  it("removes cached Dashboard data before another account signs in", () => {
    const key = ["dashboard", "recent-medical-records"] as const;
    queryClient.setQueryData(key, [{ id: "private-record" }]);

    clearAuthSession();

    expect(queryClient.getQueryData(key)).toBeUndefined();
  });
});

describe("restoreSession session version protection", () => {
  it("does not let an older restore overwrite a newly cleared session", async () => {
    tokens.accessToken = "access-token";
    tokens.refreshToken = "refresh-token";
    const pending = deferred<ReturnType<typeof profileResponse>>();
    axiosGet.mockReturnValueOnce(pending.promise);

    const restore = restoreSession();
    clearAuthSession();
    pending.resolve(profileResponse(["ADMIN"]));

    await expect(restore).resolves.toBeNull();
    expect(useAuthStore.getState().status).toBe("unauthenticated");
    expect(useAuthStore.getState().roles).toEqual([]);
  });
});

describe("refreshAccessToken single-flight", () => {
  it("shares one in-flight refresh request", async () => {
    tokens.accessToken = "old-access";
    tokens.refreshToken = "old-refresh";
    const pending = deferred<{
      data: { data: { access_token: string; refresh_token: string } };
    }>();
    axiosPost.mockReturnValueOnce(pending.promise);

    const first = refreshAccessToken();
    const second = refreshAccessToken();

    expect(axiosPost).toHaveBeenCalledTimes(1);

    pending.resolve({
      data: { data: { access_token: "new-access", refresh_token: "new-refresh" } },
    });

    await expect(Promise.all([first, second])).resolves.toEqual([
      "new-access",
      "new-access",
    ]);
    expect(tokens.accessToken).toBe("new-access");
    expect(tokens.refreshToken).toBe("new-refresh");
  });

  it("does not save a stale refresh response after the session changed", async () => {
    tokens.accessToken = "old-access";
    tokens.refreshToken = "old-refresh";
    const pending = deferred<{
      data: { data: { access_token: string; refresh_token: string } };
    }>();
    axiosPost.mockReturnValueOnce(pending.promise);

    const refresh = refreshAccessToken();
    clearAuthSession();
    pending.resolve({
      data: { data: { access_token: "stale-access", refresh_token: "stale-refresh" } },
    });

    await expect(refresh).rejects.toThrow("Stale session refresh");
    expect(tokens.accessToken).toBeUndefined();
    expect(tokens.refreshToken).toBeUndefined();
  });
});
