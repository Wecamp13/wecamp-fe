"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";

import { AuthService } from "@/api/auth-service";
import { clearAuthSession, restoreSession } from "@/api/auth-session";
import { useAuthStore } from "@/stores/use-auth-store";
import {
  isUserRole,
  resolvePostLoginPath,
} from "@/features/auth/utils/get-redirect-path";
import { takeOAuthNextPath } from "@/features/auth/utils/oauth-next-path";

type OAuthHashParams = {
  access_token?: string;
  refresh_token?: string;
  roles?: string;
};

function parseHashParams(hash: string): OAuthHashParams {
  const params: OAuthHashParams = {};

  if (!hash) return params;

  const query = hash.startsWith("#") ? hash.slice(1) : hash;

  for (const pair of query.split("&")) {
    const separatorIndex = pair.indexOf("=");

    if (separatorIndex === -1) continue;

    const key = pair.slice(0, separatorIndex);
    const value = pair.slice(separatorIndex + 1);

    if (key) {
      params[key as keyof OAuthHashParams] = value;
    }
  }

  return params;
}

function parseRoles(value: string): string[] {
  return value.split(",").map((role) => role.trim()).filter(Boolean);
}

export default function AuthCallback() {
  const t = useTranslations("auth_login");
  const router = useRouter();
  const processed = useRef(false);

  useEffect(() => {
    if (processed.current) return;
    processed.current = true;

    const { access_token, refresh_token, roles: rolesRaw } = parseHashParams(
      window.location.hash,
    );

    const isMissing = !access_token || !refresh_token || !rolesRaw;

    if (isMissing) {
      window.history.replaceState(null, "", "/login?error=oauth_failed");
      router.replace("/login?error=oauth_failed");
      return;
    }

    const roles = parseRoles(rolesRaw);

    if (roles.length === 0 || !roles.every(isUserRole)) {
      window.history.replaceState(null, "", "/login?error=oauth_failed");
      router.replace("/login?error=oauth_failed");
      return;
    }

    // Save tokens from the OAuth provider, then establish the trusted
    // session through the backend (/api/profile) before redirecting.
    clearAuthSession();
    useAuthStore.getState().setLoading();
    AuthService.saveTokens(access_token, refresh_token);

    void restoreSession().then((session) => {
      if (session) {
        // Clear the hash so tokens are not exposed in the URL.
        window.history.replaceState(null, "", window.location.pathname);
        router.replace(
          resolvePostLoginPath(session.roles, takeOAuthNextPath()),
        );
      } else {
        window.history.replaceState(null, "", "/login?error=oauth_failed");
        router.replace("/login?error=oauth_failed");
      }
    });
  }, [router]);

  return (
    <div className="flex min-h-dvh items-center justify-center">
      <p className="text-sm text-muted-foreground">{t("callback_loading")}</p>
    </div>
  );
}
